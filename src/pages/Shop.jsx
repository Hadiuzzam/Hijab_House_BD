import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Search, ChevronRight } from '../components/icons'
import { getCategories, listProducts } from '../services/catalog'
import { ProductGrid } from '../components/ProductCard'

const labels = {
  newArrival: 'New Arrivals',
  bestSeller: 'Best Selling',
  featured: 'Featured Products',
  offers: 'Special Offers',
}

export default function Shop() {
  const [params, setParams] = useSearchParams()
  const [categories, setCategories] = useState([])
  const [state, setState] = useState(null)
  const [loading, setLoading] = useState(null)
  const category = params.get('category') || ''
  const query = params.get('q') || ''
  const collection = params.get('collection') || ''
  const sort = params.get('sort') || ''
  const key = JSON.stringify([category, query, collection, sort])
  const current = state?.key === key ? state : null
  const result = current?.result
  const error = current?.error
  useEffect(() => {
    getCategories()
      .then(setCategories)
      .catch(() => {})
  }, [])
  useEffect(() => {
    let active = true
    const timer = setTimeout(
      () => {
        listProducts({ category, query, collection, sort })
          .then((data) => {
            if (active) setState({ key, result: data })
          })
          .catch(() => {
            if (active) setState({ key, error: true })
          })
      },
      query ? 240 : 0,
    )
    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [category, query, collection, sort, key])
  const change = (name, value) =>
    setParams(
      (previous) => {
        const next = new URLSearchParams(previous)
        if (value) next.set(name, value)
        else next.delete(name)
        return next
      },
      { replace: name === 'q' },
    )
  const loadMore = async () => {
    setLoading(key)
    try {
      const next = await listProducts({
        category,
        query,
        collection,
        sort,
        cursor: result.nextCursor,
      })
      setState((previous) =>
        previous?.result === result
          ? {
              key,
              result: { ...next, items: [...result.items, ...next.items] },
            }
          : previous,
      )
    } catch {
      setState((previous) =>
        previous?.result === result
          ? { ...previous, moreError: true }
          : previous,
      )
    } finally {
      setLoading((previous) => (previous === key ? null : previous))
    }
  }
  const title =
    categories.find((item) => item.id === category)?.name ||
    labels[collection] ||
    'All Products'
  return (
    <div className="container page">
      <div className="breadcrumb">
        <Link to="/">Home</Link>
        <ChevronRight size={14} /> Shop
      </div>
      <div className="shop-intro">
        <p className="eyebrow">THE COLLECTION</p>
        <h1>{title}</h1>
        <p lang="bn">আপনার পছন্দের পোশাক খুঁজে নিন।</p>
      </div>
      <div className="shop-controls">
        <div className="filter-tabs">
          <button
            className={!category ? 'selected' : ''}
            onClick={() => change('category', '')}
          >
            All
          </button>
          {categories.map((item) => (
            <button
              key={item.id}
              className={category === item.id ? 'selected' : ''}
              onClick={() => change('category', item.id)}
            >
              {item.name}
            </button>
          ))}
        </div>
        <div className="filter-inputs">
          <label className="search-box">
            <Search size={18} />
            <input
              aria-label="Filter products"
              placeholder="Search collection"
              value={query}
              onChange={(event) => change('q', event.target.value)}
            />
          </label>
          <select
            aria-label="Sort products"
            value={sort}
            onChange={(event) => change('sort', event.target.value)}
          >
            <option value="">Recommended</option>
            <option value="price-asc">Price: low to high</option>
            <option value="price-desc">Price: high to low</option>
          </select>
        </div>
      </div>
      <p className="results-count">
        {result
          ? `${result.items.length} products shown`
          : error
            ? ''
            : 'Loading collection…'}
      </p>
      {result?.items.length > 0 ? (
        <>
          <ProductGrid products={result.items} eagerCount={4} />
          {result.nextCursor !== null && (
            <div className="load-more">
              <button
                className="button button-outline"
                disabled={loading === key}
                onClick={loadMore}
              >
                {loading === key ? 'Loading…' : 'Load more products'}
              </button>
              {current?.moreError && (
                <small role="alert">
                  More products could not be loaded. Please try again.
                </small>
              )}
            </div>
          )}
        </>
      ) : error ? (
        <div className="empty" role="alert">
          <h2>Collection temporarily unavailable</h2>
          <button
            className="button button-outline"
            onClick={() => window.location.reload()}
          >
            Try again
          </button>
        </div>
      ) : (
        result && (
          <div className="empty">
            <Search size={36} />
            <h2>No products found</h2>
            <p>Try another search or browse all products.</p>
            <Link className="button button-primary" to="/shop">
              Browse all
            </Link>
          </div>
        )
      )}
    </div>
  )
}
