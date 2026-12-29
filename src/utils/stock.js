export function selectionStock(product, color, size) {
  if (!product.variantStock) return product.stock
  return (
    product.variants.find(
      (variant) => variant.color === color && variant.size === size,
    )?.stock ?? 0
  )
}
export function remainingStock(items, line) {
  const others = items.filter(
    (item) => item.id === line.id && item.lineId !== line.lineId,
  )
  return (
    line.stock -
    (line.variantStock
      ? 0
      : others.reduce((sum, item) => sum + item.quantity, 0))
  )
}
