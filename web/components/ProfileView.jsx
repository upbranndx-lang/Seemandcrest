'use client';
import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { authMessage, getAccessToken, isOwner, watchSession } from '../lib/account';
import { catalogCount, hydrateCart, releaseCartSession, subscribeCart } from '../lib/cart';
import { API_URL } from '../lib/config';
import ProfileOrders from './ProfileOrders';
import { DetailsForm, SecurityCard } from './ProfileSettings';
import ProfileIcon from './ProfileIcon';
import styles from '../app/profile/profile.module.css';

const sections = [
  ['orders', 'Orders'],
  ['delivery', 'Delivery'],
  ['security', 'Security'],
];

async function request(method, body) {
  const r = await fetch(`${API_URL}/api/account`, {
    method,
    headers: { Authorization: `Bearer ${await getAccessToken()}`, ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body && JSON.stringify(body),
  }).catch(() => { throw new Error('Check your connection and try again.'); });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(r.status === 401 ? 'Your sign-in has expired. Sign out, then sign in again.' : data.error || 'Please try again.');
  return data;
}

function GuestProfile() {
  return (
    <section className={styles.guest}>
      <div className={styles.welcome}>
        <span className={styles.emblem}><ProfileIcon name="account" size={26} /></span>
        <h1>Your account</h1>
        <p>Sign in to track orders, save delivery details and pick up where you left off.</p>
        <div className={styles.actions}>
          <a className="btn acc" href="/login?next=/profile">Sign in <ProfileIcon name="arrow" size={17} /></a>
          <a className="btn" href="/signup?next=/profile">Create account</a>
        </div>
        <a className={styles.guestTrack} href="/track-order">
          <ProfileIcon name="orders" /> Track a guest order <ProfileIcon name="arrow" size={17} />
        </a>
      </div>
      <div className={styles.photo} aria-hidden="true" />
    </section>
  );
}

function CustomerProfile({ user, signOut }) {
  const [section, setSection] = useState('orders');
  const [account, setAccount] = useState(null);
  const [cart, setCart] = useState(0);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    hydrateCart();
    setCart(catalogCount());
    return subscribeCart(() => setCart(catalogCount()));
  }, []);

  useEffect(() => {
    let current = true;
    setError('');
    request('GET').then((data) => {
      if (current) setAccount(data);
    }).catch((err) => {
      if (current) setError(err.message);
    });
    return () => { current = false; };
  }, [attempt]);

  const name = (account?.profile.full_name || user.user_metadata?.full_name || '').trim();
  const since = new Date(user.created_at).toLocaleDateString('en-US', { year: 'numeric', month: 'short' });
  const orders = account?.orders || [];
  const active = orders.filter((order) => !['delivered', 'cancelled'].includes(order.status)).length;

  return (
    <div className={styles.dashboard}>
      <header className={styles.identity}>
        <span className={styles.avatar} aria-hidden="true">{(name || user.email)[0].toUpperCase()}</span>
        <div className={styles.contact}>
          <h1>{name ? `Hi, ${name.split(/\s+/)[0]}` : 'Your account'}</h1>
          <p>{user.email} <span>Customer since {since}</span></p>
        </div>
        <div className={styles.actions}>
          <a href="/cart" className="btn"><ProfileIcon name="cart" size={17} /> Cart ({cart})</a>
          <button type="button" className="btn" onClick={signOut}><ProfileIcon name="exit" size={17} /> Sign out</button>
        </div>
      </header>
      <nav className={styles.sections} aria-label="Account sections">
        {sections.map(([key, label]) => (
          <button key={key} type="button" aria-pressed={section === key} onClick={() => setSection(key)}>
            <ProfileIcon name={key} /> {label}
          </button>
        ))}
      </nav>
      <div className={styles.panel}>
        {section !== 'security' && !account && (error ? (
          <div className={styles.alert} role="alert">
            <p>We could not load your orders and details. {error}</p>
            <button type="button" className="btn" onClick={() => setAttempt(attempt + 1)}>Try again</button>
          </div>
        ) : <p role="status">Loading your orders and details…</p>)}
        {account && (
          <>
            <section hidden={section !== 'orders'} aria-labelledby="orders-heading">
              <div className={styles.panelHeading}>
                <h2 id="orders-heading">Your orders ({orders.length})</h2>
                {active > 0 && <span className={styles.progressCount}>{active} in progress</span>}
              </div>
              <ProfileOrders orders={orders} />
            </section>
            <div hidden={section !== 'delivery'}>
              <DetailsForm user={user} profile={account.profile} request={request} onSaved={(profile) => setAccount((now) => ({ ...now, profile }))} />
            </div>
          </>
        )}
        <div hidden={section !== 'security'}><SecurityCard email={user.email} /></div>
      </div>
    </div>
  );
}

export default function ProfileView() {
  const [session, setSession] = useState(undefined);
  const [customerId, setCustomerId] = useState(null);
  const [leaving, setLeaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => watchSession(setSession), []);
  useEffect(() => {
    if (session === undefined || leaving) return;
    // The signup email link lands here, with its result after "#".
    const link = new URLSearchParams(window.location.hash.slice(1));
    const confirmed = link.has('access_token') ? '1' : link.has('error') ? '0' : '';
    if (confirmed) window.history.replaceState({}, '', '/profile');
    if (!session) {
      setCustomerId(null);
      if (confirmed) window.location.replace(`/login?confirmed=${confirmed}`);
      return;
    }
    let current = true;
    isOwner(session).then((owner) => {
      if (!current) return;
      if (owner) window.location.replace('/admin');
      else setCustomerId(session.user.id);
    });
    return () => { current = false; };
  }, [session, leaving]);

  async function signOut() {
    setLeaving(true);
    setError('');
    try {
      const { error } = await supabase.auth.signOut({ scope: 'local' });
      if (error) throw error;
      releaseCartSession();
      window.location.href = '/';
    } catch (err) {
      setError(authMessage(err));
      setLeaving(false);
    }
  }

  if (leaving) return <p className={styles.waiting} role="status">Signing out…</p>;
  if (session === null) return <GuestProfile />;
  if (!session || session.user.id !== customerId) return <p className={styles.waiting} role="status">Checking your account…</p>;

  return (
    <>
      {error && <p role="alert" className={styles.alert}>{error}</p>}
      <CustomerProfile key={customerId} user={session.user} signOut={signOut} />
    </>
  );
}
