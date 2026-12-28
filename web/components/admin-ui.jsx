'use client';
import { useEffect, useRef, useState } from 'react';
import { orderStatusLabel } from '../lib/support';

export const money = (value) => `$${Number(value || 0).toLocaleString('en-US', { maximumFractionDigits: 2 })}`;
export const when = (value) => new Date(value).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

export const PAGE_SIZE = 10;

const ICONS = {
  dashboard: 'M3 3h8v8H3zM13 3h8v8h-8zM3 13h8v8H3zM13 13h8v8h-8z',
  orders: 'M6 7h12l1 14H5zM9 7a3 3 0 0 1 6 0',
  products: 'M8 3l4 3 4-3 5 4-3 4v10H6V11L3 7z',
  categories: 'M4 6h16M4 12h16M4 18h10',
  blogs: 'M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 0-3 3V4zM8 8h8M8 12h8M8 16h5',
  reviews: 'M12 3l2.7 5.8 6.3.8-4.6 4.4 1.2 6.3L12 17.2 6.4 20.3l1.2-6.3L3 9.6l6.3-.8z',
  enquiries: 'M4 5h16v11H9l-5 4z',
  newsletter: 'M3 6h18v12H3zM3 7l9 7 9-7',
  sales: 'M12 3v18M16.5 7.5C15.5 6 14 5.5 12 5.5c-2.5 0-4.5 1.2-4.5 3.2 0 4.3 9.3 2.2 9.3 6.5 0 2-2 3.3-4.8 3.3-2.2 0-4-.8-5-2.5',
  store: 'M14 4h6v6M20 4l-9 9M18 14v6H4V6h6',
  logout: 'M10 4H4v16h6M15 8l4 4-4 4M19 12H9',
  refresh: 'M20 11a8 8 0 1 0-2.3 6.3M20 5v6h-6',
  bell: 'M6 17V11a6 6 0 0 1 12 0v6l2 2H4zM10 21h4',
  view: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
  hide: 'M4 4l16 16M9.5 5.3A10 10 0 0 1 12 5c6 0 10 7 10 7a18 18 0 0 1-3 3.6M6 7.5A17 17 0 0 0 2 12s4 7 10 7a10 10 0 0 0 4-.9',
  edit: 'M4 20l1-4L16 5l3 3L8 19zM14 7l3 3',
  remove: 'M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 11v6M14 11v6',
};
export function Icon({ name, fill = 'none' }) {
  return (
    <svg className="admin-svg" viewBox="0 0 24 24" fill={fill} stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={ICONS[name]} />
    </svg>
  );
}

export function IconButton({ icon, label, danger, on, ...props }) {
  return (
    <button type="button" className={`admin-icon${danger ? ' danger' : ''}`} aria-label={label} title={label} {...props}>
      <Icon name={icon} fill={on ? 'currentColor' : 'none'} />
    </button>
  );
}

// A searchable list, one page at a time from the server.
export function usePaged({ api, run, reloads }, path, key, filters) {
  const [rows, setRows] = useState(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const latest = useRef(0);
  const query = JSON.stringify(filters);

  const load = (wanted) => run(async () => {
    const mine = ++latest.current;
    const ask = (n) => api(`${path}?${new URLSearchParams(Object.entries({ ...filters, limit: PAGE_SIZE, offset: (n - 1) * PAGE_SIZE }).filter(([, value]) => value !== ''))}`);
    let at = wanted;
    let data = await ask(at);
    if (!data[key].length && at > 1) data = await ask(at -= 1); // the last row of the last page was removed
    if (mine !== latest.current) return; // a newer search has started
    setRows(data[key]);
    setTotal(data.total);
    setPage(at);
  });

  const lastQuery = useRef(query);
  useEffect(() => {
    const searching = lastQuery.current !== query;
    lastQuery.current = query;
    const timer = setTimeout(() => load(searching ? 1 : page), searching ? 300 : 0);
    return () => clearTimeout(timer);
  }, [query, reloads]);

  return { rows, total, page, setPage: load, reload: () => load(page) };
}

export function ListFoot({ rows, total, page, setPage, busy, empty }) {
  if (!rows) return <p className="admin-empty">{busy ? 'Loading…' : 'Could not load this list. Press Refresh to try again.'}</p>;
  if (!rows.length) return <p className="admin-empty">{empty}</p>;
  const pages = Math.ceil(total / PAGE_SIZE);
  const near = [...new Set([1, page - 1, page, page + 1, pages])].filter((n) => n >= 1 && n <= pages);
  return (
    <nav className="admin-pages" aria-label="Pages">
      <button type="button" className="admin-btn" disabled={busy || page <= 1} onClick={() => setPage(page - 1)}>← Previous</button>
      <div>
        {near.map((n, i) => (
          <span key={n}>
            {i && n - near[i - 1] > 1 ? '… ' : null}
            <button type="button" className={n === page ? 'on' : undefined} aria-current={n === page ? 'page' : undefined} aria-label={`Page ${n}`} disabled={busy} onClick={() => setPage(n)}>{n}</button>
          </span>
        ))}
      </div>
      <button type="button" className="admin-btn" disabled={busy || page >= pages} onClick={() => setPage(page + 1)}>Next →</button>
    </nav>
  );
}

export function OrdersTable({ orders, onOpen }) {
  return (
    <div className="admin-table-wrap">
      <table className="admin-table">
        <thead>
          <tr><th>Order</th><th>Customer</th><th>Jacket</th><th>Total</th><th>Status</th><th>Action</th></tr>
        </thead>
        <tbody>
          {orders.map((order) => (
            <tr key={order.id}>
              <td><strong>{order.order_code}</strong><small>{when(order.created_at)}</small></td>
              <td><strong>{order.customer?.name}</strong><small>{order.customer?.city}, {order.customer?.country}</small></td>
              <td>
                <strong>{order.name || `Custom ${order.style || 'jacket'}`}</strong>
                <small>{order.kind === 'design' ? 'Custom design' : 'Store product'} · Size {order.size || '—'} · Qty {order.quantity}</small>
              </td>
              <td><strong>{money(order.total)}</strong><small>{order.payment}</small></td>
              <td><span className={`admin-badge ${order.status}`}>{orderStatusLabel(order.status)}</span></td>
              <td><IconButton icon="view" label={`Open ${order.order_code}`} onClick={() => onOpen(order.order_code)} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
