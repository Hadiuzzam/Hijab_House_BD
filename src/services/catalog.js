import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  documentId,
  query,
  startAfter,
  where,
} from 'firebase/firestore/lite'
import { store } from '../config/store'
import { bucket, catalogDatabase, root } from './firebase'

const results = new Map()
const ttl = 3 * 60_000
const collections = {
  newArrival: 'newArrival',
  bestSeller: 'bestSeller',
  featured: 'featured',
  offers: 'specialOffer',
}

function remember(key, entry) {
  results.set(key, entry)
  if (results.size > 100) results.delete(results.keys().next().value)
}

function cached(key, load) {
  const now = Date.now()
  const existing = results.get(key)
  if (existing?.expires > now) return existing.promise
  const entry = { expires: now + ttl }
  entry.promise = Promise.resolve()
    .then(load)
    .catch((error) => {
      if (results.get(key) === entry) results.delete(key)
      throw error
    })
  remember(key, entry)
  return entry.promise
}

function imageUrl(path, group, id, file) {
  const prefix = root + '/' + group + '/' + id + '/public/'
  if (
    typeof path !== 'string' ||
    !path.startsWith(prefix) ||
    !/^[0-9a-f-]{36}$/.test(path.slice(prefix.length))
  )
    return ''
  const object = encodeURIComponent(path + '/' + file + '.webp')
  return (
    'https://firebasestorage.googleapis.com/v0/b/' +
    bucket +
    '/o/' +
    object +
    '?alt=media'
  )
}

function productFrom(snapshot) {
  const record = snapshot.data()
  const id = snapshot.id
  const paths = Array.isArray(record.imageIds) ? record.imageIds : []
  const pictures = paths
    .map((path) => ({
      thumbnail: imageUrl(path, 'products', id, 'thumbnail'),
      detail: imageUrl(path, 'products', id, 'detail'),
    }))
    .filter((image) => image.detail)
  const stock = Number.isSafeInteger(record.stock)
    ? Math.max(record.stock, 0)
    : 0
  return {
    ...record,
    id,
    stock,
    pictures,
    name: record.banglaName?.trim() || record.name,
    colors: record.colors || [],
    sizes: record.sizes || [],
    variants: record.variants || [],
    thumbnail: pictures[0]?.thumbnail || '',
    salePrice:
      record.specialOffer &&
      Number.isSafeInteger(record.salePrice) &&
      record.salePrice > 0 &&
      record.salePrice < record.price
        ? record.salePrice
        : null,
  }
}

const source = (name) => collection(catalogDatabase(), root, name)
const getPublicPage = (group, filters, cursor, size) =>
  cached(JSON.stringify([group, filters, cursor, size]), async () => {
    const constraints = filters.map(([field, operator, value]) =>
      where(field, operator, value),
    )
    const snapshot = await getDocs(
      query(
        source(group),
        where('active', '==', true),
        ...constraints,
        orderBy(documentId()),
        ...(cursor ? [startAfter(cursor)] : []),
        limit(size + 1),
      ),
    )
    const items = snapshot.docs.slice(0, size)
    return { items, nextCursor: snapshot.size > size ? items.at(-1).id : null }
  })

async function allPublic(group, filters = []) {
  const items = []
  let cursor = null
  do {
    const page = await getPublicPage(group, filters, cursor, 29)
    items.push(...page.items)
    cursor = page.nextCursor
  } while (cursor)
  return items
}

const displayOrder = (a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0)
const publicList = (group, file) =>
  cached(group + ':sorted', async () =>
    (await allPublic(group))
      .map((snapshot) => {
        const data = snapshot.data()
        return {
          ...data,
          id: snapshot.id,
          image: imageUrl(data.imageId, group, snapshot.id, file),
        }
      })
      .sort(displayOrder),
  )
export const getCategories = () => publicList('categories', 'thumbnail')
export const getHero = () =>
  publicList('banners', 'detail').then((items) => items[0] ?? null)

export const getSettings = () =>
  cached('settings', async () => {
    try {
      const snapshot = await getDoc(
        doc(catalogDatabase(), root, 'settings', 'website'),
      )
      if (!snapshot.exists() || snapshot.data().published !== true) return store
      const data = snapshot.data()
      return {
        ...store,
        name: data.name || store.name,
        tagline: data.tagline ?? store.tagline,
        address: data.address || '',
        deliveryInformation: data.deliveryInformation || '',
        contact: { ...store.contact, ...data.contact },
        deliveryAreas: (data.deliveryAreas || [])
          .filter((area) => area.active === true)
          .map((area) => ({
            ...area,
            charge: area.free
              ? 0
              : Number.isSafeInteger(area.charge) && area.charge >= 0
                ? area.charge
                : null,
          })),
      }
    } catch (error) {
      // Rules intentionally deny both unpublished and missing public settings.
      if (error.code === 'permission-denied') return store
      throw error
    }
  })

export const getProduct = (id) => {
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(id)) return Promise.resolve(null)
  return cached('product:' + id, async () => {
    try {
      const snapshot = await getDoc(doc(source('products'), id))
      return snapshot.exists() && snapshot.data().active === true
        ? productFrom(snapshot)
        : null
    } catch (error) {
      if (error.code === 'permission-denied') return null
      throw error
    }
  })
}

const searchKey = (value) =>
  value
    .normalize('NFKC')
    .toLowerCase()
    .split(/[^\p{L}\p{M}\p{N}-]+/u)
    .filter(Boolean)
    .join(' ')
    .slice(0, 40)
    .trimEnd()

export async function listProducts({
  category = '',
  query: term = '',
  collection: section = '',
  sort = '',
  cursor = null,
  limit: size = 12,
} = {}) {
  const filters = []
  if (category) filters.push(['category', '==', category])
  if (Object.hasOwn(collections, section))
    filters.push([collections[section], '==', true])
  const search = searchKey(term)
  if (search) filters.push(['searchKeys', 'array-contains', search])

  if (sort === 'price-asc' || sort === 'price-desc') {
    // Effective price spans two fields. Sort only on request, reusing bounded pages.
    const products = await cached(
      JSON.stringify(['price', filters, sort]),
      async () => {
        const direction = sort === 'price-asc' ? 1 : -1
        return (await allPublic('products', filters))
          .map(productFrom)
          .sort(
            (a, b) =>
              ((a.salePrice ?? a.price) - (b.salePrice ?? b.price)) *
                direction || a.id.localeCompare(b.id),
          )
      },
    )
    const offset = cursor ?? 0
    return {
      items: products.slice(offset, offset + size),
      nextCursor: offset + size < products.length ? offset + size : null,
    }
  }

  const page = await getPublicPage('products', filters, cursor, size)
  const items = page.items.map(productFrom)
  for (const product of items) {
    const key = 'product:' + product.id
    if (!results.has(key) || results.get(key).expires <= Date.now())
      remember(key, {
        expires: Date.now() + ttl,
        promise: Promise.resolve(product),
      })
  }
  return { items, nextCursor: page.nextCursor }
}
