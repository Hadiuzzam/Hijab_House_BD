import { useEffect } from 'react'
import { Link, useLocation, useOutletContext } from 'react-router-dom'
import {
  Phone,
  MessageCircle,
  Globe,
  Package,
  ChevronRight,
} from '../components/icons'

function whatsappUrl(value) {
  const digits = String(value || '').replace(/\D/g, '')
  return /^\d{7,15}$/.test(digits) ? 'https://wa.me/' + digits : ''
}

function facebookUrl(value) {
  try {
    const url = new URL(value)
    return url.protocol === 'https:' &&
      /^(?:www\.|m\.)?facebook\.com$/.test(url.hostname)
      ? url.href
      : ''
  } catch {
    return ''
  }
}

const contacts = [
  {
    label: 'WhatsApp ordering',
    icon: MessageCircle,
    field: 'whatsapp',
    href: whatsappUrl,
  },
  {
    label: 'Facebook page',
    icon: Globe,
    field: 'facebook',
    href: facebookUrl,
  },
  {
    label: 'Phone support',
    icon: Phone,
    field: 'phone',
    href: (value) =>
      /^\+?[\d\s()-]{7,24}$/.test(value || '')
        ? 'tel:' + value.replace(/[^+\d]/g, '')
        : '',
  },
  {
    label: 'Wholesale inquiry',
    icon: Package,
    field: 'wholesale',
    href: whatsappUrl,
    id: 'wholesale',
  },
]

export default function Contact() {
  const settings = useOutletContext()
  const { hash } = useLocation()
  useEffect(() => {
    if (hash === '#wholesale') {
      const section = document.getElementById('wholesale')
      section?.focus({ preventScroll: true })
      section?.scrollIntoView()
    }
  }, [hash])
  return (
    <div className="container page">
      <div className="breadcrumb">
        <Link to="/">Home</Link>
        <ChevronRight size={14} /> Contact
      </div>
      <div className="shop-intro">
        <p className="eyebrow">CUSTOMER CARE</p>
        <h1>We're here to help</h1>
        <p lang="bn">অর্ডার, পণ্য ও পাইকারি বিক্রয় সংক্রান্ত যোগাযোগ।</p>
      </div>
      {settings.address && <p className="muted">{settings.address}</p>}
      <div className="contact-grid">
        {contacts.map(({ label, icon: Icon, field, href, id }) => {
          const url = href(settings.contact[field])
          const info =
            field === 'phone'
              ? settings.contact.support
              : field === 'wholesale'
                ? settings.contact.wholesaleInformation
                : ''
          return (
            <article
              className="contact-card"
              key={label}
              id={id}
              tabIndex={id ? -1 : undefined}
            >
              <Icon size={32} />
              <h2>{label}</h2>
              <p>
                {info ||
                  (url
                    ? 'Get in touch with our team.'
                    : 'Contact details are pending verification.')}
              </p>
              {url ? (
                <a
                  className="button button-primary"
                  href={url}
                  target={label === 'Phone support' ? undefined : '_blank'}
                  rel="noopener noreferrer"
                >
                  Contact us
                </a>
              ) : (
                <button className="button button-outline" disabled>
                  Currently unavailable
                </button>
              )}
            </article>
          )
        })}
      </div>
    </div>
  )
}
