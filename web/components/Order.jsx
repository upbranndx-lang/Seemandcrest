'use client';
import { useEffect, useRef, useState } from 'react';
import { go, store, useStore } from '../lib/store';
import { BRAND } from '../lib/jacket';
import { active, jacketSVG, merge, orderBody, spec } from '../lib/designer-model';
import JacketCallouts from './JacketCallouts';
import { use3D } from '../lib/jacket3d/store';
import { postOrder } from '../lib/api';
import { prefillCustomer, watchSession } from '../lib/account';

const WA = process.env.NEXT_PUBLIC_WHATSAPP || 'PLACEHOLDER_NUMBER';
const RX = { email: /^[^@\s]+@[^@\s]+\.[^@\s]+$/, phone: /^\+?[\d\s()-]{7,20}$/ };
// key, label, autofill, longest and shortest value the server accepts
const CONTACT = [
  ['name', 'Full name', 'name', 80, 2],
  ['phone', 'Phone / WhatsApp', 'tel', 20, 7],
  ['email', 'Email', 'email', 120, 5],
];
const DELIVERY = [
  ['country', 'Country', 'country-name', 60, 2],
  ['city', 'City', 'address-level2', 60, 2],
  ['address', 'Full address', 'street-address', 200, 5],
];
const FIELDS = [...CONTACT, ...DELIVERY];
const PAYMENTS = ['Cash on delivery', 'Bank transfer', 'Card'];

