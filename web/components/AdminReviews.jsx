'use client';
import { useEffect, useState } from 'react';
import { IconButton, ListFoot, PAGE_SIZE } from './admin-ui';

const EMPTY = { name: '', country: '', rating: '5', quote: '', sort: '0', active: true };
const bySort = (a, b) => a.sort - b.sort || a.id - b.id;

export default function AdminReviews({ api, run, busy, reloads, changed }) {
  const [rows, setRows] = useState(null);
  const [page, setPage] = useState(1);
  const [form, setForm] = useState(null); // null: closed; form.id: editing that review
  const set = (key) => (e) => setForm((old) => ({ ...old, [key]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));

  useEffect(() => {
    run(async () => setRows((await api('/api/admin/reviews')).reviews));
  }, [reloads]);

  const put = (review) => setRows((old) => [...old.filter((row) => row.id !== review.id), review].sort(bySort));

  async function save(e) {
    e.preventDefault();
    const body = { name: form.name, country: form.country, rating: Number(form.rating), quote: form.quote, sort: Number(form.sort), active: form.active };
    const ok = await run(async () => {
      const { review } = await api(form.id ? `/api/admin/reviews/${form.id}` : '/api/admin/reviews', form.id ? 'PATCH' : 'POST', body);
      put(review);
      changed();
    }, form.id ? 'Review saved.' : 'Review added.');
    if (ok) setForm(null);
  }

  const toggle = (row) => run(async () => {
    put((await api(`/api/admin/reviews/${row.id}`, 'PATCH', { active: !row.active })).review);
  }, row.active ? 'Review hidden from the store.' : 'Review is visible in the store.');

  const remove = (row) => window.confirm(`Delete the review by ${row.name}? This cannot be undone.`) && run(async () => {
    await api(`/api/admin/reviews/${row.id}`, 'DELETE');
    setRows((old) => old.filter((item) => item.id !== row.id));
    if (form?.id === row.id) setForm(null);
    changed();
  }, 'Review deleted.');

  const shown = Math.min(page, Math.ceil((rows?.length || 1) / PAGE_SIZE));
  return (
    <>
      {form ? (
        <form className="admin-card-box pad" onSubmit={save}>
          <h2>{form.id ? 'Edit review' : 'Add review'}</h2>
          <div className="ef-row">
            <label>Customer name<input value={form.name} onChange={set('name')} required minLength={2} maxLength={60} /></label>
            <label>Country<input value={form.country} onChange={set('country')} maxLength={60} /></label>
          </div>
          <div className="ef-row">
            <label>
              Rating
              <select value={form.rating} onChange={set('rating')}>
                {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} {n === 1 ? 'star' : 'stars'}</option>)}
              </select>
            </label>
            <label>Position<input type="number" min="0" max="10000" value={form.sort} onChange={set('sort')} required /></label>
          </div>
          <label>Review<textarea rows={4} value={form.quote} onChange={set('quote')} required minLength={5} maxLength={600} /></label>
          <div className="admin-checks"><label><input type="checkbox" checked={form.active} onChange={set('active')} />Visible in the store</label></div>
          <p className="admin-muted">Lower positions come first. The homepage shows the first 3 visible reviews.</p>
          <div className="admin-row-actions">
            <button className="admin-btn primary" type="submit" disabled={busy}>Save review</button>
            <button className="admin-btn" type="button" onClick={() => setForm(null)}>Cancel</button>
          </div>
        </form>
      ) : null}
      <section className="admin-card-box">
        <div className="admin-card-head">
          <h2>All reviews</h2>
          <button type="button" className="admin-btn primary" onClick={() => setForm(EMPTY)} disabled={!rows}>+ Add review</button>
        </div>
        {rows?.length ? (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead><tr><th>Customer</th><th>Rating</th><th>Review</th><th>Position</th><th>Status</th><th>Action</th></tr></thead>
              <tbody>
                {rows.slice((shown - 1) * PAGE_SIZE, shown * PAGE_SIZE).map((row) => (
                  <tr key={row.id}>
                    <td><strong>{row.name}</strong><small>{row.country}</small></td>
                    <td><span className="admin-stars" role="img" aria-label={`${row.rating} out of 5 stars`}>{'★'.repeat(row.rating)}</span></td>
                    <td className="wide">{row.quote}</td>
                    <td>{row.sort}</td>
                    <td><span className={`admin-badge ${row.active ? 'visible' : 'hidden'}`}>{row.active ? 'Visible' : 'Hidden'}</span></td>
                    <td>
                      <div className="admin-row-actions">
                        <IconButton icon="edit" label={`Edit review by ${row.name}`} disabled={busy} onClick={() => { setForm({ ...row, rating: String(row.rating), sort: String(row.sort) }); window.scrollTo(0, 0); }} />
                        <IconButton icon={row.active ? 'hide' : 'view'} label={`${row.active ? 'Hide' : 'Show'} review by ${row.name}`} disabled={busy} onClick={() => toggle(row)} />
                        <IconButton icon="remove" danger label={`Delete review by ${row.name}`} disabled={busy} onClick={() => remove(row)} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
        <ListFoot rows={rows} total={rows?.length} page={shown} setPage={setPage} busy={busy} empty="No reviews yet." />
      </section>
    </>
  );
}
