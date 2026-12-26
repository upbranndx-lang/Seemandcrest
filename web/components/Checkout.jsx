'use client';
import { useEffect, useRef, useState } from 'react';
import { getCountries, getCountryCallingCode, parsePhoneNumberFromString } from 'libphonenumber-js';
import { prefillCustomer, watchSession } from '../lib/account';
import { postOrder } from '../lib/api';
import { clearCatalogCart } from '../lib/cart';
import { useCatalog } from '../lib/useCatalog';
import CartThumbnail from './CartThumbnail';

const regions = new Intl.DisplayNames(['en'], { type: 'region' });
const countries = getCountries().map((id) => ({
  id, name: regions.of(id), dial: `+${getCountryCallingCode(id)}`,
})).sort((a, b) => a.name.localeCompare(b.name, 'en'));
const payments = ['Cash on delivery', 'Bank transfer', 'Card'];
const empty = { name: '', phone: '', email: '', address: '', city: '', country: '' };

function regionFor(country) {
  const value = country.trim().toLowerCase();
  return countries.find(({ name, id }) => name.toLowerCase() === value || id.toLowerCase() === value)?.id;
}

function PhoneField({ value, onChange, country, error }) {
  return (
    <div className="co-wide">
      <label htmlFor="co-phone">Phone / WhatsApp</label>
      <div className="co-phone">
        <div className="co-code">
          <span aria-hidden="true">{country} +{getCountryCallingCode(country)} ▾</span>
          <select value={country} aria-label="Phone country code" onChange={(e) => onChange(value, e.target.value)}>
            {countries.map(({ id, name, dial }) => <option value={id} key={id}>{name} ({dial})</option>)}
          </select>
        </div>
        <input id="co-phone" type="tel" name="phone" autoComplete="tel-national" inputMode="tel"
          placeholder="Phone number" required maxLength={26} value={value}
          onChange={(e) => onChange(e.target.value)} aria-invalid={!!error} aria-describedby={error ? 'co-phone-error' : undefined} />
      </div>
      {error && <p id="co-phone-error" className="co-error" role="alert">{error}</p>}
    </div>
  );
}

function Summary({ items, total, direct }) {
  return (
    <aside className="co-card co-summary" aria-label="Order summary">
      <div className="co-row">
        <h2>Order summary</h2>
        <a href={direct ? `/products/${direct.slug}` : '/cart'}>Edit</a>
      </div>
      {items.map((item) => (
        <div className="co-item" key={`${item.slug}-${item.size}`}>
          <CartThumbnail item={item} />
          <div>
            <strong>{item.name}</strong>
            <p>{item.colorName && `${item.colorName} · `}Size {item.size} · Qty {item.quantity}</p>
          </div>
          <strong>${item.price * item.quantity}</strong>
        </div>
      ))}
      <div className="co-row co-total"><strong>Total</strong><span>USD <strong>${total}</strong></span></div>
      <p>We’ll send a design proof for your approval. Production usually takes 10–12 days after approval, then shipping takes 3–10 business days.</p>
    </aside>
  );
}

