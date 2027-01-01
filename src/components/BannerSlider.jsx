import { useEffect, useReducer, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronLeft, ChevronRight, Pause, Play } from './icons'

function show(state, id) {
  return state.ready[id]
    ? { ...state, active: id, target: null }
    : { ...state, target: id }
}

function updateSlides(state, action) {
  if (action.type === 'show') return show(state, action.id)
  if (action.type === 'load') {
    const next = { ...state, ready: { ...state.ready, [action.id]: action.ratio } }
    return state.target === action.id ? show(next, action.id) : next
  }
  const next = { ...state, failed: [...state.failed, action.id] }
  if (state.active === action.id && action.fallback) return show(next, action.fallback)
  return state.target === action.id ? { ...next, target: null } : next
}

export default function BannerSlider({ banners }) {
  const [slides, dispatch] = useReducer(updateSlides, {
    active: banners[0].id, target: null, ready: {}, failed: [],
  })
  const [paused, setPaused] = useState(
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const touch = useRef(null)
  const swiped = useRef(false)
  const available = banners.filter(({ id }) => !slides.failed.includes(id))
  const index = available.findIndex(({ id }) => id === slides.active)
  const ready = Boolean(slides.ready[slides.active])
  const activeBanner = banners.find(({ id }) => id === slides.active)
  const ratio = slides.ready[slides.active] || activeBanner.ratio
  const rotating = available.length > 1
  const next = rotating ? available[(index + 1) % available.length].id : null

  useEffect(() => {
    if (!next || !ready || slides.target || paused || hovered || focused) return
    const timer = window.setTimeout(() => dispatch({ type: 'show', id: next }), 6000)
    return () => window.clearTimeout(timer)
  }, [next, ready, slides.active, slides.target, paused, hovered, focused])

  function move(direction) {
    if (!rotating) return
    const position = (Math.max(index, 0) + direction + available.length) % available.length
    dispatch({ type: 'show', id: available[position].id })
  }

  return (
    <section
      className="banner-frame"
      style={{ aspectRatio: ratio }}
      aria-label="স্টোরের ব্যানার"
      onPointerEnter={(event) => { if (event.pointerType === 'mouse') setHovered(true) }}
      onPointerLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false)
      }}
      onTouchStart={(event) => {
        const point = event.touches[0]
        touch.current = { x: point.clientX, y: point.clientY }
        swiped.current = false
      }}
      onTouchCancel={() => { touch.current = null }}
      onTouchEnd={(event) => {
        if (!touch.current || !rotating) return
        const point = event.changedTouches[0]
        const dx = point.clientX - touch.current.x
        const dy = point.clientY - touch.current.y
        touch.current = null
        if (Math.abs(dx) < 45 || Math.abs(dx) <= Math.abs(dy)) return
        swiped.current = true
        move(dx < 0 ? 1 : -1)
      }}
    >
      {available.filter(({ id }) =>
        id === slides.active || slides.ready[id] ||
        id === slides.target || (ready && id === next),
      ).map((banner) => {
        const visible = banner.id === slides.active && ready
        const destination = banner.ctaUrl || '/shop'
        const props = {
          className: visible ? 'banner-slide is-visible' : 'banner-slide',
          inert: !visible,
          onClick: (event) => {
            if (swiped.current && event.detail) event.preventDefault()
            swiped.current = false
          },
        }
        const image = (
          <img
            src={banner.image}
            alt={banner.heading || 'Hijab House BD'}
            fetchPriority={banner.id === banners[0].id ? 'high' : 'low'}
            decoding="async"
            onLoad={({ currentTarget: image }) => dispatch({
              type: 'load',
              id: banner.id,
              ratio: image.naturalWidth / image.naturalHeight,
            })}
            onError={() => dispatch({
              type: 'error',
              id: banner.id,
              fallback: available.find(({ id }) => id !== banner.id)?.id,
            })}
          />
        )
        return /^https:\/\//i.test(destination) ? (
          <a key={banner.id} href={destination} {...props}>{image}</a>
        ) : (
          <Link
            key={banner.id}
            to={/^\/(?![\\/])/.test(destination) ? destination : '/shop'}
            {...props}
          >
            {image}
          </Link>
        )
      })}
      {rotating && ready && (
        <>
          <button className="banner-arrow banner-prev" type="button" aria-label="আগের ব্যানার" onClick={() => move(-1)}>
            <ChevronLeft aria-hidden="true" />
          </button>
          <button className="banner-arrow banner-next" type="button" aria-label="পরের ব্যানার" onClick={() => move(1)}>
            <ChevronRight aria-hidden="true" />
          </button>
          <button
            className="banner-pause"
            type="button"
            aria-label={paused ? 'ব্যানার চালু করুন' : 'ব্যানার থামান'}
            onClick={() => setPaused(!paused)}
          >
            {paused ? <Play size={16} /> : <Pause size={16} />}
          </button>
        </>
      )}
    </section>
  )
}
