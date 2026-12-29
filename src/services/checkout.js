import { storefrontApp } from './firebase'

export const checkoutEnabled =
  import.meta.env.VITE_CHECKOUT_ENABLED === 'true' && window.isSecureContext
const pendingKey = 'hhbd-checkout-request'
let pending

async function requestId(payload) {
  const bytes = new TextEncoder().encode(JSON.stringify(payload))
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  const fingerprint = Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, '0'),
  ).join('')
  if (pending?.fingerprint === fingerprint) return pending.id
  try {
    const saved = JSON.parse(sessionStorage.getItem(pendingKey) || 'null')
    if (saved?.fingerprint === fingerprint && /^[0-9a-f-]{36}$/.test(saved.id))
      return saved.id
  } catch {
    // In-memory retries still work if session storage is unavailable.
  }
  pending = { fingerprint, id: crypto.randomUUID() }
  try {
    sessionStorage.setItem(pendingKey, JSON.stringify(pending))
  } catch {
    // The request ID stays available until this page is closed or reloaded.
  }
  return pending.id
}

export function normalizePhone(value) {
  return value
    .replace(/[০-৯]/g, (digit) => String('০১২৩৪৫৬৭৮৯'.indexOf(digit)))
    .replace(/[\s()-]/g, '')
    .replace(/^\+?88(?=01)/, '')
}

export async function submitOrder(payload, expected) {
  const id = await requestId(payload)
  const { getFunctions, httpsCallable } = await import('firebase/functions')
  const call = httpsCallable(
    getFunctions(storefrontApp(), 'asia-south1'),
    'placeOrder',
  )
  const { data } = await call({ ...payload, id, expected })
  if (data?.orderId !== id || !Number.isSafeInteger(data.total))
    throw new Error('Checkout returned an invalid confirmation.')
  pending = undefined
  try {
    sessionStorage.removeItem(pendingKey)
  } catch {
    // The order is already confirmed.
  }
  return data
}
