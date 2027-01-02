import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Search, ChevronRight } from '../components/icons'
import { getCategories, listProducts } from '../services/catalog'
import { ProductGrid } from '../components/ProductCard'
import { categoryName } from '../config/store'

const labels = {
  newArrival: 'নতুন পণ্য',
  bestSeller: 'জনপ্রিয় পণ্য',
  featured: 'বাছাই করা পণ্য',
  offers: 'সেরা অফার',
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
    setParams((previous) => {
      const next = new URLSearchParams(previous)
      if (value) next.set(name, value)
      else next.delete(name)
      return next
    })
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
    categoryName(categories.find((item) => item.id === category)) ||
    labels[collection] ||
    'সকল পণ্য'
  return (
    <div className="container page shop-page">
      <div className="breadcrumb">
        <Link to="/">হোম</Link>
        <ChevronRight size={14} /> সকল পণ্য
      </div>
      <h1>{title}</h1>
      <div className="shop-controls">
        <select
          aria-label="ক্যাটাগরি"
          value={category}
          onChange={(event) => change('category', event.target.value)}
        >
          <option value="">সব ক্যাটাগরি</option>
          {categories.map((item) => (
            <option key={item.id} value={item.id}>
              {categoryName(item)}
            </option>
          ))}
        </select>
        <select
          aria-label="পণ্য সাজান"
          value={sort}
          onChange={(event) => change('sort', event.target.value)}
        >
          <option value="">বাছাই করা ক্রম</option>
          <option value="price-asc">দাম: কম থেকে বেশি</option>
          <option value="price-desc">দাম: বেশি থেকে কম</option>
        </select>
      </div>
      <p className="results-count">
        {result
          ? `${result.items.length}টি পণ্য দেখানো হচ্ছে`
          : error
            ? ''
            : 'পণ্য লোড হচ্ছে…'}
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
                {loading === key ? 'লোড হচ্ছে…' : 'আরও পণ্য দেখুন'}
              </button>
              {current?.moreError && (
                <small role="alert">
                  আরও পণ্য লোড করা যায়নি। আবার চেষ্টা করুন।
                </small>
              )}
            </div>
          )}
        </>
      ) : error ? (
        <div className="empty" role="alert">
          <h2>এখন পণ্য দেখানো যাচ্ছে না</h2>
          <button
            className="button button-outline"
            onClick={() => window.location.reload()}
          >
            আবার চেষ্টা করুন
          </button>
        </div>
      ) : (
        result && (
          <div className="empty">
            <Search size={36} />
            <h2>কোনো পণ্য পাওয়া যায়নি</h2>
            <p>অন্যভাবে খুঁজুন অথবা সকল পণ্য দেখুন।</p>
            <Link className="button button-primary" to="/shop">
              সকল পণ্য দেখুন
            </Link>
          </div>
        )
      )}
    </div>
  )
}
