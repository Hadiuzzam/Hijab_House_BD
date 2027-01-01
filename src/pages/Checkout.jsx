import { useRef, useState } from 'react'
import { Link, useLocation, useOutletContext } from 'react-router-dom'
import { Banknote, Check, ChevronRight, ShoppingBag, Info } from '../components/icons'
import { useCart } from '../context/cart'
import { money } from '../config/store'
import CatalogImage from '../components/CatalogImage'
import { normalizePhone, submitOrder } from '../services/checkout'

export default function Checkout() {
  const location = useLocation()
  return <CheckoutForm key={location.key} buyNow={location.state?.buyNow} />
}

function CheckoutForm({ buyNow }) {
  const cart = useCart()
  const items = buyNow ? [buyNow] : cart.items
  const subtotal = buyNow ? buyNow.price * buyNow.quantity : cart.subtotal
  const settings = useOutletContext()
  const [areaId, setAreaId] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [quote, setQuote] = useState(null)
  const [order, setOrder] = useState(null)
  const submitting = useRef(false)
  const charge = settings.deliveryAreas.find(
    (area) => area.id === areaId,
  )?.charge
  const cartKey = JSON.stringify([areaId, items])
  const currentQuote = quote?.cartKey === cartKey ? quote : null
  const displayedSubtotal = currentQuote?.subtotal ?? subtotal
  const displayedCharge = currentQuote?.deliveryCharge ?? charge
  const canDeliver = settings.deliveryAreas.some((area) => area.charge != null)

  async function placeOrder(event) {
    event.preventDefault()
    if (charge == null || submitting.current) return
    const form = new FormData(event.currentTarget)
    const customer = {
      name: form.get('name').trim(),
      phone: normalizePhone(form.get('phone')),
      address: form.get('address').trim(),
    }
    if (!customer.name || !customer.address || !/^01[3-9]\d{8}$/.test(customer.phone)) {
      setError('Enter your name, delivery address, and a valid Bangladeshi mobile number.')
      return
    }
    submitting.current = true
    setBusy(true)
    setError('')
    try {
      const result = await submitOrder(
        {
          customer,
          areaId,
          items: items.map(({ id, color, size, quantity }) => ({
            productId: id,
            color: color || '',
            size: size || '',
            quantity,
          })),
        },
        { subtotal: displayedSubtotal, deliveryCharge: displayedCharge },
      )
      setOrder(result)
      if (!buyNow) cart.clear()
    } catch (failure) {
      const { details, code } = failure
      if (code === 'functions/failed-precondition' && details?.reason === 'price-changed') {
        setQuote({ ...details, cartKey })
        setError('The order amount changed. Review the updated total before placing your order.')
      } else if (['functions/failed-precondition', 'functions/invalid-argument', 'functions/already-exists'].includes(code)) {
        setError(failure.message)
      } else {
        setError('We could not confirm your order. Retry with the same details to avoid placing it twice.')
      }
    } finally {
      submitting.current = false
      setBusy(false)
    }
  }
  return (
    <div className="container page">
      <div className="breadcrumb">
        <Link to="/">Home</Link>
        <ChevronRight size={14} />
        <Link to="/cart">Bag</Link>
        <ChevronRight size={14} /> Checkout
      </div>
      {!order && <h1>Checkout</h1>}
      {!order && !canDeliver && (
        <div className="notice">
          <Info size={20} />
          <span>Delivery charges are not configured yet. Please contact the store.</span>
        </div>
      )}
      {order ? (
        <section className="confirmation" aria-labelledby="order-success-title">
          <div className="confirmation-check"><Check size={34} aria-hidden="true" /></div>
          <div role="status">
            <h1 id="order-success-title">Thank you for your order!</h1>
            <p>Your order has been placed successfully.</p>
          </div>
          <p>
            Our customer care team will contact you shortly to confirm your order
            and delivery details.
          </p>
          <dl className="confirmation-details">
            <div><dt>Order reference</dt><dd>{order.orderId}</dd></div>
            <div><dt>Order total</dt><dd>{money(order.total)}</dd></div>
            <div><dt>Payment method</dt><dd>Cash on delivery</dd></div>
          </dl>
          <Link className="button button-primary" to="/shop">Continue Shopping</Link>
        </section>
      ) : !items.length ? (
        <div className="empty">
          <ShoppingBag size={42} />
          <h2>Your shopping bag is empty</h2>
          <Link className="button button-primary" to="/shop">
            Browse collection
          </Link>
        </div>
      ) : (
        <form
          className="checkout-grid"
          onSubmit={placeOrder}
        >
          <div className="checkout-form">
            <h2>Delivery information</h2>
            <p lang="bn">আপনার নাম, মোবাইল নম্বর ও ঠিকানা দিন।</p>
            {[
              ['name', 'Full name', 'text', 'name'],
              ['phone', 'Mobile number', 'tel', 'tel'],
              ['address', 'Delivery address', 'textarea', 'street-address'],
            ].map(([name, label, type, autocomplete]) => (
              <label className="form-field" key={name}>
                {label}
                {type === 'textarea' ? (
                  <textarea
                    name={name}
                    required
                    disabled={busy}
                    rows={3}
                    autoComplete={autocomplete}
                    maxLength={300}
                  />
                ) : (
                  <input
                    name={name}
                    required
                    disabled={busy}
                    type={type}
                    autoComplete={autocomplete}
                    maxLength={name === 'phone' ? 20 : 100}
                  />
                )}
              </label>
            ))}
            <label className="form-field">
              Delivery area
              <select
                name="area"
                required
                disabled={busy}
                value={areaId}
                onChange={(event) => setAreaId(event.target.value)}
              >
                <option value="">Select delivery area</option>
                {settings.deliveryAreas.map((area) => (
                  <option
                    key={area.id}
                    value={area.id}
                  >
                    {area.name}
                    {area.charge !== null ? ` — ${money(area.charge)}` : ''}
                  </option>
                ))}
              </select>
            </label>
            <h2>Payment method</h2>
            <div className="payment">
              <Banknote />
              <div>
                <strong>Cash on delivery</strong>
                <p>ক্যাশ অন ডেলিভারি</p>
              </div>
            </div>
          </div>
          <aside className="summary">
            <h2>Order summary</h2>
            {items.map((item) => (
              <div className="checkout-item" key={item.lineId}>
                <CatalogImage
                  src={item.thumbnail}
                  width="50"
                  height="50"
                  alt=""
                />
                <span>
                  {item.name}
                  {(item.color || item.size) && (
                    <small>{[item.color, item.size].filter(Boolean).join(' · ')}</small>
                  )}
                  <small>Qty {item.quantity}</small>
                </span>
                {!currentQuote && <strong>{money(item.quantity * item.price)}</strong>}
              </div>
            ))}
            <div className="summary-line">
              <span>Subtotal</span>
              <strong>{money(displayedSubtotal)}</strong>
            </div>
            <div className="summary-line">
              <span>Delivery charge</span>
              <strong>
                {!areaId
                  ? 'Select area'
                  : displayedCharge == null
                    ? 'Unavailable'
                    : money(displayedCharge)}
              </strong>
            </div>
            <div className="summary-total">
              <span>Total</span>
              <strong>{displayedCharge == null ? '—' : money(displayedSubtotal + displayedCharge)}</strong>
            </div>
            {error && <p role="alert">{error}</p>}
            <button className="button button-primary" type="submit" disabled={charge == null || busy}>
              {busy ? 'Placing order…' : 'Place order'}
            </button>
            <Link className="text-link" to="/contact">
              Contact the store
            </Link>
          </aside>
        </form>
      )}
    </div>
  )
}
