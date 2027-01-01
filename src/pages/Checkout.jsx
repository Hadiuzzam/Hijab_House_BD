import { useRef, useState } from 'react'
import { Link, useLocation, useOutletContext } from 'react-router-dom'
import { Banknote, Check, ChevronRight, ShoppingBag, Info } from '../components/icons'
import { useCart } from '../context/cart'
import { money } from '../config/store'
import CatalogImage from '../components/CatalogImage'
import { normalizePhone, submitOrder } from '../services/checkout'

const orderErrors = {
  'An item or its selected option is unavailable. Review your bag.':
    'একটি পণ্য বা বাছাই করা রং বা সাইজ এখন পাওয়া যাচ্ছে না। শপিং ব্যাগ দেখে নিন।',
  'This delivery area is unavailable. Choose another area or contact the store.':
    'এই এলাকায় এখন ডেলিভারি দেওয়া যাচ্ছে না। অন্য এলাকা বেছে নিন অথবা দোকানে যোগাযোগ করুন।',
  'Enter a valid Bangladeshi mobile number.':
    'সঠিক বাংলাদেশি মোবাইল নম্বর দিন।',
  'Enter a valid quantity for each item.':
    'প্রতিটি পণ্যের সঠিক পরিমাণ দিন।',
  'An order can include up to 15 different products. Combine duplicate selections.':
    'একটি অর্ডারে সর্বোচ্চ ১৫ ধরনের পণ্য নেওয়া যাবে। একই পণ্যের পরিমাণ একসঙ্গে দিন।',
}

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
      setError('আপনার নাম, ডেলিভারির ঠিকানা ও সঠিক বাংলাদেশি মোবাইল নম্বর দিন।')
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
        setError('অর্ডারের মূল্য বদলেছে। অর্ডার করার আগে নতুন মোট মূল্য দেখে নিন।')
      } else if (['functions/failed-precondition', 'functions/invalid-argument', 'functions/already-exists'].includes(code)) {
        setError(
          code === 'functions/already-exists'
            ? 'এই অর্ডারের অনুরোধটি আগে ব্যবহার করা হয়েছে। আবার চেষ্টা করার আগে দোকানে যোগাযোগ করুন।'
            : orderErrors[failure.message] || 'অর্ডারের তথ্য, পণ্য ও ডেলিভারি এলাকা দেখে আবার চেষ্টা করুন।',
        )
      } else {
        setError('অর্ডারটি গ্রহণ করা হয়েছে কি না নিশ্চিত হওয়া যায়নি। একই তথ্য দিয়ে আবার চেষ্টা করুন, যাতে একই অর্ডার দুবার না হয়।')
      }
    } finally {
      submitting.current = false
      setBusy(false)
    }
  }
  return (
    <div className="container page">
      <div className="breadcrumb">
        <Link to="/">হোম</Link>
        <ChevronRight size={14} />
        <Link to="/cart">শপিং ব্যাগ</Link>
        <ChevronRight size={14} /> অর্ডার সম্পন্ন করুন
      </div>
      {!order && <h1>অর্ডার সম্পন্ন করুন</h1>}
      {!order && !canDeliver && (
        <div className="notice">
          <Info size={20} />
          <span>ডেলিভারি চার্জ এখনো ঠিক করা হয়নি। দোকানে যোগাযোগ করুন।</span>
        </div>
      )}
      {order ? (
        <section className="confirmation" aria-labelledby="order-success-title">
          <div className="confirmation-check"><Check size={34} aria-hidden="true" /></div>
          <div role="status">
            <h1 id="order-success-title">আপনার অর্ডারের জন্য ধন্যবাদ!</h1>
            <p>আপনার অর্ডার সফলভাবে গ্রহণ করা হয়েছে।</p>
          </div>
          <p>
            অর্ডার ও ডেলিভারির তথ্য নিশ্চিত করতে আমাদের কাস্টমার কেয়ার টিম শীঘ্রই আপনার সঙ্গে যোগাযোগ করবে।
          </p>
          <dl className="confirmation-details">
            <div><dt>অর্ডার নম্বর</dt><dd>{order.orderId}</dd></div>
            <div><dt>অর্ডারের সর্বমোট</dt><dd>{money(order.total)}</dd></div>
            <div><dt>পেমেন্ট পদ্ধতি</dt><dd>ক্যাশ অন ডেলিভারি</dd></div>
          </dl>
          <Link className="button button-primary" to="/shop">কেনাকাটা চালিয়ে যান</Link>
        </section>
      ) : !items.length ? (
        <div className="empty">
          <ShoppingBag size={42} />
          <h2>আপনার শপিং ব্যাগ খালি</h2>
          <Link className="button button-primary" to="/shop">
            সকল পণ্য দেখুন
          </Link>
        </div>
      ) : (
        <form
          className="checkout-grid"
          onSubmit={placeOrder}
        >
          <div className="checkout-form">
            <h2>ডেলিভারির তথ্য</h2>
            <p lang="bn">আপনার নাম, মোবাইল নম্বর ও ঠিকানা দিন।</p>
            {[
              ['name', 'পুরো নাম', 'text', 'name'],
              ['phone', 'মোবাইল নম্বর', 'tel', 'tel'],
              ['address', 'ডেলিভারির ঠিকানা', 'textarea', 'street-address'],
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
              ডেলিভারি এলাকা
              <select
                name="area"
                required
                disabled={busy}
                value={areaId}
                onChange={(event) => setAreaId(event.target.value)}
              >
                <option value="">ডেলিভারি এলাকা বেছে নিন</option>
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
            <h2>পেমেন্ট পদ্ধতি</h2>
            <div className="payment">
              <Banknote />
              <div>
                <strong>ক্যাশ অন ডেলিভারি</strong>
              </div>
            </div>
          </div>
          <aside className="summary">
            <h2>অর্ডারের হিসাব</h2>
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
                  <small>পরিমাণ: {item.quantity}</small>
                </span>
                {!currentQuote && <strong>{money(item.quantity * item.price)}</strong>}
              </div>
            ))}
            <div className="summary-line">
              <span>পণ্যের মোট মূল্য</span>
              <strong>{money(displayedSubtotal)}</strong>
            </div>
            <div className="summary-line">
              <span>ডেলিভারি চার্জ</span>
              <strong>
                {!areaId
                  ? 'এলাকা বেছে নিন'
                  : displayedCharge == null
                    ? 'পাওয়া যাচ্ছে না'
                    : money(displayedCharge)}
              </strong>
            </div>
            <div className="summary-total">
              <span>সর্বমোট</span>
              <strong>{displayedCharge == null ? '—' : money(displayedSubtotal + displayedCharge)}</strong>
            </div>
            {error && <p role="alert">{error}</p>}
            <button className="button button-primary button-action" type="submit" disabled={charge == null || busy}>
              {busy ? 'অর্ডার হচ্ছে…' : 'অর্ডার করুন'}
            </button>
            <Link className="text-link" to="/contact">
              দোকানে যোগাযোগ করুন
            </Link>
          </aside>
        </form>
      )}
    </div>
  )
}
