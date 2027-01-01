import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import {
  ArrowRight,
  Truck,
  Banknote,
  Headphones,
  ChevronRight,
} from '../components/icons'
import { getCategories, getHero, listProducts } from '../services/catalog'
import CatalogImage from '../components/CatalogImage'
import { ProductGrid } from '../components/ProductCard'
import { categoryName } from '../config/store'

const sections = [
  ['নতুন পণ্য', 'নতুন কালেকশন', 'newArrival', 8],
  ['জনপ্রিয় পণ্য', 'জনপ্রিয় কালেকশন', 'bestSeller', 4],
  ['বাছাই করা পণ্য', 'বাছাই করা কালেকশন', 'featured', 4],
  ['বিশেষ অফার', 'বিশেষ অফার', 'offers', 4],
]

function prioritizeVisibleImages(container) {
  if (!container) return
  const visibleImages = Array.from(container.querySelectorAll('img')).filter(
    (image) => {
      const bounds = image.getBoundingClientRect()
      return bounds.top < window.innerHeight && bounds.bottom > 0
    },
  )
  if (visibleImages.length) visibleImages[0].fetchPriority = 'high'
  for (const image of visibleImages) image.loading = 'eager'
}

function DeferredCollection({ products }) {
  const ref = useRef(null)
  const [visible, setVisible] = useState(
    () => !('IntersectionObserver' in window),
  )
  useEffect(() => {
    if (!('IntersectionObserver' in window)) {
      return
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true)
          observer.disconnect()
        }
      },
      { rootMargin: '160px 0px' },
    )
    observer.observe(ref.current)
    return () => observer.disconnect()
  }, [])
  useLayoutEffect(() => {
    if (visible) prioritizeVisibleImages(ref.current)
  }, [visible, products])
  return (
    <div ref={ref} className={visible ? '' : 'deferred-collection'}>
      {visible && <ProductGrid products={products} />}
    </div>
  )
}

