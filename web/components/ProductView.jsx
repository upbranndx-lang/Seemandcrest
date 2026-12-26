'use client';
import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { SIZE_CHART } from '../lib/support';
import { recommendSize, toCm, toKg } from '../lib/size-from-body';
import { addCatalogItem } from '../lib/cart';
import { CONTACT_EMAIL } from '../lib/config';

const WA = process.env.NEXT_PUBLIC_WHATSAPP;

function Icon({ path }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={path} />
    </svg>
  );
}

function ProductImage({ view, alt }) {
  return view.src
    ? <img src={view.src} alt={alt ? view.alt || alt : ''} />
    : <span role={alt ? 'img' : undefined} aria-label={alt} dangerouslySetInnerHTML={{ __html: view.svg }} />;
}

function Gallery({ product }) {
  const [index, setIndex] = useState(0);
  const zoom = useRef(null);
  const current = product.views[index] || product.views[0];
  const multiple = product.views.length > 1;
  const picture = <ProductImage view={current} alt={`${product.name} — ${current.label}`} />;
  return (
    <div className="pd-gallery">
      <button className="pd-stage" type="button" onClick={() => zoom.current.showModal()} aria-label="Enlarge product image">
        {picture}
        <span className="pd-zoom"><Icon path="M3 10V3h7m4 0h7v7m0 4v7h-7m-4 0H3v-7" /></span>
        {multiple && <span className="pd-count">{index + 1} / {product.views.length}</span>}
      </button>
      {multiple && (
        <div className="pd-thumbs" role="group" aria-label="Product views">
          {product.views.map((item, i) => (
            <button key={item.id} type="button" aria-pressed={i === index} aria-label={item.label} onClick={() => setIndex(i)}>
              <ProductImage view={item} />
            </button>
          ))}
        </div>
      )}
      <dialog className="pd-lightbox" ref={zoom} aria-label={product.name} onClick={() => zoom.current.close()}>
        <button type="button" className="pd-zoom" aria-label="Close image"><Icon path="M5 5l14 14M5 19 19 5" /></button>
        {picture}
      </dialog>
    </div>
  );
}

function Measure({ label, units, onChange, placeholders, convert }) {
  const [value, setValue] = useState('');
  const [unit, setUnit] = useState(units[0]);
  function switchUnit(next) {
    const base = convert(value, unit);
    setValue(base ? String(Math.round(base / convert(1, next) * 10) / 10) : '');
    setUnit(next);
  }
  return (
    <div>
      <label htmlFor={`pd-${label}`}>{label}</label>
      <div className="pd-measure">
        <input id={`pd-${label}`} type="number" min="1" step="0.1" inputMode="decimal" placeholder={placeholders[units.indexOf(unit)]}
          value={value} onChange={(e) => { setValue(e.target.value); onChange(convert(e.target.value, unit)); }} />
        <select aria-label={`${label} unit`} value={unit} onChange={(e) => switchUnit(e.target.value)}>
          {units.map((u) => <option key={u}>{u}</option>)}
        </select>
      </div>
    </div>
  );
}

function FitCard({ onSelect }) {
  const [height, setHeight] = useState(0);
  const [weight, setWeight] = useState(0);
  const card = useRef(null);
  const fit = height && weight ? recommendSize(height, weight) : null;
  return (
    <details className="pd-fit" ref={card}>
      <summary><Icon path="M2 16 16 2l6 6L8 22zM6 12l2 2m1-5 3 3m0-6 2 2" />Find your size</summary>
      <div className="pd-fit-body">
        <div className="pd-fields">
          <Measure label="Height" units={['cm', 'in']} onChange={setHeight} placeholders={['175', '69']} convert={toCm} />
          <Measure label="Weight" units={['kg', 'lb']} onChange={setWeight} placeholders={['72', '160']} convert={toKg} />
        </div>
        <div className="pd-estimate" aria-live="polite">
          {!fit ? 'Enter your height and weight for a size estimate.' : fit.error || (
            fit.tooBig || fit.chest > fit.chartChest
              ? <p>Above our standard range. <a href="/contact-us">Ask about custom sizing</a>.</p>
              : <>
                <p>Estimated size <strong>{fit.size}</strong> · {fit.chest}″ chest</p>
                <button type="button" onClick={() => {
                  onSelect(fit.size);
                  card.current.open = false;
                  card.current.querySelector('summary').focus();
                }}>Use size {fit.size}</button>
              </>
          )}
        </div>
      </div>
    </details>
  );
}

