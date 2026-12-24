'use client';
import { useEffect, useState } from 'react';
import { watchSession } from '../lib/account';
import { BagIcon, UserIcon } from './NavIcons';
import { catalogCount, getCart, hydrateCart, subscribeCart } from '../lib/cart';

export default function AccountNav({ lab }) {
  const [session, setSession] = useState(null);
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

  return (
    <div className="nav-account">
      {lab ? null : (
        <a className="btn nav-cta cart-btn" href="/cart" aria-label={`Open cart, ${count} items`}>
          <BagIcon />
          <span className="nav-text">Cart</span>
          {count > 0 ? <span className="badge">{count}</span> : null}
        </a>
      )}
      <a className="nav-link" href={session ? '/profile' : '/login'}>
        <UserIcon />
        <span className="nav-text">{session ? 'Profile' : 'Sign in'}</span>
      </a>
    </div>
  );
}
