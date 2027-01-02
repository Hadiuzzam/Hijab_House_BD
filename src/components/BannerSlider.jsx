import { useEffect, useReducer, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronLeft, ChevronRight } from './icons'

function show(state, id) {
  if (id === state.active) return { ...state, target: null }
  if (state.previous || !state.ready[id]) return { ...state, target: id }
  return {
    ...state,
    active: id,
    previous: state.ready[state.active] ? state.active : null,
    target: null,
  }
}

function updateSlides(state, action) {
  if (action.type === 'show') return show(state, action.id)
  if (action.type === 'settle') {
    if (!state.previous || state.active !== action.id) return state
    const settled = { ...state, previous: null }
    return state.target ? show(settled, state.target) : settled
  }
  if (action.type === 'load') {
    const next = { ...state, ready: { ...state.ready, [action.id]: true } }
    return state.target === action.id ? show(next, action.id) : next
  }
  const next = { ...state, failed: [...state.failed, action.id] }
  if (state.active === action.id && action.fallback) return show(next, action.fallback)
  return state.target === action.id ? { ...next, target: null } : next
}

export default function BannerSlider({ banners, onReady }) {
  const [slides, dispatch] = useReducer(updateSlides, {
    active: banners[0].id, previous: null, target: null, ready: {}, failed: [],
  })
  const [reducedMotion, setReducedMotion] = useState(
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  const touch = useRef(null)
  const swiped = useRef(false)
  const available = banners.filter(({ id }) => !slides.failed.includes(id))
  const index = available.findIndex(({ id }) => id === slides.active)
  const ready = Boolean(slides.ready[slides.active])
  const rotating = available.length > 1
  const next = rotating ? available[(index + 1) % available.length].id : null

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = (event) => setReducedMotion(event.matches)
    preference.addEventListener('change', update)
    return () => preference.removeEventListener('change', update)
  }, [])

  useEffect(() => {
    if (ready || available.length === 0) onReady(true)
  }, [available.length, onReady, ready])

  useEffect(() => {
    if (!next || !ready || slides.target || reducedMotion) return
    const timer = window.setTimeout(() => dispatch({ type: 'show', id: next }), 3000)
    return () => window.clearTimeout(timer)
  }, [next, ready, slides.active, slides.target, reducedMotion])

  useEffect(() => {
    if (!slides.previous) return
    const timer = window.setTimeout(
      () => dispatch({ type: 'settle', id: slides.active }),
      reducedMotion ? 0 : 450,
    )
    return () => window.clearTimeout(timer)
  }, [slides.active, slides.previous, reducedMotion])

  function move(direction) {
    if (!rotating) return
    const from = available.findIndex(({ id }) => id === (slides.target ?? slides.active))
    const position = (Math.max(from, 0) + direction + available.length) % available.length
    dispatch({ type: 'show', id: available[position].id })
  }

  return (
    <section
      className="banner-frame"
      aria-label="স্টোরের ব্যানার"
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
        id === slides.target || (ready && !reducedMotion && id === next),
      ).map((banner) => {
        const visible = banner.id === slides.active && ready
        const leaving = banner.id === slides.previous
        const destination = banner.ctaUrl || '/shop'
        const props = {
          className: 'banner-slide' +
            (visible ? ' is-visible' : '') + (leaving ? ' is-leaving' : '') +
            (visible && slides.previous ? ' is-entering' : ''),
          inert: !visible,
          onTransitionEnd: (event) => {
            if (visible && event.target === event.currentTarget && event.propertyName === 'opacity') {
              dispatch({ type: 'settle', id: banner.id })
            }
          },
          onClick: (event) => {
            if (swiped.current && event.detail) event.preventDefault()
            swiped.current = false
          },
        }
        const image = (
          <img
            src={banner.image}
            alt={banner.heading || 'Hijab House BD'}
            loading="eager"
            fetchPriority={ready && !visible ? 'low' : 'high'}
            decoding="async"
            onLoad={async ({ currentTarget: image }) => {
              await image.decode().catch(() => {})
              dispatch({ type: 'load', id: banner.id })
            }}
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
        </>
      )}
    </section>
  )
}
