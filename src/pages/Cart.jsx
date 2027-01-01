import { Link } from 'react-router-dom'
import {
  ShoppingBag,
  Trash2,
  ArrowRight,
  ChevronRight,
} from '../components/icons'
import { useCart } from '../context/cart'
import { money } from '../config/store'
import CatalogImage from '../components/CatalogImage'
import { remainingStock } from '../utils/stock'
import Quantity from '../components/Quantity'

export default function Cart() {
  const { items, subtotal, count, update, remove } = useCart()
  return (
    <div className="container page">
      <div className="breadcrumb">
        <Link to="/">হোম</Link>
        <ChevronRight size={14} /> শপিং ব্যাগ
      </div>
      <h1>
        আপনার শপিং ব্যাগ <span className="muted">({count})</span>
      </h1>
      {!items.length ? (
        <div className="empty">
          <ShoppingBag size={45} />
          <h2>আপনার শপিং ব্যাগ খালি</h2>
          <p>পছন্দের পণ্য খুঁজে নিন।</p>
          <Link to="/shop" className="button button-primary">
            কেনাকাটা চালিয়ে যান <ArrowRight size={18} />
          </Link>
        </div>
      ) : (
        <div className="checkout-grid">
          <div className="cart-list">
            {items.map((item) => (
              <article className="cart-row" key={item.lineId}>
                <Link to={`/product/${item.id}`}>
                  <CatalogImage
                    src={item.thumbnail}
                    width="96"
                    height="96"
                    alt={item.name}
                  />
                </Link>
                <div className="cart-item-info">
                  <Link to={`/product/${item.id}`}>
                    <strong>{item.name}</strong>
                  </Link>
                  <small>
                    {[item.color, item.size].filter(Boolean).join(' · ')}
                  </small>
                  <span>{money(item.price)}</span>
                  <Quantity
                    value={item.quantity}
                    max={remainingStock(items, item)}
                    onChange={(quantity) => update(item.lineId, quantity)}
                  />
                </div>
                <div className="cart-row-end">
                  <strong>{money(item.price * item.quantity)}</strong>
                  <button
                    className="icon-button"
                    aria-label={`ব্যাগ থেকে ${item.name} সরান`}
                    onClick={() => remove(item.lineId)}
                  >
                    <Trash2 size={19} />
                  </button>
                </div>
              </article>
            ))}
            <Link to="/shop" className="text-link continue-link">
              ← কেনাকাটা চালিয়ে যান
            </Link>
          </div>
          <aside className="summary">
            <h2>অর্ডারের হিসাব</h2>
            <div className="summary-line">
              <span>পণ্যের মোট মূল্য</span>
              <strong>{money(subtotal)}</strong>
            </div>
            <div className="summary-line">
              <span>ডেলিভারি চার্জ</span>
              <span>এলাকা বাছাইয়ের পর জানা যাবে</span>
            </div>
            <div className="summary-total">
              <span>পণ্যের মোট মূল্য</span>
              <strong>{money(subtotal)}</strong>
            </div>
            <Link className="button button-primary button-action" to="/checkout">
              অর্ডার সম্পন্ন করুন <ArrowRight size={18} />
            </Link>
          </aside>
        </div>
      )}
    </div>
  )
}
