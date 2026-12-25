'use client';
import { useEffect, useMemo, useState } from 'react';
import { SIZES } from '../lib/categories';
import { SIZE_CHART } from '../lib/support';
import { recommendSize, toCm, toKg } from '../lib/size-from-body';
import { postOrder } from '../lib/api';
import { prefillCustomer, watchSession } from '../lib/account';
import { addCatalogItem } from '../lib/cart';

const MAIL = 'hello@atelier7.com';
const WA = process.env.NEXT_PUBLIC_WHATSAPP || '';
const PAYMENTS = ['Cash on delivery', 'Bank transfer', 'Card'];
const RX = { email: /^[^@\s]+@[^@\s]+\.[^@\s]+$/, phone: /^\+?[\d\s()-]{7,20}$/ };
const SIZE_FIT = Object.fromEntries(SIZE_CHART.map((row) => [row[0], row]));

function Stars({ value }) {
  return (
    <span className="cg-stars" aria-hidden="true">
      <span style={{ width: `${(value / 5) * 100}%` }} />
    </span>
  );
}

export default function ProductView({ product }) {
  const [view, setView] = useState(0);
  const [size, setSize] = useState('');
  const [height, setHeight] = useState('');
  const [weight, setWeight] = useState('');
  const [heightUnit, setHeightUnit] = useState('cm');
  const [weightUnit, setWeightUnit] = useState('kg');
  const [note, setNote] = useState('');
  const [qty, setQty] = useState(1);
  const [pay, setPay] = useState(PAYMENTS[0]);
  const [ack, setAck] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [placed, setPlaced] = useState(null);
  const [cartNote, setCartNote] = useState('');
  const [fitOpen, setFitOpen] = useState(false);
  const [customer, setCustomer] = useState({
    name: '', phone: '', email: '', country: '', city: '', address: '',
  });
  useEffect(() => watchSession((session) => session && setCustomer((now) => prefillCustomer(now, session.user))), []);

  const heightCm = toCm(height, heightUnit);
  const weightKg = toKg(weight, weightUnit);
  const rec = useMemo(() => {
    if (!height || !weight) return null;
    return recommendSize(heightCm, weightKg);
  }, [height, weight, heightCm, weightKg]);

  const current = product.views[view] || product.views[0];
  const orderMessage = [
    `Order request: ${product.name}`,
    `Size: ${size || 'not selected'}`,
    `Price: $${product.price}`,
    rec && rec.size ? `Height/weight estimate: ${rec.size}` : '',
    note ? `Notes: ${note}` : '',
  ].filter(Boolean).join('\n');

  function changeHeightUnit(next) {
    if (height) {
      const cm = toCm(height, heightUnit);
      setHeight(String(Math.round((next === 'in' ? cm / 2.54 : cm) * 10) / 10));
    }
    setHeightUnit(next);
  }

  function changeWeightUnit(next) {
    if (weight) {
      const kg = toKg(weight, weightUnit);
      setWeight(String(Math.round((next === 'lb' ? kg / 0.453592 : kg) * 10) / 10));
    }
    setWeightUnit(next);
  }

  const fieldError = (key) => {
    const value = customer[key].trim();
    if (!value) return 'Required';
    if (key === 'email' && !RX.email.test(value)) return 'Enter a valid email';
    if (key === 'phone' && !RX.phone.test(value)) return 'Enter a valid phone';
    if (key === 'address' && value.length < 5) return 'Enter the full address';
    if ((key === 'name' || key === 'country' || key === 'city') && value.length < 2) return 'Required';
    return '';
  };
  const formReady = size && ack && Object.keys(customer).every((key) => !fieldError(key));

  async function addToCart() {
    if (!size) {
      document.getElementById('pp-size-error')?.focus();
      return;
    }
    await addCatalogItem({
      slug: product.slug,
      name: product.name,
      size,
      quantity: qty,
      price: product.price,
      colorName: product.colorName,
      image: product.views.find((item) => item.src)?.src || '',
    });
    setCartNote('Added to cart. You can check out as a guest.');
  }

  function focusCheckout() {
    if (!size) {
      document.getElementById('pp-size-error')?.focus();
      return;
    }
    document.getElementById('pp-checkout')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    document.getElementById('pp-name')?.focus();
  }

  async function placeOrder(e) {
    e?.preventDefault();
    if (!size) {
      document.getElementById('pp-size-error')?.focus();
      return;
    }
    if (!formReady) {
      focusCheckout();
      setErr('Fill in your details, choose a payment method, and confirm this is made to order.');
      return;
    }
    setBusy(true);
    setErr('');
    try {
      const result = await postOrder({
        customer: {
          name: customer.name.trim(),
          phone: customer.phone.trim(),
          email: customer.email.trim(),
          country: customer.country.trim(),
          city: customer.city.trim(),
          address: customer.address.trim(),
        },
        product: { slug: product.slug, size },
        quantity: qty,
        payment: pay,
        notes: note.trim(),
        ack: true,
      });
      setPlaced(result);
    } catch (x) {
      setErr(x.message || 'Could not place the order');
    }
    setBusy(false);
  }

  return (
    <div className="pp">
      <div className="wrap pp-grid">
        <div className="pp-gallery">
          <div className="pp-stage">
            {current.src ? (
              <img src={current.src} alt={current.alt || `${product.name} in ${product.colorName}`} />
            ) : (
              <div dangerouslySetInnerHTML={{ __html: current.svg }} />
            )}
            {product.views.length > 1 ? (
              <p className="pp-count">{view + 1} / {product.views.length}</p>
            ) : null}
          </div>
          {product.views.length > 1 ? (
            <div className="pp-thumbs" role="group" aria-label="Product views">
              {product.views.map((item, i) => (
                <button
                  key={item.id}
                  type="button"
                  className={i === view ? 'on' : undefined}
                  aria-pressed={i === view}
                  aria-label={item.label}
                  onClick={() => setView(i)}
                >
                  {item.src ? (
                    <img src={item.src} alt="" />
                  ) : (
                    <span dangerouslySetInnerHTML={{ __html: item.svg }} />
                  )}
                </button>
              ))}
            </div>
          ) : null}
        </div>

        <div className="pp-info">
          <div className="pp-title-row">
            <h1>{product.name}</h1>
            <p className="pp-price">${product.price}</p>
          </div>
          <p className="pp-kicker">{product.material} · Made to order{product.sku ? ` · SKU ${product.sku}` : ''}</p>
          <p className="pp-rating">
            <Stars value={product.rating} />
            <span>{product.rating.toFixed(1)} ({product.reviews} reviews)</span>
          </p>
          <p className="pp-lead">
            {product.description || `${product.name} is cut to order in ${product.material}, colour ${product.colorName}. Choose a size from XS to 6XL. Production usually takes 10–12 days after you approve the proof.`}
          </p>
          <div className="pp-color">
            <span>Color: <strong>{product.colorName}</strong></span>
            <span className="pp-swatch" style={{ background: product.color || '#14110f' }} aria-hidden="true" />
          </div>
          <div className="pp-sizeblock">
            <div className="pp-size-head">
              <span>{size ? `Size: ${size}` : 'Size'}</span>
              <a href="/size-guide">Size guide</a>
            </div>
            <div className="pp-sizes" role="group" aria-label="Choose a size">
              {SIZES.map((s) => {
                const fit = SIZE_FIT[s];
                return (
                  <button
                    key={s}
                    type="button"
                    className={s === size ? 'on' : undefined}
                    aria-pressed={s === size}
                    aria-label={fit ? `Size ${s}, chest up to ${fit[1]} inches` : `Size ${s}`}
                    onClick={() => setSize(s)}
                  >
                    <b>{s}</b>
                    {fit ? <small>Chest {fit[1]}"</small> : null}
                  </button>
                );
              })}
            </div>
            {!size ? <p id="pp-size-error" className="pp-hint" tabIndex={-1}>Choose a size. Each box shows the chest it fits.</p> : (
              <p className="pp-hint">Size {size} fits a chest up to {SIZE_FIT[size]?.[1]} inches. Between sizes, choose the larger one.</p>
            )}
            <button
              type="button"
              className="pp-find"
              aria-expanded={fitOpen}
              onClick={() => setFitOpen((open) => !open)}
            >
              <span>
                <strong>Find your size</strong>
                <small>Height and weight estimate, or open the size guide</small>
              </span>
              <span aria-hidden="true">{fitOpen ? '–' : '+'}</span>
            </button>
            <div className="pp-cart-actions">
              <button type="button" className="btn acc" onClick={addToCart} disabled={!size}>Add to cart</button>
              <a className="btn" href="/cart">View cart</a>
            </div>
            {cartNote ? <p className="pp-order-ok" role="status">{cartNote} <a href="/cart">Open cart</a></p> : null}
            <p className="pp-hint">No account needed to add to cart or place an order.</p>
          </div>

          {product.features?.length ? (
            <div className="pp-features">
              <h2>Key features</h2>
              <ul className="pp-bullets">
                {product.features.map((item) => <li key={item}>{item}</li>)}
              </ul>
            </div>
          ) : (
            <ul className="pp-bullets">
              {product.bullets.map((item) => <li key={item}>{item}</li>)}
            </ul>
          )}

          <form className={'pp-fit' + (fitOpen ? ' is-open' : '')} id="pp-fit" onSubmit={(e) => e.preventDefault()}>
            <h2>Find your size</h2>
            <p>Enter height and weight for an estimated jacket size. A chest measurement on the size guide is more accurate.</p>
            <div className="pp-fit-fields">
              <label>
                Height
                <span>
                  <input
                    type="number"
                    inputMode="decimal"
                    min="1"
                    step="0.1"
                    value={height}
                    onChange={(e) => setHeight(e.target.value)}
                    placeholder={heightUnit === 'cm' ? '175' : '69'}
                  />
                  <select value={heightUnit} onChange={(e) => changeHeightUnit(e.target.value)} aria-label="Height unit">
                    <option value="cm">cm</option>
                    <option value="in">in</option>
                  </select>
                </span>
              </label>
              <label>
                Weight
                <span>
                  <input
                    type="number"
                    inputMode="decimal"
                    min="1"
                    step="0.1"
                    value={weight}
                    onChange={(e) => setWeight(e.target.value)}
                    placeholder={weightUnit === 'kg' ? '72' : '160'}
                  />
                  <select value={weightUnit} onChange={(e) => changeWeightUnit(e.target.value)} aria-label="Weight unit">
                    <option value="kg">kg</option>
                    <option value="lb">lb</option>
                  </select>
                </span>
              </label>
            </div>
            <div className="pp-fit-result" aria-live="polite">
              {rec?.error ? <p>{rec.error}</p> : null}
              {rec?.size ? (
                <>
                  <p>Estimated size <strong>{rec.size}</strong></p>
                  <p>
                    {rec.tooBig
                      ? 'This estimate is above our largest standard size. Choose made-to-measure in the design lab.'
                      : `About a ${rec.chest}" chest. This size fits a chest up to ${rec.chartChest}". Between sizes, choose the larger one.`}
                  </p>
                  <button type="button" className="btn" onClick={() => setSize(rec.size)}>Use size {rec.size}</button>
                </>
              ) : null}
            </div>
          </form>

          <form id="pp-checkout" className="pp-checkout" onSubmit={placeOrder}>
            <h2>Place this order</h2>
            <p>We save the order, then send a design proof before production. Typical production is 10–12 days.</p>
            <div className="pp-checkout-grid">
              {[
                ['name', 'Full name', 'pp-name'],
                ['phone', 'Phone / WhatsApp', 'pp-phone'],
                ['email', 'Email', 'pp-email'],
                ['country', 'Country', 'pp-country'],
                ['city', 'City', 'pp-city'],
                ['address', 'Full address', 'pp-address'],
              ].map(([key, label, id]) => (
                <label key={key} className={key === 'address' ? 'wide' : undefined}>
                  {label}
                  <input
                    id={id}
                    type={key === 'email' ? 'email' : 'text'}
                    autoComplete={key === 'address' ? 'street-address' : key}
                    value={customer[key]}
                    onChange={(e) => setCustomer((c) => ({ ...c, [key]: e.target.value }))}
                  />
                </label>
              ))}
            </div>
            <div className="pp-qty">
              Quantity
              <button type="button" onClick={() => setQty((n) => Math.max(1, n - 1))} aria-label="Decrease quantity">−</button>
              <b>{qty}</b>
              <button type="button" onClick={() => setQty((n) => Math.min(10, n + 1))} aria-label="Increase quantity">+</button>
            </div>
            <label className="pp-note">
              Notes <small>(optional)</small>
              <input
                type="text"
                maxLength={160}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Name, number, or patch idea"
              />
            </label>
            <div className="pp-pay" role="radiogroup" aria-label="Payment method">
              {PAYMENTS.map((method) => (
                <label key={method}>
                  <input type="radio" name="pay" checked={pay === method} onChange={() => setPay(method)} />
                  {method}
                </label>
              ))}
            </div>
            <label className="pp-ack">
              <input type="checkbox" checked={ack} onChange={(e) => setAck(e.target.checked)} />
              I understand this jacket is made to order
            </label>
            {err ? <p className="pp-order-error" role="alert">{err}</p> : null}
            {placed ? (
              <p className="pp-order-ok" role="status">
                Order saved. Your order number is <strong>{placed.id}</strong>. Total ${placed.total}. Track it with this number and your email.
              </p>
            ) : null}
            <button type="submit" className="btn acc pp-order" disabled={!size || busy}>
              {busy ? 'Placing…' : 'Place order'}
            </button>
          </form>
          {WA ? (
            <a
              className={'btn pp-order' + (!size ? ' is-disabled' : '')}
              href={size ? `https://wa.me/${WA}?text=${encodeURIComponent(orderMessage)}` : undefined}
              aria-disabled={!size}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => { if (!size) e.preventDefault(); }}
            >
              Order on WhatsApp
            </a>
          ) : (
            <a
              className={'btn pp-order' + (!size ? ' is-disabled' : '')}
              href={size ? `mailto:${MAIL}?subject=${encodeURIComponent('Order request — ' + product.name)}&body=${encodeURIComponent(orderMessage)}` : undefined}
              aria-disabled={!size}
              onClick={(e) => { if (!size) e.preventDefault(); }}
            >
              Email this order
            </a>
          )}

          <ul className="pp-trust">
            <li>Ships worldwide</li>
            <li>Free size alteration</li>
            <li>Card, bank transfer, or COD</li>
          </ul>

          <div className="pp-custom">
            <h2>Make it yours</h2>
            <p>Add a team logo, name, or patches. No minimum order. Production usually takes 10–12 days after you approve the proof.</p>
            {product.designHref ? (
              <a className="btn acc" href={product.designHref}>Start customizing</a>
            ) : (
              <a className="btn acc" href="/contact-us">Ask about customization</a>
            )}
            <a className="pp-bulk" href="/bulk-orders">Ordering in bulk? Request a quote</a>
          </div>

          <section className="pp-faq" aria-labelledby="pp-faq-heading">
            <h2 id="pp-faq-heading">Questions about this jacket</h2>
            <details>
              <summary>How do I choose a size?</summary>
              <p>Each size shows the chest it fits. Open the <a href="/size-guide">size guide</a> for chest, shoulder, sleeve, and length, or use Find your size for a height and weight estimate.</p>
            </details>
            <details>
              <summary>How long does production take?</summary>
              <p>This jacket is made to order. Production usually takes 10–12 days after you approve the proof, then shipping takes 3–10 business days.</p>
            </details>
            <details>
              <summary>Can I customize this jacket?</summary>
              <p>Yes. Add a name, patches, or a team logo. There is no minimum order.</p>
            </details>
          </section>
        </div>
      </div>

      <div className="pp-bar">
        <div>
          <strong>${product.price}</strong>
          <span>{size ? `Size ${size}` : 'Choose a size'}</span>
        </div>
        <button type="button" className="btn acc" onClick={addToCart} disabled={!size}>Add to cart</button>
      </div>
    </div>
  );
}
