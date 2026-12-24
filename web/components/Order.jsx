'use client';
import { useEffect, useState } from 'react';
import { store, useStore } from '../lib/store';
import { BRAND } from '../lib/jacket';
import { active, jacketSVG, merge, orderItem, spec } from '../lib/designer-model';
import { postOrder } from '../lib/api';
import { prefillCustomer, watchSession } from '../lib/account';

const WA = process.env.NEXT_PUBLIC_WHATSAPP || 'PLACEHOLDER_NUMBER';
const RX = { email: /^[^@\s]+@[^@\s]+\.[^@\s]+$/, phone: /^\+?[\d\s()-]{7,}$/ };
const FIELDS = [
  ['name', 'Full name*'],
  ['phone', 'Phone / WhatsApp*'],
  ['email', 'Email*'],
  ['country', 'Country*'],
  ['city', 'City*'],
  ['address', 'Full address*'],
];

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
  const maxQty = Math.max(1, Math.floor(10 / (n || 1))); // the server takes up to 10 jackets per order
  const qty = Math.min(wanted, maxQty);
  const [eta, setEta] = useState('');
  const [res, setRes] = useState(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
    setEta(new Date(Date.now() + 14 * 864e5).toDateString());
    return watchSession((session) => session && setF((current) => prefillCustomer(current, session.user)));
  }, []);

  const msg = (k) => {
    const v = f[k].trim();
    return !v ? 'Required' : RX[k] && !RX[k].test(v) ? 'Enter a valid ' + k : '';
  };
  const ok = FIELDS.every(([k]) => !msg(k)) && f.ack && n > 0 && n <= 10;
  const on = (k) => (e) =>
    setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  const total = designs.reduce((a, it) => a + it.price, 0) * qty;
  const waLink = (id) =>
    `https://wa.me/${WA}?text=` +
    encodeURIComponent(
      `${BRAND} order ${id || '(not saved yet)'}\n${designs.map((it, i) => `#${i + 1} ${spec(it.s)}`).join('\n\n')}\nQty ${qty} of each · Total $${total}\n${f.name}, ${f.phone}, ${f.email}\n${f.address}, ${f.city}, ${f.country}\nPayment: ${f.pay}\nNotes: ${f.notes}`,
    );

  const submit = async (e) => {
    e.preventDefault();
    setTouched(Object.fromEntries(FIELDS.map(([k]) => [k, 1])));
    if (!ok) return;
    setBusy(true);
    setErr('');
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
          designs: Array(qty).fill(sent.map((it) => orderItem(merge(it.s)))).flat(),
          payment: f.pay,
          notes: f.notes,
          ack: f.ack,
        });
      // the message is written now: the cart is emptied next
      setRes({ ...r, wa: waLink(r.id), art: sent.some((it) => Object.values(it.s.d).some((pl) => pl.mode === 'upload' && active(pl))) });
      store.api?.removeDesigns(sent);
    } catch (x) {
      setErr(x.message);
    }
    setBusy(false);
  };

  return (
    <section id="order" className="lab-order section rv">
      <div className="wrap">
        <div className="section-head">
          <h2>Order your design</h2>
          <p>
            Review the live total, confirm fit, and place the order. Made to order — typical production
            10–12 days.
          </p>
        </div>
        <div id="ord">
          <div id="sum" className="glass" suppressHydrationWarning>
            <h3 style={{ marginBottom: 10 }}>Your {n > 1 ? `${n} designs` : 'design'}</h3>
            {!mounted ? (
              <p style={{ color: 'rgba(255,255,255,.55)' }}>Loading your design…</p>
            ) : n ? (
              <>
                {designs.map((it, i) => (
                  <div key={i} style={{ marginBottom: 18 }}>
                    <div className="pv" dangerouslySetInnerHTML={{ __html: jacketSVG(it.s) }} />
                    <ul>
                      {spec(it.s)
                        .split('\n')
                        .map((x, j) => (
                          <li key={j}>{x}</li>
                        ))}
                      <li>${it.price}</li>
                    </ul>
                  </div>
                ))}
                <p style={{ marginTop: 10 }}>
                  Total <b className="acc-text">${total}</b> · Est. delivery {eta}
                </p>
              </>
            ) : (
              <p style={{ color: 'rgba(255,255,255,.72)' }}>
                Your cart is empty. Pick a size in the designer&apos;s Size tab and add your jacket.
              </p>
            )}
            {n > 10 && <p className="e">Up to 10 jackets per order. Remove some from the cart first.</p>}
          </div>
          <form className="glass" onSubmit={submit} noValidate>
            {FIELDS.map(([k, l]) => (
              <div className="f" key={k}>
                <input
                  name={k}
                  placeholder=" "
                  value={f[k]}
                  onChange={on(k)}
                  onBlur={() => setTouched({ ...touched, [k]: 1 })}
                />
                <label>{l}</label>
                <div className="e">{touched[k] ? msg(k) : ''}</div>
              </div>
            ))}
            <div className="chips" style={{ alignItems: 'center' }}>
              Quantity{n > 1 ? ' of each' : ''}{' '}
              <button type="button" className="c" onClick={() => setQty(Math.max(1, qty - 1))}>
                −
              </button>
              <b>{qty}</b>
              <button type="button" className="c" onClick={() => setQty(Math.min(maxQty, qty + 1))}>
                +
              </button>
            </div>
            <div className="f">
              <textarea placeholder=" " rows={2} value={f.notes} onChange={on('notes')} />
              <label>Notes (spelling, embroidery sheet, rush)</label>
            </div>
            <div className="chips">
              {['Cash on delivery', 'Bank transfer', 'Card'].map((p) => (
                <label key={p}>
                  <input
                    type="radio"
                    name="pay"
                    checked={f.pay === p}
                    onChange={() => setF({ ...f, pay: p })}
                  />{' '}
                  {p}
                </label>
              ))}
            </div>
            <label>
              <input type="checkbox" checked={f.ack} onChange={on('ack')} /> I understand this is made
              to order
            </label>
            {err && (
              <div className="e">
                {err} —{' '}
                <a href={waLink()} target="_blank" rel="noopener noreferrer">
                  send on WhatsApp instead
                </a>
              </div>
            )}
            <button type="submit" className="btn acc" disabled={!ok || busy}>
              {busy ? 'Placing…' : 'Place order'}
            </button>
          </form>
        </div>
      </div>
      <div className={'modal' + (res ? ' open' : '')}>
        <div className="glass">
          <h2>Order received</h2>
          <p style={{ marginBottom: 18 }}>Your order ID is {res?.id} · ${res?.total}</p>
          {res?.art && <p style={{ marginBottom: 18 }}>Please send us your artwork file on WhatsApp with this order ID.</p>}
          <a
            className="btn acc"
            href={res?.wa}
            target="_blank"
            rel="noopener noreferrer"
            style={{ textDecoration: 'none', display: 'inline-block' }}
          >
            Send on WhatsApp
          </a>{' '}
          <button type="button" className="btn" onClick={() => setRes(null)}>
            Close
          </button>
        </div>
      </div>
    </section>
  );
}