export default function Home() {
  const [categories, setCategories] = useState(null)
  const categoryGrid = useRef(null)
  const productAnchor = useRef(null)
  const [loadProducts, setLoadProducts] = useState(false)
  const [data, setData] = useState(null)
  const [hero, setHero] = useState(null)
  const [error, setError] = useState(false)
  const settings = useOutletContext()
  useEffect(() => {
    let active = true
    getHero()
      .then((banner) => {
        if (active) setHero(banner)
      })
      .catch(() => {})
    getCategories()
      .then((items) => {
        if (active) setCategories(items)
      })
      .catch(() => {
        if (active) {
          setCategories([])
          setError(true)
        }
      })
    return () => {
      active = false
    }
  }, [])
  useEffect(() => {
    if (!categories || loadProducts) return
    if (!('IntersectionObserver' in window)) {
      const frame = requestAnimationFrame(() => setLoadProducts(true))
      return () => cancelAnimationFrame(frame)
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setLoadProducts(true)
          observer.disconnect()
        }
      },
      { rootMargin: '160px 0px' },
    )
    observer.observe(productAnchor.current)
    return () => observer.disconnect()
  }, [categories, loadProducts])
  useEffect(() => {
    if (!loadProducts) return
    let active = true
    Promise.all(
      sections.map((section) =>
        listProducts({ collection: section[2], limit: section[3] }),
      ),
    )
      .then(async (results) => {
        const browse = results.some((result) => result.items.length)
          ? []
          : (await listProducts({ limit: 8 })).items
        if (active) setData({ results, browse })
      })
      .catch(() => {
        if (active) setError(true)
      })
    return () => {
      active = false
    }
  }, [loadProducts])
  useLayoutEffect(() => {
    prioritizeVisibleImages(categoryGrid.current)
  }, [categories])
  const destination = hero?.ctaUrl || '/shop'
  const external = /^https:\/\//i.test(destination)
  const internal = /^\/(?![\\/])/.test(destination) ? destination : '/shop'
  return (
    <>
      <section className="container hero-wrap">
        <div className="hero">
          <div className="hero-content">
            <div className="hero-kicker">
              <span /> শালীন ও মার্জিত পোশাক
            </div>
            <h1>
              {hero?.heading || (
                <>
                  প্রতিটি সাজে
                  <br className="desktop-break" /> <em>মার্জিত সৌন্দর্য</em>
                </>
              )}
            </h1>
            <p>
              {hero?.description ||
                'আভিজাত্য, শালীনতা ও আত্মবিশ্বাসের এক অনন্য প্রকাশ।'}
            </p>
            {external ? (
              <a
                className="button button-primary hero-button"
                href={destination}
              >
                {hero?.ctaText || 'এখনই কিনুন'} <ArrowRight size={19} />
              </a>
            ) : (
              <Link className="button button-primary hero-button" to={internal}>
                {hero?.ctaText || 'এখনই কিনুন'} <ArrowRight size={19} />
              </Link>
            )}
          </div>
          <div className="hero-image">
            {hero?.image && (
              <CatalogImage
                src={hero.image}
                alt=""
                width="1440"
                height="960"
                fetchPriority="high"
                decoding="async"
              />
            )}
          </div>
        </div>
      </section>
      {categories?.length > 0 && (
        <section className="container categories-section">
          <div className="section-head">
            <div>
              <p className="eyebrow">পছন্দের পণ্য খুঁজুন</p>
              <h2>ক্যাটাগরি অনুযায়ী পণ্য</h2>
            </div>
            <Link className="text-link" to="/shop">
              সবগুলো দেখুন <ChevronRight size={16} />
            </Link>
          </div>
          <div className="category-grid" ref={categoryGrid}>
            {categories.map((category) => (
              <Link
                className="category-card"
                to={`/shop?category=${encodeURIComponent(category.id)}`}
                key={category.id}
              >
                <CatalogImage
                  src={category.image}
                  alt=""
                  width="320"
                  height="320"
                  loading="lazy"
                />
                <div>
                  <h3>{categoryName(category)}</h3>
                </div>
                <ChevronRight size={18} />
              </Link>
            ))}
          </div>
        </section>
      )}
      {error && (
        <section className="container empty">
          <h2>এখন পণ্য দেখানো যাচ্ছে না</h2>
          <p>কিছুক্ষণ পরে আবার চেষ্টা করুন।</p>
        </section>
      )}
      {data?.browse.length > 0 && (
        <section className="container product-section">
          <div className="section-head">
            <h2>আমাদের পণ্য দেখুন</h2>
            <Link className="text-link" to="/shop">
              সবগুলো দেখুন <ChevronRight size={16} />
            </Link>
          </div>
          <DeferredCollection products={data.browse} />
        </section>
      )}
      {data &&
        !data.browse.length &&
        !data.results.some((result) => result.items.length) && (
          <section className="container empty">
            <h2>আমাদের সংগ্রহ তৈরি হচ্ছে</h2>
            <p>নতুন পণ্য দেখতে পরে আবার আসুন।</p>
            <Link className="button button-outline" to="/contact">
              যোগাযোগ করুন
            </Link>
          </section>
        )}
      {data &&
        sections.map(
          ([heading, bangla, collection], index) =>
            data.results[index].items.length > 0 && (
              <section
                className={`container product-section ${collection === 'offers' ? 'offers-section' : ''}`}
                key={collection}
              >
                <div className="section-head">
                  <div>
                    <p className="eyebrow" lang="bn">
                      {bangla}
                    </p>
                    <h2>{heading}</h2>
                  </div>
                  <Link
                    className="text-link"
                    to={`/shop?collection=${collection}`}
                  >
                    সবগুলো দেখুন <ChevronRight size={16} />
                  </Link>
                </div>
                <DeferredCollection products={data.results[index].items} />
              </section>
            ),
        )}
      <section className="service-section" ref={productAnchor}>
        <div className="container service-grid">
          <div>
            <Truck />
            <span>
              <strong>ডেলিভারির তথ্য</strong>
              <small>
                {settings.deliveryInformation ||
                  'অর্ডারের সময় ডেলিভারি এলাকা বেছে নিন'}
              </small>
            </span>
          </div>
          <div>
            <Banknote />
            <span>
              <strong>ক্যাশ অন ডেলিভারি</strong>
              <small>পণ্য হাতে পেয়ে মূল্য পরিশোধ করুন</small>
            </span>
          </div>
          <div>
            <Headphones />
            <span>
              <strong>সহায়তা</strong>
              <small>
                <Link to="/contact">যোগাযোগ ও পাইকারি কেনাকাটার তথ্য</Link>
              </small>
            </span>
          </div>
        </div>
      </section>
    </>
  )
}
