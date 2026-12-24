'use client';
import { useState } from 'react';
import { supabase } from '../lib/supabase';
import { authMessage, prefillCustomer } from '../lib/account';
import PasswordField from './PasswordField';

function useAction() {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);
  async function run(task, done) {
    setBusy(true);
    setMessage(null);
    try {
      await task();
      setMessage({ text: done });
    } catch (err) {
      setMessage({ text: authMessage(err), bad: true });
    }
    setBusy(false);
  }
  const alert = message ? <p className={`acct-alert${message.bad ? ' bad' : ''}`} role={message.bad ? 'alert' : 'status'}>{message.text}</p> : null;
  return { busy, run, alert };
}

const must = ({ data, error }) => {
  if (error) throw error;
  return data;
};

const FIELDS = [
  ['name', 'Full name', { autoComplete: 'name', required: true, minLength: 2, maxLength: 80 }],
  ['phone', 'Phone / WhatsApp', { type: 'tel', autoComplete: 'tel', pattern: '\\+?[\\d\\s\\(\\)\\-]{7,20}', title: 'Digits only, 7 to 20, such as +92 300 1234567' }],
  ['address', 'Full address', { autoComplete: 'street-address', minLength: 5, maxLength: 200 }],
  ['city', 'City', { autoComplete: 'address-level2', minLength: 2, maxLength: 60 }],
  ['country', 'Country', { autoComplete: 'country-name', minLength: 2, maxLength: 60 }],
];

export function DetailsForm({ user, profile, request, onSaved }) {
  const [form, setForm] = useState(() => prefillCustomer({ name: profile.full_name, phone: profile.phone }, user));
  const { busy, run, alert } = useAction();

  const save = (e) => {
    e.preventDefault();
    run(async () => {
      const v = Object.fromEntries(FIELDS.map(([key]) => [key, form[key].trim()]));
      const data = await request('PATCH', { full_name: v.name, phone: v.phone });
      // Kept on the sign-in account, where checkout reads it to fill the form.
      must(await supabase.auth.updateUser({ data: { full_name: v.name, phone: v.phone, address: v.address, city: v.city, country: v.country } }));
      onSaved(data.profile);
    }, 'Saved. We will fill this in for you at checkout.');
  };

  return (
    <form className="acct-card acct-form" onSubmit={save}>
      <div>
        <h2>Delivery details</h2>
        <p>We fill these in for you at checkout.</p>
      </div>
      {FIELDS.map(([key, label, rules]) => (
        <label key={key} className={`acct-field ${key}`}>
          <span className="acct-label">{label}</span>
          <input {...rules} value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
        </label>
      ))}
      {alert}
      <button className="btn acc" type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save details'}</button>
    </form>
  );
}

export function SecurityCard({ email }) {
  const [current, setCurrent] = useState('');
  const [password, setPassword] = useState('');
  const change = useAction();
  const others = useAction();

  const changePassword = (e) => {
    e.preventDefault();
    change.run(async () => {
      const { error } = await supabase.auth.signInWithPassword({ email, password: current });
      if (error?.code === 'invalid_credentials') throw new Error('Your current password is wrong.');
      if (error) throw error;
      must(await supabase.auth.updateUser({ password }));
      setCurrent('');
      setPassword('');
    }, 'Password changed. Your other devices are signed out.');
  };

  return (
    <section className="acct-card acct-security" aria-labelledby="security-heading">
      <h2 id="security-heading">Security</h2>
      <details>
        <summary>Change password</summary>
        <form className="acct-form" onSubmit={changePassword}>
          <input type="email" autoComplete="username" value={email} readOnly hidden />
          <PasswordField label="Current password" value={current} onChange={setCurrent} />
          <PasswordField label="New password" value={password} onChange={setPassword} fresh />
          {change.alert}
          <button className="btn acc" type="submit" disabled={change.busy}>{change.busy ? 'Please wait…' : 'Change password'}</button>
        </form>
      </details>
      <div className="acct-others">
        <p>Used a shared or lost device?</p>
        <button
          type="button"
          className="btn"
          disabled={others.busy}
          onClick={() => others.run(async () => must(await supabase.auth.signOut({ scope: 'others' })), 'Your other devices are signed out.')}
        >
          Sign out other devices
        </button>
        {others.alert}
      </div>
    </section>
  );
}
