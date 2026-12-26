import { memo } from 'react';
import { findProduct } from '../lib/products';

function CartThumbnail({ item }) {
  if (item.image) return <img src={item.image} alt="" />;
  // Use the same locally rendered jacket as the gallery, never markup from cart storage.
  const drawing = findProduct(item.slug)?.views[0]?.svg;
  return drawing
    ? <span className="cart-fallback" aria-hidden="true" dangerouslySetInnerHTML={{ __html: drawing }} />
    : <span className="cart-fallback" aria-hidden="true">{item.name[0]}</span>;
}

export default memo(CartThumbnail);
