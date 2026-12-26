'use client';
import { useState } from 'react';
import { DESIGN } from '../lib/menus';
import { ORDER_STATUSES, orderStatusLabel } from '../lib/support';
import ProfileIcon from './ProfileIcon';
import styles from '../app/profile/profile.module.css';

const FIRST = 3;
const money = (value) => `$${Number(value || 0).toFixed(0)}`;
const day = (value) => new Date(value).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });

function orderLines(order) {
  if (order.items?.length) {
    return order.items.map((item) => ({ ...item, total: Number(item.price || 0) * Number(item.quantity || 1) }));
  }
  return [{
    slug: order.product_slug,
    name: order.name || `Design lab · ${order.style || 'custom'}`,
    size: order.size,
    quantity: order.quantity,
    total: order.total,
  }];
}

function Order({ order }) {
  const step = ORDER_STATUSES.findIndex(([key]) => key === order.status);
  const to = order.delivery;
  return (
    <article className={styles.order} aria-label={`Order ${order.code}`}>
      <header>
        <div>
          <h3>{order.code}</h3>
          <p>Placed {day(order.created_at)}</p>
        </div>
        <span className={styles.status} data-status={order.status}>{orderStatusLabel(order.status)}</span>
      </header>
      {step >= 0 && step < ORDER_STATUSES.length - 1 ? (
        <div className={styles.steps}>
          <div aria-hidden="true">{ORDER_STATUSES.map(([key], i) => <i key={key} className={i <= step ? styles.complete : undefined} />)}</div>
          <p>Step {step + 1} of {ORDER_STATUSES.length} · Next: {ORDER_STATUSES[step + 1][1]}</p>
        </div>
      ) : null}
      <ul className={styles.items}>
        {orderLines(order).map((item, index) => (
          <li key={index}>
            {item.image ? <img src={item.image} alt="" loading="lazy" /> : <span className={styles.thumb}><ProfileIcon name="orders" /></span>}
            <div>
              <strong>{item.name}</strong>
              <p>Size {item.size || 'not set'} · Qty {item.quantity}</p>
              {item.slug ? <a href={`/products/${encodeURIComponent(item.slug)}`}>Order again</a> : null}
            </div>
            <b>{money(item.total)}</b>
          </li>
        ))}
      </ul>
      <footer>
        <p>{order.payment}</p>
        <p>Total <strong>{money(order.total)}</strong></p>
      </footer>
      <div className={styles.orderLinks}>
        {to ? (
          <details>
            <summary>Delivery address <ProfileIcon name="down" size={16} /></summary>
            <address>{to.name}<br />{to.address}<br />{to.city}, {to.country}<br />{to.phone}</address>
          </details>
        ) : null}
        <a href="/contact-us">Get help with this order</a>
      </div>
    </article>
  );
}

export default function ProfileOrders({ orders }) {
  const [all, setAll] = useState(false);
  if (!orders.length) {
    return (
      <div className={styles.empty}>
        <span className={styles.emblem}><ProfileIcon name="orders" size={28} /></span>
        <h3>No orders yet</h3>
        <p>Track your jackets here, including guest orders placed with this email.</p>
        <div className={styles.actions}>
          <a className="btn acc" href={DESIGN}>Design your jacket <ProfileIcon name="arrow" size={17} /></a>
          <a className="btn" href="/varsity-jackets">Browse jackets</a>
        </div>
      </div>
    );
  }
  return (
    <div className={styles.orders}>
      {(all ? orders : orders.slice(0, FIRST)).map((order) => <Order key={order.code} order={order} />)}
      {orders.length > FIRST && !all ? (
        <button type="button" className="btn" onClick={() => setAll(true)}>Show all {orders.length} orders</button>
      ) : null}
    </div>
  );
}
