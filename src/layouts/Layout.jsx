import { useState, useEffect, useRef } from 'react'
import {
  Link,
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
} from 'react-router-dom'
import {
  Search,
  ShoppingBag,
  Menu,
  X,
  Phone,
  ArrowUpRight,
  Facebook,
  MessageCircle,
} from '../components/icons'
import Logo from '../components/Logo'
import { useCart } from '../context/cart'
import { getCategories, getSettings } from '../services/catalog'
import { categoryName, store } from '../config/store'
import { businessContact } from '../utils/businessContact'

function SearchForm({ onDone }) {
  const [query, setQuery] = useState('')
  const navigate = useNavigate()
  return (
    <form
      className="search-box"
      role="search"
      onSubmit={(event) => {
        event.preventDefault()
        navigate(`/shop?q=${encodeURIComponent(query.trim())}`)
        onDone?.()
      }}
    >
      <input
          aria-label="পণ্য খুঁজুন"
        placeholder="পণ্য খুঁজুন…"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      <button aria-label="খুঁজুন" type="submit">
        <Search size={20} />
      </button>
    </form>
  )
}

const navigation = [
  ['হোম', '/'],
  ['সকল পণ্য', '/shop'],
  ['যোগাযোগ', '/contact'],
  ['অফার', '/shop?collection=offers'],
]

