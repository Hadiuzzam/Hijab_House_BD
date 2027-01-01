import { selectionStock } from './stock'

export function productLine(
  product,
  color = product.colors[0] || '',
  size = product.sizes[0] || '',
) {
  return {
    id: product.id,
    lineId: JSON.stringify([product.id, color, size]),
    name: product.name,
    thumbnail: product.thumbnail,
    color,
    size,
    price: product.salePrice ?? product.price,
    variantStock: !!product.variantStock,
    stock: selectionStock(product, color, size),
  }
}
