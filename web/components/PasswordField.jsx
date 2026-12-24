'use client';
import { useId, useState } from 'react';

export const MIN_PASSWORD = 8;

export default function PasswordField({ label, value, onChange, fresh = false, aside }) {
  const id = useId();
  const [shown, setShown] = useState(false);
  return (
    <div className="acct-field">
      <div className="acct-label"><label htmlFor={id}>{label}</label>{aside}</div>
      <div className="acct-password">
        <input
          id={id}
          type={shown ? 'text' : 'password'}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          autoComplete={fresh ? 'new-password' : 'current-password'}
          minLength={fresh ? MIN_PASSWORD : undefined}
          aria-describedby={fresh ? `${id}-hint` : undefined}
          required
        />
        <button type="button" aria-pressed={shown} aria-label={`Show ${label.toLowerCase()}`} onClick={() => setShown(!shown)}>
          {shown ? 'Hide' : 'Show'}
        </button>
      </div>
      {fresh ? <small id={`${id}-hint`}>At least {MIN_PASSWORD} characters.</small> : null}
    </div>
  );
}
