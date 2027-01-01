'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { watchSession } from '../lib/account';
import { removeCatalogItem, updateCatalogItem } from '../lib/cart';
import { useCatalog } from '../lib/useCatalog';
import CartThumbnail from './CartThumbnail';

// Jackets from the varsity studio wait in its own cart: they are made to order and sent with the form on that page.
function StudioJackets({ empty }) {
  const [list, setList] = useState([]);
  useEffect(() => {
    try { setList(JSON.parse(localStorage.getItem('sc-varsity-designer-v1')).cart.filter((it) => it?.s?.name && Number.isFinite(it.price))); } catch { /* nothing designed yet */ }
  }, []);
  if (!list.length) return empty || null;
  return (
    <section aria-labelledby="studio-cart">
      <h2 id="studio-cart">Your custom jackets</h2>
      <ul className="cart-list">
        {list.map((it, i) => (
          <li key={i} style={it.img ? undefined : { gridTemplateColumns: '1fr' }}>
            {/^data:image\//.test(it.img || '') && <img src={it.img} alt="" style={{ objectFit: 'contain' }} />}
            <div>
              <h3>{it.s.name}</h3>
              <p>{it.s.body} · {it.s.size === 'Custom' ? 'custom fit' : `size ${it.s.size}`} · ${it.price}</p>
            </div>
          </li>
        ))}
      </ul>
      <p className="cart-total">Custom jackets · ${list.reduce((a, it) => a + it.price, 0)} USD</p>
      <a className="btn acc" href="/design-your-own/varsity-jackets#order">Order custom jackets</a>
    </section>
  );
}

export default function CartView() {
  const items = useCatalog();
  const [session, setSession] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => watchSession(setSession), []);

  async function edit(item, quantity) {
    setSaving(true);
    setError('');
    try {
      if (quantity) await updateCatalogItem(item.slug, item.size, quantity);
      else await removeCatalogItem(item.slug, item.size);
    } catch {
      setError('Could not sync your cart. Check your connection before continuing.');
    } finally {
      setSaving(false);
    }
  }

  if (!items) return <p role="status">Loading cart…</p>;
  if (!items.length) return <StudioJackets empty={<p>Your cart is empty. <a href="/varsity-jackets">Browse jackets</a>.</p>} />;
  const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  return (
    <div className="cart-page">
      {!session && <p className="auth-lead"><a href="/login?next=/cart">Sign in</a> to save your cart or continue as a guest.</p>}
      <ul className="cart-list">
        {items.map((item) => (
          <li key={`${item.slug}-${item.size}`}>
            <a href={`/products/${item.slug}`} aria-label={item.name}>
              <CartThumbnail item={item} />
            </a>
            <div>
              <h2><a href={`/products/${item.slug}`}>{item.name}</a></h2>
              <p>Size {item.size} · ${item.price}</p>
              <label>
                Qty
                <select value={item.quantity} disabled={saving} onChange={(e) => edit(item, Number(e.target.value))}>
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => <option key={n}>{n}</option>)}
                </select>
              </label>
            </div>
            <button type="button" className="btn" disabled={saving} onClick={() => edit(item, 0)}>Remove</button>
          </li>
        ))}
      </ul>
      {error && <p role="alert">{error}</p>}
      <p className="cart-total">Subtotal · ${total} USD</p>
      {saving ? <p role="status">Updating cart…</p> : <Link className="btn acc" href="/checkout">Checkout</Link>}
      <StudioJackets />
    </div>
  );
}
