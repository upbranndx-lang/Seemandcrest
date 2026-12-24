'use client';
import { useEffect, useState } from 'react';
import { authMessage, cameFromEmailLink, safeNext } from '../lib/account';
import { supabase } from '../lib/supabase';
import PasswordField from './PasswordField';

async function recoverSession() {
  if (!supabase) return false;
  const hash = new URLSearchParams(window.location.hash.replace(/^#/, ''));
  const access_token = hash.get('access_token');
  const refresh_token = hash.get('refresh_token');
  if (access_token && refresh_token) {
    const { error } = await supabase.auth.setSession({ access_token, refresh_token });
    if (error) throw error;
    window.history.replaceState({}, '', window.location.pathname + window.location.search);
    return true;
  }
  const code = new URLSearchParams(window.location.search).get('code');
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) throw error;
    return true;
  }
  const { data } = await supabase.auth.getSession();
  return cameFromEmailLink(data.session);
}

export default function ResetPasswordForm() {
  const [ready, setReady] = useState(false);
  const [allowed, setAllowed] = useState(false);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    recoverSession()
      .then((ok) => {
        if (!active) return;
        setAllowed(ok);
        if (!ok) setError('This reset link is invalid or has expired. Request a new one.');
      })
      .catch((err) => {
        if (!active) return;
        setAllowed(false);
        setError(err.message || 'This reset link is invalid or has expired. Request a new one.');
      })
      .finally(() => active && setReady(true));
    return () => { active = false; };
  }, []);

  async function onSubmit(e) {
    e.preventDefault();
    if (!supabase) return;
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    setBusy(true);
    setError('');
    setNote('');
    try {
      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) throw updateError;
      setNote('Password updated. Opening your account…');
      const next = new URLSearchParams(window.location.search).get('next');
      window.setTimeout(() => {
        window.location.href = safeNext(next, '/login');
      }, 900);
    } catch (err) {
      setError(authMessage(err));
    }
    setBusy(false);
  }

  if (!ready) return <p role="status">Checking your reset link…</p>;

  if (!allowed) {
    return (
      <div className="acct-form">
        <p className="acct-alert bad" role="alert">{error}</p>
        <a className="btn acc" href="/forgot-password">Request a new link</a>
      </div>
    );
  }

  return (
    <form className="acct-form" onSubmit={onSubmit}>
      <PasswordField label="New password" value={password} onChange={setPassword} fresh />
      <PasswordField label="Confirm password" value={confirm} onChange={setConfirm} fresh />
      {error ? <p className="acct-alert bad" role="alert">{error}</p> : null}
      {note ? <p className="acct-alert" role="status">{note}</p> : null}
      <button className="btn acc" type="submit" disabled={busy}>
        {busy ? 'Please wait…' : 'Save new password'}
      </button>
    </form>
  );
}
