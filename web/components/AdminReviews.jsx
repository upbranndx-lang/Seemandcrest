'use client';
import { useEffect, useState } from 'react';
import { IconButton, ListFoot, PAGE_SIZE, when } from './admin-ui';
import { getAccessToken } from '../lib/account';
import { API_URL } from '../lib/config';
import ReviewPhoto from './ReviewPhoto';

const statusOf = (row) => row.active ? 'Approved'
  : row.moderated_at || !row.email || !row.product_slug ? 'Hidden' : 'Pending';

function PrivatePhoto({ row }) {
  const [src, setSrc] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    let url;
    async function load() {
      const token = await getAccessToken();
      const response = await fetch(`${API_URL}/api/admin/reviews/${row.id}/photo`, {
        headers: { Authorization: `Bearer ${token}` }, signal: controller.signal,
      });
      if (!response.ok) throw new Error();
      const blob = await response.blob();
      if (controller.signal.aborted) return;
      url = URL.createObjectURL(blob);
      setSrc(url);
    }
    load().catch(() => { if (!controller.signal.aborted) setSrc(null); });
    return () => {
      controller.abort();
      if (url) URL.revokeObjectURL(url);
    };
  }, [row.id]);
  if (!src) return <small>{src === null ? 'Photo unavailable' : 'Loading photo…'}</small>;
  return <ReviewPhoto name={row.name} src={src} />;
}

export default function AdminReviews({ api, run, busy, reloads, changed }) {
  const [rows, setRows] = useState(null);
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState('All');

  useEffect(() => {
    run(async () => setRows((await api('/api/admin/reviews')).reviews));
  }, [reloads]);

  const moderate = (row, active) => run(async () => {
    const { review } = await api(`/api/admin/reviews/${row.id}`, 'PATCH', { active });
    setRows((old) => old.map((item) => (item.id === review.id ? review : item)));
    changed();
  }, active ? 'Review approved and published.' : 'Review hidden from the store.');

  const remove = (row) => window.confirm(`Delete the review by ${row.name}? This cannot be undone.`) && run(async () => {
    await api(`/api/admin/reviews/${row.id}`, 'DELETE');
    setRows((old) => old.filter((item) => item.id !== row.id));
    changed();
  }, 'Review deleted.');

  const pending = rows?.filter((row) => statusOf(row) === 'Pending').length || 0;
  const listed = rows?.filter((row) => filter === 'All' || statusOf(row) === filter)
    .sort((a, b) => Number(statusOf(b) === 'Pending') - Number(statusOf(a) === 'Pending'));
  const shown = Math.min(page, Math.ceil((listed?.length || 1) / PAGE_SIZE));
  return (
    <section className="admin-card-box">
      <div className="admin-card-head">
        <div>
          <h2>Customer reviews {pending > 0 && <span className="admin-badge new">{pending} pending</span>}</h2>
          <p className="admin-muted">Check the review and photo before publishing. Email stays private.</p>
        </div>
        <div className="admin-tools">
          <select aria-label="Review status" value={filter} onChange={(e) => { setFilter(e.target.value); setPage(1); }}>
            {['All', 'Pending', 'Approved', 'Hidden'].map((status) => <option key={status}>{status}</option>)}
          </select>
        </div>
      </div>
      {listed?.slice((shown - 1) * PAGE_SIZE, shown * PAGE_SIZE).map((row) => {
        const status = statusOf(row);
        return (
          <article key={row.id} className="admin-review">
            <div>
              <strong>{row.name}</strong>
              <small>{row.email}</small>
              <small>{[row.country, when(row.created_at)].filter(Boolean).join(' · ')}</small>
            </div>
            <div>
              <strong>{row.product_name || row.product_slug || 'Older store review'}</strong>
              <span className="admin-stars" role="img" aria-label={`${row.rating} out of 5 stars`}>{'★'.repeat(row.rating)}</span>
              <p>{row.quote}</p>
              {row.image_path && <PrivatePhoto row={row} />}
            </div>
            <div>
              <span className={`admin-badge ${row.active ? 'visible' : status === 'Pending' ? 'new' : ''}`}>{status}</span>
              <div className="admin-row-actions">
                {row.product_slug && !row.active && (
                  <button type="button" className="admin-btn primary" disabled={busy} onClick={() => moderate(row, true)}>Approve</button>
                )}
                {status !== 'Hidden' && (
                  <button type="button" className="admin-btn" disabled={busy} onClick={() => moderate(row, false)}>Hide</button>
                )}
                <IconButton icon="remove" danger label={`Delete review by ${row.name}`} disabled={busy} onClick={() => remove(row)} />
              </div>
            </div>
          </article>
        );
      })}
      <ListFoot rows={listed} total={listed?.length} page={shown} setPage={setPage} busy={busy}
        empty={filter === 'All' ? 'No customer reviews yet.' : `No ${filter.toLowerCase()} reviews.`} />
    </section>
  );
}
