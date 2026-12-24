'use client';
import { useEffect, useRef, useState } from 'react';
import { supabase } from '../lib/supabase';
import { authMessage, safeNext, watchSession } from '../lib/account';
import { syncCartForSession } from '../lib/cart';
import PasswordField from './PasswordField';

const nextPage = () => safeNext(new URLSearchParams(window.location.search).get('next'), '/profile');

export default function AuthForm({ mode }) {
  const signup = mode === 'signup';
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [checking, setChecking] = useState(true);
  const [unconfirmed, setUnconfirmed] = useState(false); // waiting for the customer to open the email link
  const [query, setQuery] = useState('');
  const signingIn = useRef(false); // onSubmit redirects itself, after the guest cart has synced

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.has('next')) setQuery(`?next=${encodeURIComponent(nextPage())}`);
    if (params.get('confirmed') === '1') setNote('Your email is confirmed. Sign in to open your account.');
    if (params.get('confirmed') === '0') setError('That confirmation link has expired or was already used. Sign in, and we can send a new one if you need it.');
    return watchSession((session) => {
      if (signingIn.current) return;
      if (session) {
        window.location.replace(nextPage());
        return;
      }
      setChecking(false);
    });
  }, []);

  async function onSubmit(e) {
    e.preventDefault();
    if (!supabase) {
      setError('Accounts are not configured.');
      return;
    }
    signingIn.current = true;
    setBusy(true);
    setError('');
    setNote('');
    try {
      const { data, error: signError } = signup
        ? await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: { full_name: name.trim() },
            emailRedirectTo: `${window.location.origin}/profile`,
          },
        })
        : await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (signError) throw signError;
      if (data.session) {
        await syncCartForSession(data.session);
        window.location.href = nextPage();
        return;
      }
      setUnconfirmed(true);
    } catch (err) {
      if (err.code === 'email_not_confirmed') setUnconfirmed(true);
      else setError(authMessage(err));
    }
    signingIn.current = false;
    setBusy(false);
  }

  async function resend() {
    setBusy(true);
    setError('');
    setNote('');
    const { error: sendError } = await supabase.auth.resend({
      type: 'signup',
      email: email.trim(),
      options: { emailRedirectTo: `${window.location.origin}/profile` },
    });
    if (sendError) setError(authMessage(sendError));
    else setNote('We sent the link again.');
    setBusy(false);
  }

  const messages = (
    <>
      {error ? <p className="acct-alert bad" role="alert">{error}</p> : null}
      {note ? <p className="acct-alert" role="status">{note}</p> : null}
    </>
  );

  if (checking) return <p role="status">Checking sign-in…</p>;

  if (unconfirmed) {
    return (
      <div className="acct-form">
        <div className="acct-alert" role="status">
          <strong>Check your email</strong>
          <p>To finish, open the confirmation link we sent to {email.trim()}. It can take a few minutes, so look in spam too.</p>
        </div>
        {messages}
        <button className="btn" type="button" onClick={resend} disabled={busy}>{busy ? 'Sending…' : 'Send the link again'}</button>
        <p className="auth-switch">
          Already confirmed? {signup ? <a href={`/login${query}`}>Sign in</a> : <button type="button" onClick={() => { setUnconfirmed(false); setNote(''); setError(''); }}>Back to sign in</button>}
        </p>
      </div>
    );
  }

  return (
    <form className="acct-form" onSubmit={onSubmit}>
      {messages}
      {signup ? (
        <label className="acct-field">
          <span className="acct-label">Full name</span>
          <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required minLength={2} maxLength={80} />
        </label>
      ) : null}
      <label className="acct-field">
        <span className="acct-label">Email</span>
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" required />
      </label>
      <PasswordField
        label="Password"
        value={password}
        onChange={setPassword}
        fresh={signup}
        aside={signup ? null : <a href={`/forgot-password#${encodeURIComponent(email.trim())}`}>Forgot password?</a>}
      />
      <button className="btn acc" type="submit" disabled={busy}>
        {busy ? 'Please wait…' : signup ? 'Create account' : 'Sign in'}
      </button>
      <p className="auth-switch">
        {signup ? (
          <>Already have an account? <a href={`/login${query}`}>Sign in</a></>
        ) : (
          <>New here? <a href={`/signup${query}`}>Create an account</a></>
        )}
      </p>
      <p className="auth-guest">You can also order as a guest, without an account.</p>
    </form>
  );
}
