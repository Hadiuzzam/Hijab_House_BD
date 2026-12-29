import { useState } from 'react'

export default function CatalogImage({ src, alt = '', ...props }) {
  const [failed, setFailed] = useState('')
  if (!src || failed === src)
    return <span className="image-empty" aria-hidden="true" />
  return <img src={src} alt={alt} {...props} onError={() => setFailed(src)} />
}
