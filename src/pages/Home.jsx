import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import BannerSlider from '../components/BannerSlider'
import CatalogImage from '../components/CatalogImage'
import { ChevronRight } from '../components/icons'
import { ProductGrid } from '../components/ProductCard'
import { categoryName } from '../config/store'
import { collectionProducts, getBanners, getCategories, getPublishedProducts } from '../services/catalog'

const sectionSize = 12

function useNearViewport(ref, enabled = true) {
  const [visible, setVisible] = useState(() => !('IntersectionObserver' in window))
  useEffect(() => {
    if (!enabled || visible) return
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) setVisible(true)
    }, { rootMargin: '160px 0px' })
    observer.observe(ref.current)
    return () => observer.disconnect()
  }, [ref, enabled, visible])
  return visible
}

function ProductShelf({ title, to, products }) {
  const ref = useRef(null)
  const visible = useNearViewport(ref)
  return (
    <section className="container product-section">
      <div className="section-head">
        <h2>{title}</h2>
        <Link className="text-link" to={to}>
          সবগুলো দেখুন <ChevronRight size={16} />
        </Link>
      </div>
      <div ref={ref} className={visible ? '' : 'deferred-collection'}>
        {visible && <ProductGrid products={products} />}
      </div>
    </section>
  )
}

const categoryPath = ({ id }) => '/shop?category=' + encodeURIComponent(id)

export default function Home() {
  const [categories, setCategories] = useState(null)
  const [banners, setBanners] = useState(null)
  const [bannerReady, setBannerReady] = useState(false)
  const [visibleCategories, setVisibleCategories] = useState(() => new Set())
  const [products, setProducts] = useState(null)
  const [error, setError] = useState(false)
  const shortcuts = useRef(null)
  const productAnchor = useRef(null)
  const categoryShelves = useRef(null)
  const firstScreenReady = bannerReady || banners?.length === 0
  const loadProducts = useNearViewport(productAnchor, categories !== null && firstScreenReady)

  useEffect(() => {
    let active = true
    getBanners().then(
      (items) => { if (active) setBanners(items.filter(({ image }) => image)) },
      () => { if (active) setBanners([]) },
    )
    getCategories().then(
      (items) => { if (active) setCategories(items) },
      () => {
        if (active) {
          setCategories([])
          setError(true)
        }
      },
    )
    return () => { active = false }
  }, [])

  useEffect(() => {
    if (!firstScreenReady || !loadProducts) return
    let active = true
    getPublishedProducts().then(
      (items) => { if (active) setProducts(items) },
      () => { if (active) setError(true) },
    )
    return () => { active = false }
  }, [firstScreenReady, loadProducts])

  const observeCategories = 'IntersectionObserver' in window
  useEffect(() => {
    if (!shortcuts.current || !observeCategories) return
    const observer = new IntersectionObserver((entries) => {
      const visible = entries.filter((entry) => entry.isIntersecting)
      if (!visible.length) return
      visible.forEach((entry) => observer.unobserve(entry.target))
      setVisibleCategories((previous) => new Set([
        ...previous, ...visible.map(({ target }) => target.dataset.category),
      ]))
    })
    shortcuts.current.querySelectorAll('[data-category]').forEach((card) => observer.observe(card))
    return () => observer.disconnect()
  }, [categories, observeCategories])

  useLayoutEffect(() => {
    const shelves = categoryShelves.current
    if (products && shelves === document.activeElement) shelves.scrollIntoView()
  }, [products])

  const arrivals = collectionProducts(products ?? [], 'newArrival').slice(0, sectionSize)
  const offers = collectionProducts(products ?? [], 'offers').slice(0, sectionSize)
  const byCategory = new Map()
  for (const product of products ?? []) {
    if (!byCategory.has(product.category)) byCategory.set(product.category, [])
    const items = byCategory.get(product.category)
    if (items.length < sectionSize) items.push(product)
  }

  return (
    <>
      <h1 className="sr-only">Hijab House BD</h1>
      {(banners === null || banners.length > 0) && (
        <div className="container banner-wrap">
          {banners ? <BannerSlider banners={banners} onReady={setBannerReady} /> : <div className="banner-frame" aria-hidden="true" />}
        </div>
      )}
      {categories?.length > 0 && (
        <section className="container categories-section">
          <div className="section-head">
            <h2>জনপ্রিয় ক্যাটাগরি</h2>
            <Link className="text-link" to="/#categories">
              সবগুলো দেখুন <ChevronRight size={16} />
            </Link>
          </div>
          <div className="category-strip" ref={shortcuts}>
            {categories.slice(0, 8).map((category) => (
              <Link className="category-card" to={categoryPath(category)} key={category.id} data-category={category.id}>
                <CatalogImage
                  src={!observeCategories || visibleCategories.has(category.id) ? category.image : ''}
                  alt=""
                  width="320"
                  height="320"
                  loading={observeCategories ? 'eager' : 'lazy'}
                  fetchPriority={firstScreenReady ? 'high' : 'auto'}
                />
                <h3>{categoryName(category)}</h3>
              </Link>
            ))}
          </div>
        </section>
      )}
      <div ref={productAnchor} />
      {error && (
        <section className="container empty">
          <h2>এখন পণ্য দেখানো যাচ্ছে না</h2>
          <p>কিছুক্ষণ পরে আবার চেষ্টা করুন।</p>
        </section>
      )}
      {arrivals.length > 0 && (
        <ProductShelf title="নতুন পণ্য" to="/shop?collection=newArrival" products={arrivals} />
      )}
      {offers.length > 0 && (
        <ProductShelf title="সেরা অফার" to="/shop?collection=offers" products={offers} />
      )}
      {products?.length === 0 && (
        <section className="container empty">
          <h2>আমাদের সংগ্রহ তৈরি হচ্ছে</h2>
          <Link className="button button-outline button-action" to="/contact">যোগাযোগ করুন</Link>
        </section>
      )}
      <div id="categories" className="category-directory" ref={categoryShelves} tabIndex={-1}>
        {categories?.map((category) => {
          const items = byCategory.get(category.id)
          if (!items?.length) return null
          return (
            <ProductShelf key={category.id} title={categoryName(category)} to={categoryPath(category)} products={items} />
          )
        })}
      </div>
    </>
  )
}
