'use client';
import { useEffect, useState } from 'react';
import { authMessage, safeNext } from '../lib/account';
import { supabase } from '../lib/supabase';

export default function ForgotPasswordForm() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [next, setNext] = useState('/login');

  useEffect(() => {
    // The email comes after "#", which browsers never send to a server or write in its logs.
    try { setEmail(decodeURIComponent(window.location.hash.slice(1))); } catch { /* not an email we wrote */ }
    setNext(safeNext(new URLSearchParams(window.location.search).get('next'), '/login'));
  }, []);

  async function onSubmit(e) {
    e.preventDefault();
    if (!supabase) {
      setError('Accounts are not configured.');
      return;
    }
    setBusy(true);
    setError('');
    setNote('');
    try {
      const redirect = new URL('/reset-password', window.location.origin);
      if (next !== '/login') redirect.searchParams.set('next', next);
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: redirect.toString(),
      });
      if (resetError) throw resetError;
      setNote('If this email has an account, we sent a reset link. Open it to choose a new password.');
    } catch (err) {
      setError(authMessage(err));
    }
    setBusy(false);
  }

  return (
    <form className="acct-form" onSubmit={onSubmit}>
      <label className="acct-field">
        <span className="acct-label">Email</span>
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" required />
      </label>
      {error ? <p className="acct-alert bad" role="alert">{error}</p> : null}
      {note ? <p className="acct-alert" role="status">{note}</p> : null}
      <button className="btn acc" type="submit" disabled={busy}>
        {busy ? 'Please wait…' : 'Send reset link'}
      </button>
      <p className="auth-switch">
        Remembered it? <a href={next === '/admin' ? '/admin' : '/login'}>Back to sign in</a>
      </p>
    </form>
  );
}
