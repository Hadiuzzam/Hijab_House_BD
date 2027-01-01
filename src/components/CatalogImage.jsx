import { useState } from 'react'

export default function CatalogImage({ src, alt = '', ...props }) {
  const [failed, setFailed] = useState('')
  const [loaded, setLoaded] = useState('')
  if (!src || failed === src)
    return (
      <span
        className="image-empty"
        role={alt ? 'img' : undefined}
        aria-label={alt || undefined}
        aria-hidden={!alt || undefined}
      />
    )
  return (
    <img
      src={src}
      alt={alt}
      {...props}
      data-image-loading={alt && loaded !== src ? '' : undefined}
      onLoad={alt ? () => setLoaded(src) : undefined}
      onError={() => setFailed(src)}
    />
  )
}
