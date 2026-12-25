'use client';
import { useEffect, useState } from 'react';
import { isOwner, watchSession } from '../lib/account';
import { AdminIcon, BagIcon, UserIcon } from './NavIcons';
import { catalogCount, getCart, hydrateCart, subscribeCart } from '../lib/cart';

export default function AccountNav({ lab }) {
  const [session, setSession] = useState(null);
  const [owner, setOwner] = useState(false);
  const [count, setCount] = useState(0);

  useEffect(() => {
    hydrateCart();
    setCount(catalogCount());
    const stopCart = subscribeCart(() => setCount(catalogCount()));
    const stopAuth = watchSession(setSession);
    return () => {
      stopCart();
      stopAuth();
    };
  }, []);

  const userId = session?.user.id;
  useEffect(() => {
    let current = true;
    isOwner(session).then((answer) => current && setOwner(answer));
    return () => { current = false; };
  }, [userId]);

  const [href, label] = !session ? ['/login', 'Sign in'] : owner ? ['/admin', 'Admin'] : ['/profile', 'Profile'];
  return (
    <div className="nav-account">
      {lab ? null : (
        <a className="btn nav-cta cart-btn" href="/cart" aria-label={`Open cart, ${count} items`}>
          <BagIcon />
          <span className="nav-text">Cart</span>
          {count > 0 ? <span className="badge">{count}</span> : null}
        </a>
      )}
      <a className="nav-link" href={href}>
        {session && owner ? <AdminIcon /> : <UserIcon />}
        <span className="nav-text">{label}</span>
      </a>
    </div>
  );
}
