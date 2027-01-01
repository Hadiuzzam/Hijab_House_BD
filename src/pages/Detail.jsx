import { useEffect, useState } from 'react'
import {
  Link,
  useNavigate,
  useOutletContext,
  useParams,
} from 'react-router-dom'
import {
  ChevronRight,
  ShoppingBag,
  Truck,
  ArrowRight,
  Check,
} from '../components/icons'
import { getProduct, listProducts } from '../services/catalog'
import { Price, ProductGrid } from '../components/ProductCard'
import CatalogImage from '../components/CatalogImage'
import { selectionStock } from '../utils/stock'
import { productLine } from '../utils/productLine'
import Quantity from '../components/Quantity'
import { useCart } from '../context/cart'
import { money } from '../config/store'

function ProductDetail({ product }) {
  const [selected, setSelected] = useState(0)
  const first =
    product.variants.find((variant) => variant.stock > 0) || product.variants[0]
  const [color, setColor] = useState(first?.color || product.colors[0] || '')
  const [size, setSize] = useState(first?.size || product.sizes[0] || '')
  const [quantity, setQuantity] = useState(1)
  const [added, setAdded] = useState(false)
  const [related, setRelated] = useState([])
  const settings = useOutletContext()
  const { add, items } = useCart()
  const navigate = useNavigate()
  useEffect(() => {
    let active = true
    if (product.category)
      listProducts({ category: product.category, limit: 5 })
        .then((data) => {
          if (active)
            setRelated(
              data.items.filter((item) => item.id !== product.id).slice(0, 4),
            )
        })
        .catch(() => {})
    return () => {
      active = false
    }
  }, [product.category, product.id])
  const pictures = product.pictures
  const stock = selectionStock(product, color, size)
  const inBag = items
    .filter(
      (item) =>
        item.id === product.id &&
        (!product.variantStock || (item.color === color && item.size === size)),
    )
    .reduce((sum, item) => sum + item.quantity, 0)
  const available = Math.max(0, stock - inBag)
  const units = Math.max(1, Math.min(quantity, stock))
  const chooseColor = (value) => {
    setColor(value)
    if (product.variantStock && !selectionStock(product, value, size)) {
      const variant = product.variants.find(
        (option) => option.color === value && option.stock > 0,
      )
      if (variant) setSize(variant.size)
    }
    setQuantity(1)
    setAdded(false)
  }
  const buy = (immediate) => {
    if (immediate) {
      if (stock > 0)
        navigate('/checkout', {
          state: { buyNow: { ...productLine(product, color, size), quantity: units } },
        })
      return
    }
    if (add(product, units, color, size)) setAdded(true)
  }
  return (
    <div className="container page">
      <div className="breadcrumb">
        <Link to="/">Home</Link>
        <ChevronRight size={14} />
        <Link to="/shop">Shop</Link>
        <ChevronRight size={14} />
        <span>{product.name}</span>
      </div>
      <div className="detail-grid">
        <div className="gallery">
          <div className="gallery-main">
            <CatalogImage
              src={pictures[selected]?.detail}
              width="600"
              height="600"
              alt={`${product.name} — view ${selected + 1}`}
              fetchPriority="high"
            />
          </div>
          <div className="gallery-thumbs">
            {pictures.map((picture, index) => (
              <button
                key={picture.detail}
                className={selected === index ? 'selected' : ''}
                aria-label={`View image ${index + 1}`}
                aria-pressed={selected === index}
                onClick={() => setSelected(index)}
              >
                <CatalogImage
                  src={picture.thumbnail}
                  width="72"
                  height="72"
                  alt=""
                  loading="lazy"
                />
              </button>
            ))}
          </div>
        </div>
        <div className="detail-info">
          <p className="eyebrow">HIJAB HOUSE BD COLLECTION</p>
          <h1>{product.name}</h1>
          <Price product={product} />
          <p className={`stock ${stock ? '' : 'out'}`}>
            {!stock
              ? 'Out of stock'
              : available
                ? 'In stock'
                : 'Available stock already in your bag'}
          </p>
          <p className="description">{product.description}</p>
          {product.colors.length > 0 && (
            <div className="option-group">
              <strong>Color</strong>
              <div className="option-buttons">
                {product.colors.map((value) => (
                  <button
                    key={value}
                    className={color === value ? 'selected' : ''}
                    aria-pressed={color === value}
                    disabled={
                      product.variantStock &&
                      !product.variants.some(
                        (variant) =>
                          variant.color === value && variant.stock > 0,
                      )
                    }
                    onClick={() => chooseColor(value)}
                  >
                    {value}
                  </button>
                ))}
              </div>
            </div>
          )}
          {product.sizes.length > 0 && (
            <div className="option-group">
              <strong>Size</strong>
              <div className="option-buttons">
                {product.sizes.map((value) => (
                  <button
                    key={value}
                    className={size === value ? 'selected' : ''}
                    aria-pressed={size === value}
                    disabled={
                      product.variantStock &&
                      !selectionStock(product, color, value)
                    }
                    onClick={() => {
                      setSize(value)
                      setQuantity(1)
                      setAdded(false)
                    }}
                  >
                    {value}
                  </button>
                ))}
              </div>
            </div>
          )}
          <div className="option-group">
            <strong>Quantity</strong>
            <Quantity value={units} max={stock} onChange={setQuantity} />
          </div>
          <div className="detail-actions">
            <button
              disabled={!available}
              className="button button-outline"
              onClick={() => buy(false)}
            >
              {added ? <Check size={19} /> : <ShoppingBag size={19} />}{' '}
              {added ? 'Added to bag' : 'Add to cart'}
            </button>
            <button
              disabled={!stock}
              className="button button-primary"
              onClick={() => buy(true)}
            >
              Order now <ArrowRight size={19} />
            </button>
          </div>
          <div className="delivery-box">
            <Truck size={24} />
            <div>
              <strong>Delivery information</strong>
              {settings.deliveryInformation && (
                <p>{settings.deliveryInformation}</p>
              )}
              {settings.deliveryAreas.map((area) => (
                <p key={area.id}>
                  {area.name}{' '}
                  {area.charge === null
                    ? '— To be confirmed'
                    : `— ${money(area.charge)}`}
                </p>
              ))}
            </div>
          </div>
        </div>
      </div>
      {related.length > 0 && (
        <section className="product-section">
          <div className="section-head">
            <h2>You may also like</h2>
            <Link
              className="text-link"
              to={`/shop?category=${product.category}`}
            >
              View collection <ChevronRight size={16} />
            </Link>
          </div>
          <ProductGrid products={related} />
        </section>
      )}
    </div>
  )
}

export default function Detail() {
  const { id } = useParams()
  const [data, setData] = useState(undefined)
  useEffect(() => {
    let active = true
    getProduct(id)
      .then((product) => {
        if (active) setData({ id, product })
      })
      .catch(() => {
        if (active) setData({ id, error: true })
      })
    return () => {
      active = false
    }
  }, [id])
  if (data?.id !== id) return <div className="route-pending" />
  return data.product ? (
    <ProductDetail key={id} product={data.product} />
  ) : (
    <div className="container empty">
      <h1>
        {data.error ? 'Product could not be loaded' : 'Product unavailable'}
      </h1>
      <Link to="/shop" className="button button-primary">
        Browse collection
      </Link>
    </div>
  )
}