export default function ProductView({ product }) {
  const router = useRouter();
  const [size, setSize] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [status, setStatus] = useState('');
  const sizes = useRef(null);
  const { name, slug, price, material, colorName, rating, reviews } = product;
  const message = encodeURIComponent(`Order request: ${name}\nSize: ${size}\nQuantity: ${quantity}\nTotal: $${price * quantity}`);

  function chooseSize(next) {
    setSize(next);
    setStatus('');
  }

  async function purchase(direct) {
    if (!size) {
      setStatus('missing');
      sizes.current.querySelector('button').focus();
      return;
    }
    if (direct) {
      router.push(`/checkout?${new URLSearchParams({ product: slug, size, quantity })}`);
      return;
    }
    setStatus('adding');
    try {
      await addCatalogItem({
        slug, name, price, size, quantity, colorName,
        image: product.views.find((item) => item.src)?.src || '',
      });
      setStatus('added');
    } catch {
      setStatus('error');
    }
  }

  return (
    <div className="wrap pd-layout">
      <Gallery product={product} />
      <div className="pd-info">
        <div className="pd-top">
          <span>Made to order</span>
          <a href="#product-reviews">
            {reviews > 0 && <span className="cg-stars" aria-hidden="true"><span style={{ width: `${rating * 20}%` }} /></span>}
            {reviews ? `${rating.toFixed(1)} (${reviews} ${reviews === 1 ? 'review' : 'reviews'})` : 'No reviews yet'}
          </a>
        </div>
        <h1>{name}</h1>
        <div className="pd-price">${price} <small>USD</small></div>
        <div className="pd-spec">
          <span className="pd-chip" style={{ backgroundColor: product.color }} />
          <strong>{colorName}</strong>{material && <span>{material}</span>}
        </div>
        <div className="pd-size-title">
          <strong>{size ? `Size: ${size}` : 'Select size'}</strong>
          <a href="/size-guide">Size guide</a>
        </div>
        <div className="pd-sizes" role="group" aria-label="Choose a size" ref={sizes}>
          {SIZE_CHART.map(([label, chest]) => (
            <button type="button" key={label} aria-pressed={size === label} onClick={() => chooseSize(label)}
              aria-label={`Size ${label}, chest up to ${chest} inches`}>
              {label}<small>{chest}″</small>
            </button>
          ))}
        </div>
        <p className="pd-hint" aria-live="polite">
          {status === 'missing' ? <strong>Please select a size first.</strong> : 'Chest in inches. Between sizes? Choose the larger size.'}
        </p>
        <FitCard onSelect={chooseSize} />
        <div className="pd-purchase">
          <div className="pd-stepper" role="group" aria-label="Quantity">
            <button type="button" aria-label="Decrease quantity" disabled={quantity === 1 || status === 'adding'}
              onClick={() => { setQuantity(quantity - 1); setStatus(''); }}>−</button>
            <strong aria-live="polite">{quantity}</strong>
            <button type="button" aria-label="Increase quantity" disabled={quantity === 10 || status === 'adding'}
              onClick={() => { setQuantity(quantity + 1); setStatus(''); }}>+</button>
          </div>
          <button type="button" className="btn" onClick={() => purchase(false)} disabled={status === 'adding'}>
            <Icon path="M5 8h14l1 13H4L5 8zm4 2V6a3 3 0 0 1 6 0v4" />
            {status === 'adding' ? 'Adding…' : 'Add to cart'}
          </button>
          <button className="btn acc" type="button" onClick={() => purchase(true)}>Buy now · ${price * quantity}</button>
        </div>
        {status === 'added' && <p className="pd-feedback" role="status">Added to cart. <a href="/cart">View cart</a> · <a href="/checkout">Checkout</a></p>}
        {status === 'error' && <p className="pd-feedback" role="alert">Could not sync. <a href="/cart">Check your cart</a> before trying again.</p>}
        <p className="pd-proof"><Icon path="M12 2 3 6v5c0 5 5 9 9 11 4-2 9-6 9-11V6zM8 12l3 3 5-6" />You approve the design proof before production.</p>
        <div className="pd-more">
          <details open>
            <summary>Product details</summary>
            {product.description && <p>{product.description}</p>}
            <ul>{product.bullets.map((item, i) => <li key={i}>{item}</li>)}</ul>
            {product.sku && <small>SKU: {product.sku}</small>}
          </details>
          <details>
            <summary>Production &amp; shipping</summary>
            <p>Production usually takes 10–12 days after proof approval. Allow another 3–10 business days for shipping. <a href="/shipping">Shipping details</a></p>
          </details>
          <details>
            <summary>Customize this jacket</summary>
            <p>Add lettering, a team logo or patches. No minimum order.</p>
            <p><a href={product.designHref || '/contact-us'}>{product.designHref ? 'Start customizing' : 'Ask about customization'}</a> · <a href="/bulk-orders">Request a bulk quote</a></p>
          </details>
        </div>
        {size && (
          <a className="pd-contact" target="_blank" rel="noopener noreferrer"
            href={WA ? `https://wa.me/${WA}?text=${message}` : `mailto:${CONTACT_EMAIL}?subject=Order%20request&body=${message}`}>
            {WA ? 'Order on WhatsApp' : 'Email this order'}
          </a>
        )}
      </div>
    </div>
  );
}
