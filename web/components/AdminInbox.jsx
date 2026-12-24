'use client';
import { useState } from 'react';
import { IconButton, ListFoot, usePaged, when } from './admin-ui';

const STATUSES = [['new', 'New'], ['replied', 'Replied'], ['closed', 'Closed']];

export function AdminEnquiries(page) {
  const { api, run, busy, changed } = page;
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const list = usePaged(page, '/api/enquiries', 'enquiries', { q: q.trim(), status });

  const [openId, setOpenId] = useState(0);
  const row = list.rows?.find((item) => item.id === openId);

  const update = (next) => run(async () => {
    await api(`/api/enquiries/${row.id}`, 'PATCH', { status: next });
    if (status && status !== next) setOpenId(0); // it leaves the filtered list
    list.reload();
    changed();
  }, 'Enquiry updated.');

  const remove = (item) => window.confirm(`Delete the enquiry from ${item.email}? This cannot be undone.`) && run(async () => {
    await api(`/api/enquiries/${item.id}`, 'DELETE');
    setOpenId(0);
    list.reload();
    changed();
  }, 'Enquiry deleted.');

  const badge = (item) => <span className={`admin-badge ${item.status}`}>{STATUSES.find(([value]) => value === item.status)?.[1] || item.status}</span>;

  if (row) {
    const p = row.payload || {};
    const subject = row.kind === 'bulk' ? 'Your bulk quote request' : `Your message: ${p.topic || 'Seam & Crest'}`;
    return (
      <section className="admin-card-box pad">
        <div className="admin-toolbar">
          <button type="button" className="admin-btn" onClick={() => setOpenId(0)}>← Back</button>
          {badge(row)}
        </div>
        <h2>{p.name || row.email}</h2>
        <dl className="admin-facts">
          {[['Type', row.kind === 'bulk' ? 'Bulk quote' : 'Contact'], ['Received', when(row.created_at)], ['Email', row.email], ['Phone', p.phone], ['Organization', p.organization], ['Quantity', p.quantity], ['Style', p.style], ['Needed by', p.deadline], ['Topic', p.topic]]
            .filter(([, value]) => value)
            .map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
        </dl>
        <p className="admin-spec">{p.message}</p>
        <div className="admin-row-actions">
          <a className="admin-btn primary" href={`mailto:${encodeURIComponent(row.email)}?subject=${encodeURIComponent(subject)}`}>Reply by email</a>
          {STATUSES.filter(([value]) => value !== row.status).map(([value, label]) => (
            <button key={value} type="button" className="admin-btn" disabled={busy} onClick={() => update(value)}>Mark as {label.toLowerCase()}</button>
          ))}
          <button type="button" className="admin-btn danger" disabled={busy} onClick={() => remove(row)}>Delete</button>
        </div>
      </section>
    );
  }
  return (
    <section className="admin-card-box">
      <div className="admin-card-head">
        <h2>All enquiries</h2>
        <div className="admin-tools">
          <input type="search" aria-label="Search enquiries" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name, email, organization, message" />
          <select aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">All statuses</option>
            {STATUSES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </div>
      </div>
      {list.rows?.length ? (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead><tr><th>Customer</th><th>Type</th><th>Message</th><th>Received</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              {list.rows.map((item) => (
                <tr key={item.id}>
                  <td><strong>{item.payload?.name || item.email}</strong><small>{item.email}</small></td>
                  <td>{item.kind === 'bulk' ? 'Bulk quote' : 'Contact'}</td>
                  <td className="wide"><span className="admin-clip">{item.payload?.message}</span></td>
                  <td>{when(item.created_at)}</td>
                  <td>{badge(item)}</td>
                  <td>
                    <div className="admin-row-actions">
                      <IconButton icon="view" label={`Open enquiry from ${item.email}`} onClick={() => setOpenId(item.id)} />
                      <IconButton icon="remove" danger label={`Delete enquiry from ${item.email}`} disabled={busy} onClick={() => remove(item)} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
      <ListFoot {...list} busy={busy} empty={q || status ? 'No enquiries match.' : 'No enquiries yet.'} />
    </section>
  );
}

export function AdminNewsletter(page) {
  const { api, run, busy, changed } = page;
  const [q, setQ] = useState('');
  const list = usePaged(page, '/api/newsletter', 'signups', { q: q.trim() });

  const exportCsv = () => run(async () => {
    const all = [];
    for (;;) {
      const { signups, total } = await api(`/api/newsletter?limit=1000&offset=${all.length}`);
      all.push(...signups);
      if (!signups.length || all.length >= total) break;
    }
    const csv = ['email,offer,signed_up', ...all.map((row) => [row.email, row.offer, row.created_at].map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))].join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    Object.assign(document.createElement('a'), { href: url, download: 'newsletter.csv' }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, 'Newsletter list downloaded.');

  const remove = (row) => window.confirm(`Remove ${row.email} from the newsletter?`) && run(async () => {
    await api(`/api/newsletter/${row.id}`, 'DELETE');
    list.reload();
    changed();
  }, `${row.email} removed.`);

  return (
    <section className="admin-card-box">
      <div className="admin-card-head">
        <h2>Newsletter signups</h2>
        <div className="admin-tools">
          <input type="search" aria-label="Search emails" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Email" />
          <button type="button" className="admin-btn primary" onClick={exportCsv} disabled={busy || !list.total}>Download CSV</button>
        </div>
      </div>
      {list.rows?.length ? (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead><tr><th>Email</th><th>Offer</th><th>Signed up</th><th>Action</th></tr></thead>
            <tbody>
              {list.rows.map((row) => (
                <tr key={row.id}>
                  <td><strong>{row.email}</strong></td>
                  <td>{row.offer}</td>
                  <td>{when(row.created_at)}</td>
                  <td><IconButton icon="remove" danger label={`Remove ${row.email}`} disabled={busy} onClick={() => remove(row)} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
      <ListFoot {...list} busy={busy} empty={q ? 'No emails match.' : 'No newsletter signups yet.'} />
    </section>
  );
}
