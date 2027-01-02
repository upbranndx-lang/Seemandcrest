// The original price, crossed out, for a product on discount.
export default function WasPrice({ product }) {
  return product.compare_at_price > product.price
    ? <s className="was-price"><span className="sr-only">Original price </span>${product.compare_at_price}</s>
    : null;
}

// Rounded down, so the card never promises more than the real discount.
export function OffBadge({ product }) {
  const off = Math.floor(((product.compare_at_price - product.price) * 100) / product.compare_at_price);
  return product.compare_at_price && off > 0 ? <span className="off-badge">{off}% OFF</span> : null;
}