export default function Layout() {
  const [menu, setMenu] = useState(false)
  const menuButton = useRef(null)
  const [searchOpen, setSearchOpen] = useState(false)
  const { count } = useCart()
  const [settings, setSettings] = useState(store)
  const contact = businessContact(settings)
  const [categories, setCategories] = useState([])
  const categoryLinks = categories.map((category) => [
    categoryName(category),
    '/shop?category=' + encodeURIComponent(category.id),
  ])
  const desktopLinks = [
    ...navigation.slice(0, 2),
    ...categoryLinks.slice(0, 4),
    navigation[2],
  ]
  const closeOnEscape = (event) => {
    if (!menu || event.key !== 'Escape') return
    setMenu(false)
    menuButton.current?.focus()
  }
  useEffect(() => {
    let mounted = true
    getSettings()
      .then((data) => {
        if (mounted) setSettings(data)
      })
      .catch(() => {})
    getCategories()
      .then((data) => {
        if (mounted) setCategories(data)
      })
      .catch(() => {})
    return () => {
      mounted = false
    }
  }, [])
  const location = useLocation()
  useEffect(() => {
    if (!location.hash) window.scrollTo(0, 0)
  }, [location.pathname, location.search, location.hash])
  return (
    <>
      <a
        className="skip-link"
        href="#main"
        onClick={(event) => {
          event.preventDefault()
          document.getElementById('main')?.focus()
        }}
      >
        মূল বিষয়বস্তুতে যান
      </a>
      <div className="top-strip">
        <span>{settings.tagline}</span>
        <Link to="/contact">
          সহায়তা চান? <ArrowUpRight size={12} />
        </Link>
      </div>
      <header className="header" onKeyDown={closeOnEscape}>
        <div className="container header-main">
          <button
            className="icon-button mobile-menu"
            ref={menuButton}
            aria-label={menu ? 'মেনু বন্ধ করুন' : 'মেনু খুলুন'}
            aria-controls="mobile-navigation"
            aria-expanded={menu}
            onClick={() => {
              setMenu(!menu)
              setSearchOpen(false)
            }}
          >
            {menu ? <X /> : <Menu />}
          </button>
          <Logo settings={settings} />
          <div className="desktop-search">
            <SearchForm />
          </div>
          <div className="header-actions">
            <button
              className="icon-button mobile-search-button"
              aria-label={searchOpen ? 'খোঁজ বন্ধ করুন' : 'পণ্য খুঁজুন'}
              aria-expanded={searchOpen}
              onClick={() => {
                setSearchOpen(!searchOpen)
                setMenu(false)
              }}
            >
              <Search />
            </button>
            <Link className="contact-top" to="/contact">
              <Phone size={19} />
              <span>সহায়তা</span>
            </Link>
            <Link
              to="/cart"
              className="cart-link"
              aria-label={`শপিং ব্যাগ, ${count}টি পণ্য`}
            >
              <ShoppingBag size={24} strokeWidth={1.7} />
              <span className="cart-count">{count}</span>
              <span className="cart-label">ব্যাগ</span>
            </Link>
          </div>
        </div>
        <nav className="desktop-nav" aria-label="প্রধান মেনু">
          <div className="container nav-inner">
            {desktopLinks.map(([label, url]) => (
              <NavLink
                key={url}
                className={
                  location.pathname + location.search === url
                    ? 'active-nav'
                    : ''
                }
                to={url}
                end
              >
                {label}
              </NavLink>
            ))}
            <Link className="offer-nav" to="/shop?collection=offers">
              অফার
            </Link>
          </div>
        </nav>
        {searchOpen && (
          <div className="mobile-search container">
            <SearchForm onDone={() => setSearchOpen(false)} />
          </div>
        )}
        <nav
          id="mobile-navigation"
          className="mobile-nav"
          aria-label="মোবাইল মেনু"
          hidden={!menu}
        >
          <ul aria-label="প্রধান মেনু">
            {navigation.map(([label, url]) => (
              <li key={url}>
                <Link to={url} onClick={() => setMenu(false)}>{label}</Link>
              </li>
            ))}
          </ul>
          {categoryLinks.length > 0 && (
            <div className="mobile-nav-categories">
              <h2 id="mobile-category-heading">পণ্যের ক্যাটাগরি</h2>
              <ul aria-labelledby="mobile-category-heading">
                {categoryLinks.map(([label, url]) => (
                  <li key={url}>
                    <Link to={url} onClick={() => setMenu(false)}>{label}</Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </nav>
      </header>
      <main id="main" tabIndex={-1}>
        <Outlet context={settings} />
      </main>
      <footer className="footer">
        <div className="container footer-grid">
          <div>
            <Logo settings={settings} />
            <p lang="bn">মার্জিত পোশাকে আপনার নিজস্ব সৌন্দর্য।</p>
            <p>প্রতিদিনের জন্য মার্জিত পোশাক।</p>
          </div>
          <div>
            <h3>পণ্য দেখুন</h3>
            {desktopLinks.slice(1, -1).map(([label, url]) => (
              <Link to={url} key={url}>
                {label}
              </Link>
            ))}
          </div>
          <div>
            <h3>কাস্টমার কেয়ার</h3>
            <Link to="/contact">যোগাযোগ ও সহায়তা</Link>
            <Link to="/contact#wholesale">পাইকারি কেনাকাটার তথ্য</Link>
            <Link to="/cart">শপিং ব্যাগ</Link>
            <Link to="/checkout">অর্ডার সম্পন্ন করুন</Link>
          </div>
          <div>
            <h3>যোগাযোগের মাধ্যম</h3>
            <p>সহায়তা ও অর্ডারের জন্য যোগাযোগ করুন।</p>
            {contact.phoneHref && (
              <a className="footer-contact" href={contact.phoneHref}>
                <Phone size={17} /> {contact.phone}
              </a>
            )}
            {contact.whatsappHref ? (
              <a className="footer-contact" href={contact.whatsappHref} target="_blank" rel="noopener noreferrer">
                <MessageCircle size={17} /> WhatsApp
              </a>
            ) : (
              <Link to="/contact" className="footer-contact">
                <MessageCircle size={17} /> WhatsApp
              </Link>
            )}
            {contact.emailHref && <a href={contact.emailHref}>{contact.email}</a>}
            {contact.mapHref && (
              <a href={contact.mapHref} target="_blank" rel="noopener noreferrer">
                {contact.address || 'মানচিত্রে দেখুন'}
              </a>
            )}
            {contact.facebookHref && (
              <a className="footer-contact" href={contact.facebookHref} target="_blank" rel="noopener noreferrer">
                <Facebook size={17} aria-hidden="true" /> ফেসবুক পেজ
              </a>
            )}
          </div>
        </div>
        <div className="container footer-bottom">
          <span>
            © {new Date().getFullYear()} {settings.name}
          </span>
          <span>বাংলাদেশ · টাকা (৳)</span>
        </div>
      </footer>
    </>
  )
}
