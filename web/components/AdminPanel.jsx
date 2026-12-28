'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { adminRequest, adminUploadBlogImage, adminUploadCategoryImage, adminUploadImage } from '../lib/api';
import { supabase, temporaryClient } from '../lib/supabase';
import { askIsOwner, authMessage, getAccessToken, watchSession } from '../lib/account';
import { orderStatusLabel } from '../lib/support';
import AdminOrders from './AdminOrders';
import AdminProducts from './AdminProducts';
import AdminCategories from './AdminCategories';
import AdminBlogs from './AdminBlogs';
import AdminReviews from './AdminReviews';
import { AdminEnquiries, AdminNewsletter } from './AdminInbox';
import { Icon, money, OrdersTable, when } from './admin-ui';

const TABS = [
  ['dashboard', 'Dashboard'],
  ['orders', 'Orders'],
  ['products', 'Products'],
  ['categories', 'Categories'],
  ['blogs', 'Blogs'],
  ['reviews', 'Reviews'],
  ['enquiries', 'Enquiries'],
  ['newsletter', 'Newsletter'],
];
const tabFromHash = () => {
  const id = window.location.hash.slice(1);
  return TABS.some(([key]) => key === id) ? id : 'dashboard';
};

function Login({ signedInAs }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(supabase ? '' : 'Admin login is not configured.');
  const [busy, setBusy] = useState(false);

  async function signIn(e) {
    e.preventDefault();
    if (!supabase) return;
    setBusy(true);
    setError('');
    const check = temporaryClient();
    try {
      const { data, error: signError } = await check.auth.signInWithPassword({ email: email.trim(), password });
      if (signError) throw signError;
      const owner = await askIsOwner(data.session).catch(() => {
        throw new Error('Could not reach the store server, so you were not signed in. Try again.');
      });
      if (!owner) throw new Error('This is not the owner account, so you were not signed in.');
      const { error: sessionError } = await supabase.auth.setSession(data.session);
      if (sessionError) throw sessionError;
    } catch (err) {
      check.auth.signOut({ scope: 'local' }).catch(() => {}); // ends the refused session at Supabase too
      setError(authMessage(err));
    }
    setBusy(false);
  }

  return (
    <main className="admin-app admin-auth">
      <form className="admin-login-card" onSubmit={signIn}>
        <img src="/images/logo-black.png" alt="Seam & Crest" />
        <h1>Admin</h1>
        <p>Sign in with the owner account to manage the store.</p>
        {signedInAs ? <p>You are signed in to the store as {signedInAs}. That account cannot open admin.</p> : null}
        <label>
          Email
          <input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        <label>
          Password
          <input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </label>
        {error ? <p className="admin-alert bad" role="alert">{error}</p> : null}
        <button className="admin-btn primary" type="submit" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
        <p className="admin-forgot">
          <a href={`/forgot-password?next=/admin${email.trim() ? `#${encodeURIComponent(email.trim())}` : ''}`}>Forgot password</a>
        </p>
      </form>
    </main>
  );
}

function Dashboard({ api, run, summary, reloads, openOrder }) {
  const [recent, setRecent] = useState(null);
  const [enquiries, setEnquiries] = useState(null);
  useEffect(() => {
    run(async () => {
      const [orderData, enquiryData] = await Promise.all([api('/api/orders?limit=6'), api('/api/enquiries?limit=4&status=new')]);
      setRecent(orderData.orders);
      setEnquiries(enquiryData.enquiries);
    });
  }, [reloads]);

  const { orders } = summary;
  const stats = [
    ['Total sales', money(orders.sales), 'Without cancelled orders', 'sales', '#orders'],
    ['New orders', orders.byStatus.new || 0, `${orders.total} orders in total`, 'orders', '#orders'],
    ['New enquiries', summary.newEnquiries, 'Waiting for a reply', 'enquiries', '#enquiries'],
    ['Products in store', summary.visibleProducts, `${summary.products - summary.visibleProducts} hidden`, 'products', '#products'],
  ];
  return (
    <>
      <div className="admin-stats">
        {stats.map(([label, value, hint, icon, href]) => (
          <a key={label} className="admin-stat" href={href}>
            <i className={icon}><Icon name={icon} /></i>
            <div><span>{label}</span><strong>{value}</strong><small>{hint}</small></div>
          </a>
        ))}
      </div>
      <div className="admin-columns">
        <section className="admin-card-box">
          <div className="admin-card-head"><h2>Latest orders</h2><a className="admin-btn" href="#orders">See all</a></div>
          {recent?.length ? <OrdersTable orders={recent} onOpen={openOrder} /> : <p className="admin-empty">{recent ? 'No orders yet.' : 'Loading…'}</p>}
        </section>
        <div className="admin-stack">
          <section className="admin-card-box">
            <div className="admin-card-head"><h2>Orders by status</h2></div>
            <ul className="admin-bars">
              {Object.entries(orders.byStatus).map(([status, count]) => (
                <li key={status} className={status}>
                  <span>{orderStatusLabel(status)}</span><b>{count}</b>
                  <div aria-hidden="true"><div style={{ width: `${orders.total ? (count / orders.total) * 100 : 0}%` }} /></div>
                </li>
              ))}
            </ul>
          </section>
          <section className="admin-card-box">
            <div className="admin-card-head"><h2>New enquiries</h2><a className="admin-btn" href="#enquiries">See all</a></div>
            {enquiries?.length ? (
              <ul className="admin-mini">
                {enquiries.map((row) => (
                  <li key={row.id}><strong>{row.payload?.name || row.email}</strong><small>{when(row.created_at)}</small><p>{row.payload?.message}</p></li>
                ))}
              </ul>
            ) : <p className="admin-empty">{enquiries ? 'No new enquiries.' : 'Loading…'}</p>}
          </section>
        </div>
      </div>
    </>
  );
}

export default function AdminPanel() {
  const [session, setSession] = useState(undefined);
  const [denied, setDenied] = useState(false);
  const [tab, setTab] = useState('dashboard');
  const [orderCode, setOrderCode] = useState('');
  const [summary, setSummary] = useState(null);
  const [reloads, setReloads] = useState(0);
  const [error, setError] = useState('');
  const [note, setNote] = useState('');
  const [pending, setPending] = useState(0);
  const pageTop = useRef(null);
  const userId = session?.user?.id;

  useEffect(() => watchSession(setSession), []);
  useEffect(() => {
    const sync = () => {
      setTab(tabFromHash());
      setOrderCode('');
      setError('');
      setNote('');
    };
    sync();
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, []);
  useEffect(() => {
    setDenied(false);
    setSummary(null);
  }, [userId]);

  const guard = useCallback(async (request) => {
    try {
      return await request(await getAccessToken()); // a fresh token each time, they expire after an hour
    } catch (err) {
      if (err.status === 403) setDenied(true);
      if (err.status === 401) throw new Error('Your sign-in has expired. Sign out, then sign in again.');
      throw err;
    }
  }, []);
  const api = useCallback((path, method, body) => guard((token) => adminRequest(path, token, {
    method,
    ...(body ? { body: JSON.stringify(body) } : {}),
  })), [guard]);
  const upload = useCallback((slug, file) => guard((token) => adminUploadImage(slug, token, file)), [guard]);
  const uploadCategory = useCallback((path, file) => guard((token) => adminUploadCategoryImage(path, token, file)), [guard]);
  const uploadBlog = useCallback((slug, file) => guard((token) => adminUploadBlogImage(slug, token, file)), [guard]);

  const run = useCallback(async (task, done = '') => {
    setPending((n) => n + 1);
    setError('');
    setNote('');
    try {
      await task();
      if (done) setNote(done);
      return true;
    } catch (err) {
      setError(err.message || 'Something went wrong.');
      pageTop.current?.scrollIntoView({ block: 'start' });
      return false;
    } finally {
      setPending((n) => n - 1);
    }
  }, []);

  const loadSummary = useCallback(() => (
    api('/api/admin/summary').then(setSummary).catch((err) => setError(err.message))
  ), [api]);
  useEffect(() => {
    if (userId) loadSummary();
  }, [userId, reloads]);

  // This browser only: the owner stays signed in on their other devices.
  const signOut = () => supabase.auth.signOut({ scope: 'local' }).then(() => setSummary(null));

  if (session === undefined) return <p className="admin-loading">Checking sign-in…</p>;
  if (!session || denied) return <Login signedInAs={session?.user.email} />;
  // Nothing of the panel shows until the server has confirmed that this account is an owner.
  if (!summary) {
    return (
      <main className="admin-app admin-auth">
        <div className="admin-login-card">
          <img src="/images/logo-black.png" alt="Seam & Crest" />
          <h1>{error ? 'Could not open admin' : 'Checking access…'}</h1>
          <p>{error || session.user.email}</p>
          {error ? <button type="button" className="admin-btn primary" onClick={() => { setError(''); loadSummary(); }}>Try again</button> : null}
          <button type="button" className="admin-btn" onClick={signOut}>Sign out</button>
        </div>
      </main>
    );
  }

  const busy = pending > 0;
  const badges = { orders: summary.orders.byStatus.new, enquiries: summary.newEnquiries };
  const page = { api, upload, uploadCategory, uploadBlog, run, busy, reloads, changed: loadSummary };

  return (
    <div className="admin-app admin-shell">
      <aside className="admin-side">
        <a className="admin-brand" href="#dashboard"><img src="/images/logo-black.png" alt="Seam & Crest admin" /></a>
        <nav className="admin-nav" aria-label="Admin sections">
          {TABS.map(([id, label]) => (
            <button
              key={id}
              type="button"
              className={tab === id ? 'on' : undefined}
              aria-current={tab === id ? 'page' : undefined}
              onClick={() => {
                window.location.hash = id;
                setOrderCode('');
              }}
            >
              <Icon name={id} />{label}{badges[id] ? <em aria-label={`${badges[id]} new`}>{badges[id]}</em> : null}
            </button>
          ))}
        </nav>
        <div className="admin-side-foot">
          <a href="/" target="_blank" rel="noreferrer"><Icon name="store" />View store</a>
          <button type="button" onClick={signOut}><Icon name="logout" />Log out</button>
        </div>
      </aside>
      <div className="admin-body">
        <header className="admin-top">
          <h1>{TABS.find(([id]) => id === tab)[1]}</h1>
          <div className="admin-top-actions">
            <button type="button" className={`admin-icon${busy ? ' spin' : ''}`} onClick={() => setReloads((n) => n + 1)} disabled={busy} aria-label="Refresh" title="Refresh"><Icon name="refresh" /></button>
            <a className="admin-icon" href="#orders" aria-label={`${badges.orders || 0} new orders`} title="New orders"><Icon name="bell" />{badges.orders ? <b /> : null}</a>
            <span className="admin-user"><i aria-hidden="true">{session.user.email[0].toUpperCase()}</i><span>{session.user.email}</span></span>
          </div>
        </header>
        <main className="admin-main" ref={pageTop}>
          {error ? <p className="admin-alert bad" role="alert">{error}</p> : null}
          {note ? <p className="admin-alert" role="status">{note}</p> : null}
          {orderCode || tab === 'orders' ? <AdminOrders {...page} code={orderCode} setCode={setOrderCode} /> : null}
          {tab === 'dashboard' && !orderCode ? <Dashboard {...page} summary={summary} openOrder={setOrderCode} /> : null}
          {tab === 'products' ? <AdminProducts {...page} /> : null}
          {tab === 'categories' ? <AdminCategories {...page} /> : null}
          {tab === 'blogs' ? <AdminBlogs {...page} /> : null}
          {tab === 'reviews' ? <AdminReviews {...page} /> : null}
          {tab === 'enquiries' ? <AdminEnquiries {...page} /> : null}
          {tab === 'newsletter' ? <AdminNewsletter {...page} /> : null}
        </main>
      </div>
    </div>
  );
}
