import { useEffect } from 'react'
import { Link, useLocation, useOutletContext } from 'react-router-dom'
import { businessContact, whatsappUrl } from '../utils/businessContact'
import {
  Phone,
  MessageCircle,
  Facebook,
  Package,
  ChevronRight,
} from '../components/icons'

const contactCards = (settings, info) => [
  {
    label: 'WhatsApp-এ অর্ডার',
    icon: MessageCircle,
    info: info.whatsapp,
    url: info.whatsappHref,
  },
  {
    label: 'ফেসবুক পেজ',
    icon: Facebook,
    url: info.facebookHref,
  },
  {
    label: 'ফোনে সহায়তা',
    icon: Phone,
    info: info.phone,
    url: info.phoneHref,
  },
  {
    label: 'পাইকারি কেনাকাটার খোঁজ',
    icon: Package,
    info: settings.contact.wholesaleInformation,
    url: whatsappUrl(settings.contact.wholesale),
    id: 'wholesale',
  },
]

export default function Contact() {
  const settings = useOutletContext()
  const info = businessContact(settings)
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
        <Link to="/">হোম</Link>
        <ChevronRight size={14} /> যোগাযোগ
      </div>
      <div className="shop-intro">
        <p className="eyebrow">কাস্টমার কেয়ার</p>
        <h1>সহায়তার জন্য যোগাযোগ করুন</h1>
        <p lang="bn">অর্ডার, পণ্য ও পাইকারি বিক্রয় সংক্রান্ত যোগাযোগ।</p>
      </div>
      {info.address && <p className="muted">{info.address}</p>}
      {info.mapHref && (
        <a className="text-link" href={info.mapHref} target="_blank" rel="noopener noreferrer">
          মানচিত্রে দেখুন
        </a>
      )}
      {info.emailHref && <p><a className="text-link" href={info.emailHref}>{info.email}</a></p>}
      {info.support && <p className="muted">{info.support}</p>}
      <div className="contact-grid">
        {contactCards(settings, info).map(({ label, icon: Icon, info, url, id }) => (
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
                    ? 'আমাদের সঙ্গে যোগাযোগ করুন।'
                    : 'যোগাযোগের তথ্য এখনো যোগ করা হয়নি।')}
              </p>
              {url ? (
                <a
                  className="button button-primary"
                  href={url}
                  target={url.startsWith('tel:') ? undefined : '_blank'}
                  rel="noopener noreferrer"
                >
                  যোগাযোগ করুন
                </a>
              ) : (
                <button className="button button-outline" disabled>
                  এখন পাওয়া যাচ্ছে না
                </button>
              )}
            </article>
        ))}
      </div>
    </div>
  )
}
