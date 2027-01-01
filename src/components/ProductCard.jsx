import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ShoppingBag, Check } from './icons'
import { money } from '../config/store'
import { useCart } from '../context/cart'
import { productLine } from '../utils/productLine'
import CatalogImage from './CatalogImage'

export function Price({ product }) {
  return (
    <div className="price">
      <strong>{money(product.salePrice ?? product.price)}</strong>
      {product.salePrice !== null && <del>{money(product.price)}</del>}
    </div>
  )
}

export default function ProductCard({ product, eager = false }) {
  const { add } = useCart()
  const navigate = useNavigate()
  const [added, setAdded] = useState(false)
  const url = `/product/${product.id}`
  const choose =
    product.variantStock ||
    product.colors.length > 1 ||
    product.sizes.length > 1
  const purchase = (buy) => {
    if (choose) {
      navigate(url)
      return
    }
    if (buy) {
      const item = productLine(product)
      if (item.stock > 0)
        navigate('/checkout', { state: { buyNow: { ...item, quantity: 1 } } })
      return
    }
    if (!add(product)) {
      navigate('/cart')
      return
    }
    setAdded(true)
  }
  return (
    <article className="product-card">
      <Link to={url} className="product-media">
        <CatalogImage
          src={product.thumbnail}
          alt={product.name}
          width="320"
          height="320"
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
        />
        {product.salePrice !== null && (
          <span className="sale-label">
            -{Math.round((1 - product.salePrice / product.price) * 100)}%
          </span>
        )}
      </Link>
      <div className="product-info">
        <p className={`stock ${product.stock ? '' : 'out'}`}>
          {product.stock ? 'স্টকে আছে' : 'স্টক শেষ'}
        </p>
        <Link className="product-name" to={url}>
          {product.name}
        </Link>
        <Price product={product} />
        <div className="card-actions">
          <button
            className="button button-outline card-cart"
            disabled={!product.stock}
            onClick={() => purchase(false)}
            aria-label={`${product.name} ব্যাগে যোগ করুন`}
          >
            {added ? <Check size={16} /> : <ShoppingBag size={16} />}
            <span>{added ? 'ব্যাগে যোগ হয়েছে' : 'ব্যাগে যোগ করুন'}</span>
          </button>
          <button
            className="button button-primary"
            disabled={!product.stock}
            onClick={() => purchase(true)}
          >
            অর্ডার করুন
          </button>
        </div>
      </div>
    </article>
  )
}

export function ProductGrid({ products, eagerCount = 0 }) {
  return (
    <div className="product-grid">
      {products.map((product, index) => (
        <ProductCard
          key={product.id}
          product={product}
          eager={index < eagerCount}
        />
      ))}
    </div>
  )
}
