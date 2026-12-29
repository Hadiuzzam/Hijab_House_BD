import { Link } from 'react-router-dom'
import logo from '../assets/logo-header.webp'
import { store } from '../config/store'

export default function Logo({ settings = store }) {
  return (
    <Link to="/" className="brand" aria-label={`${settings.name} home`}>
      <img src={logo} width="64" height="64" alt="" fetchPriority="high" />
      <span className="brand-copy">
        <strong>{settings.name}</strong>
        <small>{settings.tagline}</small>
      </span>
    </Link>
  )
}
