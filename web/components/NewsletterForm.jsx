'use client';
import { useState } from 'react';
import { CONTACT_EMAIL } from '../lib/config';

export default function NewsletterForm() {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState('idle');
  const [message, setMessage] = useState('');

  async function onSubmit(e) {
    e.preventDefault();
    const value = email.trim();
    if (value.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      setStatus('error');
      setMessage('Enter a valid email address.');
      return;
    }
    setStatus('sending');
    setMessage('');
    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: value }),
      });
      if (!res.ok || !(await res.json()).ok) throw new Error('Subscription failed');
      setStatus('done');
      setMessage('Your email is saved. We will send the first-order offer.');
      setEmail('');
    } catch {
      setStatus('error');
      setMessage(`Couldn’t subscribe. Try again or email ${CONTACT_EMAIL}.`);
    }
  }

  return (
    <form className="ft-news-form" onSubmit={onSubmit} noValidate>
      <label className="sr-only" htmlFor="newsletter-email">Email address</label>
      <input
        id="newsletter-email"
        name="email"
        type="email"
        autoComplete="email"
        inputMode="email"
        placeholder="Email address"
        value={email}
        onChange={(e) => {
          setEmail(e.target.value);
          if (status === 'error') {
            setStatus('idle');
            setMessage('');
          }
        }}
        aria-describedby={message ? 'newsletter-message' : undefined}
        disabled={status === 'sending' || status === 'done'}
        required
      />
      <button className="btn acc" type="submit" disabled={status === 'sending' || status === 'done'}>
        {status === 'sending' ? 'Saving…' : 'Get the offer'}
      </button>
      {message ? (
        <p id="newsletter-message" className={'ft-news-msg' + (status === 'error' ? ' is-error' : '')} role={status === 'error' ? 'alert' : 'status'}>
          {message}
        </p>
      ) : null}
    </form>
  );
}