export default function Order() {
  const { designs } = useStore(); // the designer's cart: [{ s: design, price }]
  const [f, setF] = useState({
    name: '',
    phone: '',
    email: '',
    country: '',
    city: '',
    address: '',
    notes: '',
    pay: 'Cash on delivery',
    ack: false,
  });
  const [touched, setTouched] = useState({});
  const [wanted, setQty] = useState(1);
  const n = designs.length;
  const flat = use3D((o) => o.failed); // no 3D in this browser: the drawing stands in
  const [picked, setPicked] = useState(0);
  const shown = designs[Math.min(picked, n - 1)];
  const maxQty = Math.max(1, Math.floor(10 / (n || 1))); // the server takes up to 10 jackets per order
  const qty = Math.min(wanted, maxQty);
  const [eta, setEta] = useState('');
  const [res, setRes] = useState(null);
  const [err, setErr] = useState('');
  const [failed, setFailed] = useState(false); // the server refused or was not reached
  const [busy, setBusy] = useState(false);
  const [mounted, setMounted] = useState(false);
  const done = useRef(null);
  useEffect(() => {
    setMounted(true);
    setEta(new Date(Date.now() + 14 * 864e5).toDateString());
    return watchSession((session) => session && setF((current) => prefillCustomer(current, session.user)));
  }, []);

  useEffect(() => {
    if (res) done.current.showModal();
  }, [res]);

  const msg = (k) => {
    const v = f[k].trim();
    if (!v) return 'Required';
    if (RX[k]) return RX[k].test(v) ? '' : 'Enter a valid ' + k;
    return v.length < FIELDS.find(([key]) => key === k)[4] ? 'Too short' : '';
  };
  const on = (k) => (e) => {
    setErr('');
    setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  };
  const total = designs.reduce((a, it) => a + it.price, 0) * qty;
  const waLink = (id) =>
    `https://wa.me/${WA}?text=` +
    encodeURIComponent(
      `${BRAND} order ${id || '(not saved yet)'}\n${designs.map((it, i) => `#${i + 1} ${spec(it.s)}`).join('\n\n')}\nQty ${qty} of each · Total $${total}\n${f.name}, ${f.phone}, ${f.email}\n${f.address}, ${f.city}, ${f.country}\nPayment: ${f.pay}\nNotes: ${f.notes}`,
    );

  const submit = async (e) => {
    e.preventDefault();
    setTouched(Object.fromEntries(FIELDS.map(([k]) => [k, 1])));
    const bad = FIELDS.find(([k]) => msg(k));
    if (bad) {
      setErr('');
      e.currentTarget.elements[bad[0]].focus();
      return;
    }
    if (!n) return setErr('Your cart is empty. Add a jacket in the designer first.');
    if (n > 10) return setErr('Up to 10 jackets per order. Remove some from the cart first.');
    if (!f.ack) return setErr('Please confirm that your order is made to order.');
    setBusy(true);
    setErr('');
    setFailed(false);
    const sent = designs;
    try {
      const r = await postOrder({
          customer: {
            name: f.name.trim(),
            phone: f.phone.trim(),
            email: f.email.trim(),
            country: f.country.trim(),
            city: f.city.trim(),
            address: f.address.trim(),
          },
          ...orderBody(Array(qty).fill(sent.map((it) => merge(it.s))).flat()),
          payment: f.pay,
          notes: f.notes,
          ack: f.ack,
        });
      // the message is written now: the cart is emptied next
      setRes({ ...r, wa: waLink(r.id), art: sent.some((it) => Object.values(it.s.d).some((pl) => pl.mode === 'upload' && active(pl))) });
      store.api?.removeDesigns(sent);
    } catch (x) {
      setErr(x.message);
      setFailed(true);
    }
    setBusy(false);
  };

  const field = ([k, label, auto, max]) => {
    const bad = touched[k] ? msg(k) : '';
    return (
      <div className={`acct-field ${k}`} key={k}>
        <label className="acct-label" htmlFor={`o-${k}`}>{label}</label>
        <input
          id={`o-${k}`}
          name={k}
          type={{ email: 'email', phone: 'tel' }[k] || 'text'}
          autoComplete={auto}
          maxLength={max}
          value={f[k]}
          onChange={on(k)}
          onBlur={() => setTouched({ ...touched, [k]: 1 })}
          aria-invalid={!!bad}
          aria-describedby={bad ? `o-${k}-e` : undefined}
        />
        {bad && <small className="lab-bad" id={`o-${k}-e`}>{bad}</small>}
      </div>
    );
  };

  return (
    <section id="order" className="wrap lab-order lab-glass" aria-labelledby="order-heading">
      <div className="lab-order-head">
        <h2 id="order-heading">Order your design</h2>
        <p>Every jacket in your cart goes into one order. No account needed, and production usually takes 10–12 days.</p>
      </div>

      {mounted && shown && (
        <div className="lab-jackets">
          {n > 1 && (
            <div className="lab-pick" role="group" aria-label="Choose a jacket to look at">
              {designs.map((it, i) => (
                <button type="button" key={i} aria-pressed={it === shown} onClick={() => setPicked(i)}>
                  {it.img ? <img src={it.img} alt="" /> : <span className="lab-pick-pic" dangerouslySetInnerHTML={{ __html: flat ? jacketSVG(it.s) : '' }} />}
                  <span><strong>{it.s.name}</strong>${it.price}</span>
                </button>
              ))}
            </div>
          )}
          <JacketCallouts item={shown} />
        </div>
      )}

      <div className="lab-order-cols">
        <aside className="lab-sum" aria-label="Your jackets">
          <h3>{n > 1 ? `Your ${n} jackets` : 'Your jacket'}</h3>
          {!mounted ? (
            <p>Loading your design…</p>
          ) : n ? (
            <>
              <ul>
                {designs.map((it, i) => (
                  <li key={i}>
                    <div>
                      <strong>{it.s.name}</strong>
                      <p>{it.s.body} · {it.s.size === 'Custom' ? 'custom fit' : `size ${it.s.size}`}</p>
                    </div>
                    <b>${it.price}</b>
                  </li>
                ))}
              </ul>
              <div className="pp-qty">
                Quantity{n > 1 ? ' of each' : ''}
                <button type="button" aria-label="One less" disabled={qty <= 1} onClick={() => setQty(qty - 1)}>−</button>
                <span aria-live="polite">{qty}</span>
                <button type="button" aria-label="One more" disabled={qty >= maxQty} onClick={() => setQty(qty + 1)}>+</button>
              </div>
              <dl>
                <div><dt>Estimated delivery</dt><dd>{eta}</dd></div>
                <div className="lab-total"><dt>Total</dt><dd>${total}</dd></div>
              </dl>
              {n > 10 && <p className="lab-bad">Up to 10 jackets per order. Remove some from the cart first.</p>}
              <button type="button" className="btn" onClick={() => store.api?.openCart()}>Edit cart</button>
            </>
          ) : (
            <>
              <img loading="lazy" src="/images/varsity-sketch.jpg" width="1000" height="1000" alt="" />
              <p>Your cart is empty. Pick a size in the designer’s Size tab, then add your jacket to the cart.</p>
              <button type="button" className="btn" onClick={() => go('vd')}>Go to the designer</button>
            </>
          )}
        </aside>

        <form className="acct-form" onSubmit={submit} noValidate>
          <fieldset>
            <legend>Contact</legend>
            {CONTACT.map(field)}
          </fieldset>
          <fieldset>
            <legend>Delivery</legend>
            {DELIVERY.map(field)}
          </fieldset>
          <fieldset>
            <legend>Payment</legend>
            <div className="pp-pay">
              {PAYMENTS.map((p) => (
                <label key={p}>
                  <input type="radio" name="pay" checked={f.pay === p} onChange={() => setF({ ...f, pay: p })} />
                  {p}
                </label>
              ))}
            </div>
          </fieldset>
          <div className="acct-field">
            <label className="acct-label" htmlFor="o-notes">Notes (optional)</label>
            <textarea id="o-notes" rows={3} maxLength={1000} value={f.notes} onChange={on('notes')} aria-describedby="o-notes-h" />
            <small id="o-notes-h">Name spellings, an embroidery sheet, or a date you need it by.</small>
          </div>
          <label className="pp-ack">
            <input type="checkbox" checked={f.ack} onChange={on('ack')} />
            I understand this is made to order
          </label>
          {err && (
            <p className="acct-alert bad" role="alert">
              {err}{' '}
              {failed && <a href={waLink()} target="_blank" rel="noopener noreferrer">Send it on WhatsApp instead</a>}
            </p>
          )}
          <button type="submit" className="btn acc" disabled={busy}>
            {busy ? 'Placing…' : n ? `Place order · $${total}` : 'Place order'}
          </button>
        </form>
      </div>

      <dialog ref={done} className="lab-done" aria-labelledby="done-heading" onClose={() => setRes(null)}>
        <h2 id="done-heading">Order received</h2>
        <p>Your order number is <strong>{res?.id}</strong>. Total ${res?.total}.</p>
        {res?.art && <p>Your artwork came through with the order. If you have the original file, send it on WhatsApp too: it gives the sharpest stitching.</p>}
        <a className="btn acc" href={res?.wa} target="_blank" rel="noopener noreferrer">Send on WhatsApp</a>
        <button type="button" className="btn" onClick={() => done.current.close()}>Close</button>
      </dialog>
    </section>
  );
}
