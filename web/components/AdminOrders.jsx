'use client';
import { useEffect, useState } from 'react';
import { ORDER_STATUSES, orderStatusLabel } from '../lib/support';
import { PLACES, jacketSVG, spec, withArtwork } from '../lib/designer-model';
import { ListFoot, money, OrdersTable, usePaged, when } from './admin-ui';

const STATUSES = [...ORDER_STATUSES.map(([value]) => value), 'cancelled'];

function DesignedJacket({ item, artwork }) {
  const s = withArtwork(item, artwork); // also cleans customer input before it is drawn as HTML
  return (
    <section className="admin-card-box pad">
      <h2>{s.name} · {money(item.price)}</h2>
      <div className="admin-jacket">
        {['front', 'back'].map((view) => (
          <figure key={view}>
            <div dangerouslySetInnerHTML={{ __html: jacketSVG(s, view) }} />
            <figcaption>{view === 'front' ? 'Front' : 'Back'}</figcaption>
          </figure>
        ))}
        <p className="admin-spec">{spec(s)}</p>
        {Object.keys(PLACES).filter((k) => s.d[k].mode === 'upload' && s.d[k].upload.img).map((k) => (
          <figure key={k}>
            <a href={s.d[k].upload.img} download={`${k}.png`}><img src={s.d[k].upload.img} alt={`Customer artwork, ${PLACES[k].n}`} width="120" /></a>
            <figcaption>{PLACES[k].n} artwork · click to download</figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}

function StoreItems({ order }) {
  const items = order.design?.items || [{ ...order.design, quantity: order.quantity }];
  return (
    <section className="admin-card-box pad">
      <h2>Items</h2>
      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead><tr><th>Product</th><th>Size</th><th>Quantity</th><th>Price</th></tr></thead>
          <tbody>
            {items.map((item, i) => (
              <tr key={i}>
                <td>
                  <div className="admin-product-cell">
                    {item.image ? <img className="admin-thumb" src={item.image} alt="" /> : null}
                    <div><strong>{item.name || item.slug}</strong><small>{item.colorName} · {item.slug}</small></div>
                  </div>
                </td>
                <td>{item.size}</td>
                <td>{item.quantity}</td>
                <td>{money(item.price)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

// Orders from the first design lab: a flat list of choices, shown as text.
function LabDesign({ design }) {
  const text = (value) => (value && typeof value === 'object'
    ? Object.entries(value).map(([key, v]) => (Array.isArray(value) ? text(v) : `${key} ${text(v)}`)).join(', ')
    : String(value));
  return (
    <section className="admin-card-box pad">
      <h2>Custom design</h2>
      <dl className="admin-facts">
        {Object.entries(design || {}).filter(([, value]) => value !== '' && value !== null && value !== 0 && text(value)).map(([key, value]) => (
          <div key={key}><dt>{key}</dt><dd>{text(value)}</dd></div>
        ))}
      </dl>
    </section>
  );
}

function OrderDetail({ api, run, busy, reloads, code, close, onStatus }) {
  const [order, setOrder] = useState(null);
  useEffect(() => {
    let current = true;
    run(async () => {
      const data = await api(`/api/orders/${encodeURIComponent(code)}`);
      if (current) setOrder(data.order);
    });
    return () => { current = false; };
  }, [code, reloads]);

  function setStatus(status) {
    if (status === 'cancelled' && !window.confirm(`Cancel order ${code}? The customer will see it as cancelled.`)) return;
    run(async () => {
      await api(`/api/orders/${encodeURIComponent(code)}`, 'PATCH', { status });
      setOrder((old) => ({ ...old, status }));
      onStatus();
    }, `${code} is now: ${orderStatusLabel(status)}`);
  }

  const back = <button type="button" className="admin-btn" onClick={close}>← Back</button>;
  if (!order) return <div className="admin-card-box pad"><div>{back}</div><p className="admin-muted">{busy ? 'Loading…' : 'This order could not be opened.'}</p></div>;

  const c = order.customer || {};
  const phone = String(c.phone || '');
  return (
    <>
      <section className="admin-card-box pad">
        <div className="admin-toolbar">
          {back}
          <label>
            Status
            <select value={order.status} disabled={busy} onChange={(e) => setStatus(e.target.value)}>
              {STATUSES.map((status) => <option key={status} value={status}>{orderStatusLabel(status)}</option>)}
            </select>
          </label>
        </div>
        <h2>{order.order_code}</h2>
        <dl className="admin-facts">
          <div><dt>Placed</dt><dd>{when(order.created_at)}</dd></div>
          <div><dt>Total</dt><dd>{money(order.total)} for {order.quantity} {order.quantity === 1 ? 'jacket' : 'jackets'}</dd></div>
          <div><dt>Payment</dt><dd>{order.payment}</dd></div>
          <div><dt>Customer</dt><dd>{c.name}</dd></div>
          <div><dt>Email</dt><dd><a href={`mailto:${encodeURIComponent(c.email || '')}?subject=${encodeURIComponent(`Your order ${order.order_code}`)}`}>{c.email}</a></dd></div>
          <div>
            <dt>Phone</dt>
            <dd>
              <a href={`tel:${phone.replace(/[^\d+]/g, '')}`}>{phone}</a>
              {phone.startsWith('+') ? <> · <a href={`https://wa.me/${phone.replace(/\D/g, '')}`} target="_blank" rel="noreferrer">WhatsApp</a></> : null}
            </dd>
          </div>
          <div><dt>Address</dt><dd>{[c.address, c.city, c.country].filter(Boolean).join(', ')}</dd></div>
          {order.notes ? <div><dt>Notes</dt><dd>{order.notes}</dd></div> : null}
        </dl>
      </section>
      {order.kind === 'catalog' ? <StoreItems order={order} />
        : order.design?.kind === 'varsity' ? order.design.items.map((item, i) => <DesignedJacket key={i} item={item} artwork={order.design.artwork} />)
          : <LabDesign design={order.design} />}
    </>
  );
}

export default function AdminOrders({ code, setCode, ...page }) {
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const list = usePaged(page, '/api/orders', 'orders', { q: q.trim(), status });

  const onStatus = () => {
    list.reload();
    page.changed();
  };

  if (code) return <OrderDetail key={code} {...page} code={code} close={() => setCode('')} onStatus={onStatus} />;
  return (
    <section className="admin-card-box">
      <div className="admin-card-head">
        <h2>All orders</h2>
        <div className="admin-tools">
          <input type="search" aria-label="Search orders" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Order number, name, email, phone, city" />
          <select aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">All statuses</option>
            {STATUSES.map((value) => <option key={value} value={value}>{orderStatusLabel(value)}</option>)}
          </select>
        </div>
      </div>
      {list.rows?.length ? <OrdersTable orders={list.rows} onOpen={setCode} /> : null}
      <ListFoot {...list} busy={page.busy} empty={q || status ? 'No orders match.' : 'No orders yet.'} />
    </section>
  );
}
