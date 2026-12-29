import { useState, useEffect } from 'react'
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
  Globe,
  MessageCircle,
} from '../components/icons'
import Logo from '../components/Logo'
import { useCart } from '../context/cart'
import { getCategories, getSettings } from '../services/catalog'
import { store } from '../config/store'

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
        aria-label="Search products"
        placeholder="Search your favourite style..."
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      <button aria-label="Search" type="submit">
        <Search size={20} />
      </button>
    </form>
  )
}

export default function Layout() {
  const [menu, setMenu] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const { count } = useCart()
  const [settings, setSettings] = useState(store)
  const [categories, setCategories] = useState([])
  const links = [
    ['Home', '/'],
    ['Shop All', '/shop'],
    ...categories
      .slice(0, 4)
      .map((category) => [
        category.name,
        '/shop?category=' + encodeURIComponent(category.id),
      ]),
    ['Contact', '/contact'],
  ]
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
        Skip to content
      </a>
      <div className="top-strip">
        <span>{settings.tagline}</span>
        <Link to="/contact">
          Need help? <ArrowUpRight size={12} />
        </Link>
      </div>
      <header className="header">
        <div className="container header-main">
          <button
            className="icon-button mobile-menu"
            aria-label={menu ? 'Close menu' : 'Open menu'}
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
              aria-label="Toggle search"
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
              <span>Support</span>
            </Link>
            <Link
              to="/cart"
              className="cart-link"
              aria-label={`Shopping bag, ${count} items`}
            >
              <ShoppingBag size={24} strokeWidth={1.7} />
              <span className="cart-count">{count}</span>
              <span className="cart-label">Bag</span>
            </Link>
          </div>
        </div>
        <nav className="desktop-nav" aria-label="Main navigation">
          <div className="container nav-inner">
            {links.map(([label, url]) => (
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
              Offers
            </Link>
          </div>
        </nav>
        {searchOpen && (
          <div className="mobile-search container">
            <SearchForm onDone={() => setSearchOpen(false)} />
          </div>
        )}
        {menu && (
          <nav className="mobile-nav" aria-label="Mobile navigation">
            {links.map(([label, url]) => (
              <Link key={url} to={url} onClick={() => setMenu(false)}>
                {label}
              </Link>
            ))}
            <Link to="/shop?collection=offers" onClick={() => setMenu(false)}>
              Offers
            </Link>
          </nav>
        )}
      </header>
      <main id="main" tabIndex={-1}>
        <Outlet context={settings} />
      </main>
      <footer className="footer">
        <div className="container footer-grid">
          <div>
            <Logo settings={settings} />
            <p lang="bn">মার্জিত পোশাকে আপনার নিজস্ব সৌন্দর্য।</p>
            <p>Modest fashion for your everyday moments.</p>
          </div>
          <div>
            <h3>Explore</h3>
            {links.slice(1, -1).map(([label, url]) => (
              <Link to={url} key={url}>
                {label}
              </Link>
            ))}
          </div>
          <div>
            <h3>Customer care</h3>
            <Link to="/contact">Contact & support</Link>
            <Link to="/contact#wholesale">Wholesale inquiries</Link>
            <Link to="/cart">Shopping bag</Link>
            <Link to="/checkout">Checkout</Link>
          </div>
          <div>
            <h3>Stay connected</h3>
            <p>Find support and ordering options.</p>
            <Link to="/contact" className="footer-contact">
              <MessageCircle size={17} /> WhatsApp & Facebook
            </Link>
            <Link to="/contact" className="footer-contact">
              <Globe size={17} /> Social channels
            </Link>
          </div>
        </div>
        <div className="container footer-bottom">
          <span>
            © {new Date().getFullYear()} {settings.name}
          </span>
          <span>Bangladesh · BDT ৳</span>
        </div>
      </footer>
    </>
  )
}