export default function Checkout({ directItem }) {
  const cart = useCatalog();
  const items = directItem ? [directItem] : cart;
  const [customer, setCustomer] = useState(empty);
  const [phoneCountry, setPhoneCountry] = useState('');
  const [phoneError, setPhoneError] = useState('');
  const [signedIn, setSignedIn] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [placed, setPlaced] = useState(null);
  const receipt = useRef(null);

  useEffect(() => watchSession((session) => {
    setSignedIn(Boolean(session));
    if (session) setCustomer((current) => prefillCustomer(current, session.user));
  }), []);
  useEffect(() => { if (placed) receipt.current?.focus(); }, [placed]);

  if (placed) return (
    <div className="co-card co-message">
      <h1 ref={receipt} tabIndex={-1}>Order received</h1>
      <p>Order <strong>{placed.id}</strong> · ${placed.total} USD</p>
      <p>Use your order number and email to track your jacket.</p>
      <a className="btn acc" href="/track-order">Track order</a>
      {signedIn && <a href="/profile">View my orders</a>}
    </div>
  );
  if (!items) return <p role="status">Loading checkout…</p>;
  if (!items.length) return (
    <div className="co-card co-message">
      <h1>Your cart is empty</h1>
      <a className="btn acc" href="/varsity-jackets">Browse jackets</a>
    </div>
  );

  const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const international = customer.phone.trim().startsWith('+')
    ? parsePhoneNumberFromString(customer.phone, { extract: false }) : null;
  const fullNumber = international?.country && !international.ext && international.isValid();
  const country = (fullNumber && international.country) || phoneCountry || regionFor(customer.country) || 'US';
  const number = fullNumber ? international.nationalNumber : customer.phone;

  function setPhone(value, nextCountry) {
    setPhoneError('');
    setPhoneCountry(nextCountry || country);
    setCustomer((current) => ({ ...current, phone: value }));
  }

  function field(key, label, autoComplete, maxLength, wide = false) {
    return (
      <label className={wide ? 'co-wide' : undefined}>
        {label}
        <input name={key} type={key === 'email' ? 'email' : 'text'} autoComplete={autoComplete}
          value={customer[key]} required minLength={key === 'address' ? 5 : 2} maxLength={maxLength}
          onChange={(e) => setCustomer({ ...customer, [key]: e.target.value })} />
      </label>
    );
  }

  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    const form = e.currentTarget;
    const phone = international || parsePhoneNumberFromString(number, { defaultCountry: country, extract: false });
    if (!phone?.isValid() || phone.ext || phone.countryCallingCode !== getCountryCallingCode(country)) {
      setPhoneError('Check your country code and enter a valid phone number.');
      form.elements.phone.focus();
      return;
    }
    const details = Object.fromEntries(Object.entries(customer).map(([key, value]) => [key, value.trim()]));
    if (Object.entries(details).some(([key, value]) => value.length < (key === 'address' ? 5 : 2))) {
      setError('Check your contact details and enter a complete delivery address.');
      return;
    }
    const data = new FormData(form);
    setBusy(true);
    setError('');
    try {
      const result = await postOrder({
        customer: { ...details, phone: phone.number },
        ...(directItem ? {
          product: { slug: directItem.slug, size: directItem.size }, quantity: directItem.quantity,
        } : { items: items.map(({ slug, size, quantity }) => ({ slug, size, quantity })) }),
        payment: data.get('payment'), notes: data.get('notes').trim(), ack: data.has('ack'),
      });
      setPlaced(result);
      // A sync failure after saving the order must not invite a second submission.
      if (!directItem) clearCatalogCart().catch(() => console.warn('Could not sync the cleared cart.'));
    } catch (err) {
      setError(err.message || 'Could not place the order. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="co-body">
      <a className="co-back" href={directItem ? `/products/${directItem.slug}` : '/cart'}>← Back to {directItem ? 'product' : 'cart'}</a>
      <h1>Checkout</h1>
      <div className="co-layout">
        <Summary items={items} total={total} direct={directItem} />
        <form className="co-card" onSubmit={submit}>
          <fieldset disabled={busy}>
            <legend>Contact details</legend>
            <div className="co-fields">
              {field('name', 'Full name', 'name', 80)}
              {field('email', 'Email', 'email', 120)}
              <PhoneField country={country} value={number} error={phoneError} onChange={setPhone} />
            </div>
          </fieldset>
          <fieldset disabled={busy}>
            <legend>Delivery address</legend>
            <div className="co-fields">
              {field('country', 'Country', 'country-name', 60)}
              {field('city', 'City', 'address-level2', 60)}
              {field('address', 'Full address', 'street-address', 200, true)}
              <label className="co-wide">Order notes (optional)
                <textarea name="notes" maxLength={1000} rows={2} placeholder="Customization or delivery instructions" />
              </label>
            </div>
          </fieldset>
          <fieldset disabled={busy}>
            <legend>Payment method</legend>
            <div className="co-pay">
              {payments.map((method, i) => (
                <label key={method}><input type="radio" name="payment" value={method} defaultChecked={i === 0} />{method}</label>
              ))}
            </div>
            <label className="co-ack"><input name="ack" type="checkbox" required />I understand each jacket is made to order.</label>
            {error && <p className="co-error" role="alert">{error}</p>}
            <button className="btn acc" type="submit">{busy ? 'Placing order…' : `Place order · $${total}`}</button>
          </fieldset>
        </form>
      </div>
    </div>
  );
}
