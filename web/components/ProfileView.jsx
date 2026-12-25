'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '../lib/supabase';
import { getAccessToken, isOwner, watchSession } from '../lib/account';
import { catalogCount, hydrateCart, releaseCartSession, subscribeCart } from '../lib/cart';
import { API_URL } from '../lib/config';
import ProfileOrders from './ProfileOrders';
import { DetailsForm, SecurityCard } from './ProfileSettings';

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

export default function ProfileView() {
  const [session, setSession] = useState(undefined);
  const [customer, setCustomer] = useState(false); // the owner has no profile page, so wait until this is known
  const [account, setAccount] = useState(null);
  const [cart, setCart] = useState(0);
  const [error, setError] = useState('');
  const leaving = useRef(false);
  const userId = session?.user?.id;

  useEffect(() => watchSession(setSession), []);
  useEffect(() => {
    hydrateCart();
    setCart(catalogCount());
    return subscribeCart(() => setCart(catalogCount()));
  }, []);

  const load = useCallback(() => {
    setError('');
    request('GET').then(setAccount).catch((err) => setError(err.message));
  }, []);

  useEffect(() => {
    if (session === undefined || leaving.current) return;
    // The signup email link lands here, with its result after "#".
    const link = new URLSearchParams(window.location.hash.slice(1));
    const confirmed = link.has('access_token') ? '1' : link.has('error') ? '0' : '';
    if (confirmed) window.history.replaceState({}, '', '/profile');
    if (session) {
      isOwner(session).then((owner) => {
        if (owner) {
          window.location.replace('/admin');
          return;
        }
        setCustomer(true);
        load();
      });
    } else window.location.replace(confirmed ? `/login?confirmed=${confirmed}` : '/login?next=/profile');
  }, [session === undefined, userId]);

  async function signOut() {
    leaving.current = true;
    await supabase.auth.signOut({ scope: 'local' });
    releaseCartSession();
    window.location.href = '/';
  }

  if (!session || !customer) return <p role="status">Checking your account…</p>;

  const { user } = session;
  const name = account?.profile.full_name || user.user_metadata?.full_name || '';
  const orders = account?.orders || [];
  const active = orders.filter((order) => !['delivered', 'cancelled'].includes(order.status)).length;

  return (
    <>
      <header className="acct-card acct-head">
        <span className="acct-avatar" aria-hidden="true">{(name || user.email)[0].toUpperCase()}</span>
        <div>
          <h1>{name ? `Hi, ${name.split(/\s+/)[0]}` : 'Your account'}</h1>
          <p>{user.email}</p>
        </div>
        <button type="button" className="btn" onClick={signOut}>Sign out</button>
        <dl>
          <div><dt>Orders</dt><dd>{account ? orders.length : '…'}</dd></div>
          <div><dt>In progress</dt><dd>{account ? active : '…'}</dd></div>
          <div><dt>In your cart</dt><dd>{cart}{cart ? <a href="/cart">Open cart</a> : null}</dd></div>
          <div><dt>Customer since</dt><dd>{new Date(user.created_at).toLocaleDateString('en-US', { year: 'numeric', month: 'short' })}</dd></div>
        </dl>
      </header>
      {error ? (
        <div className="acct-alert bad" role="alert">
          <p>We could not load your orders and details. {error}</p>
          <button type="button" className="btn" onClick={load}>Try again</button>
        </div>
      ) : null}
      <div className="acct-cols">
        <section className="acct-orders" aria-labelledby="orders-heading">
          <h2 id="orders-heading">Your orders</h2>
          {account ? <ProfileOrders orders={orders} /> : error ? null : <p role="status">Loading your orders…</p>}
        </section>
        <div className="acct-side">
          {account ? (
            <DetailsForm user={user} profile={account.profile} request={request} onSaved={(profile) => setAccount((now) => ({ ...now, profile }))} />
          ) : null}
          <SecurityCard email={user.email} />
        </div>
      </div>
    </>
  );
}
