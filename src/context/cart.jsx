import { createContext, useContext, useState, useEffect } from 'react'
import { remainingStock, selectionStock } from '../utils/stock'

const CartContext = createContext(null)
const key = 'hhbd-cart-v1'
const readCart = () => {
  try {
    const stored = JSON.parse(localStorage.getItem(key) || '[]')
    return Array.isArray(stored)
      ? stored.filter(
          (item) =>
            item &&
            typeof item.id === 'string' &&
            !item.id.startsWith('sample-') &&
            typeof item.lineId === 'string' &&
            Number.isInteger(item.quantity) &&
            item.quantity > 0 &&
            Number.isSafeInteger(item.price) &&
            item.price > 0 &&
            Number.isSafeInteger(item.stock) &&
            item.stock >= item.quantity,
        )
      : []
  } catch {
    return []
  }
}

export function CartProvider({ children }) {
  const [items, setItems] = useState(readCart)
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(items))
    } catch {
      /* Cart stays available in memory. */
    }
  }, [items])
  const add = (
    product,
    quantity = 1,
    color = product.colors[0] || '',
    size = product.sizes[0] || '',
  ) => {
    const lineId = JSON.stringify([product.id, color, size])
    const line = {
      id: product.id,
      lineId,
      name: product.name,
      thumbnail: product.thumbnail,
      color,
      size,
      price: product.salePrice ?? product.price,
      variantStock: !!product.variantStock,
      stock: selectionStock(product, color, size),
    }
    const sameLine = (item) =>
      item.id === line.id &&
      (item.color || '') === color &&
      (item.size || '') === size
    const available = (cart, existing) =>
      remainingStock(cart, { ...line, lineId: existing?.lineId ?? lineId }) -
      (existing?.quantity || 0)
    if (available(items, items.find(sameLine)) <= 0) return false
    setItems((current) => {
      const existing = current.find(sameLine)
      const addition = Math.min(quantity, available(current, existing))
      if (addition <= 0) return current
      const next = { ...line, quantity: (existing?.quantity || 0) + addition }
      return existing
        ? current.map((item) => (item.lineId === existing.lineId ? next : item))
        : [...current, next]
    })
    return true
  }
  const update = (lineId, quantity) =>
    setItems((current) =>
      current.map((item) =>
        item.lineId === lineId
          ? {
              ...item,
              quantity: Math.max(
                1,
                Math.min(remainingStock(current, item), quantity),
              ),
            }
          : item,
      ),
    )
  const remove = (lineId) =>
    setItems((current) => current.filter((item) => item.lineId !== lineId))
  const clear = () => setItems([])
  const count = items.reduce((sum, item) => sum + item.quantity, 0)
  const subtotal = items.reduce(
    (sum, item) => sum + item.quantity * item.price,
    0,
  )
  return (
    <CartContext.Provider
      value={{ items, count, subtotal, add, update, remove, clear }}
    >
      {children}
    </CartContext.Provider>
  )
}

export const useCart = () => useContext(CartContext)
