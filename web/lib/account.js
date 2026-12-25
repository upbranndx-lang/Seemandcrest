import { API_URL } from './config';
import { supabase } from './supabase';

// Only same-site paths: "//evil.com" and "/\\evil.com" also start with "/".
export function safeNext(value, fallback) {
  if (!value?.startsWith('/') || !URL.canParse(value, 'http://site.invalid')) return fallback;
  const url = new URL(value, 'http://site.invalid');
  if (url.host !== 'site.invalid' || url.pathname.startsWith('//')) return fallback;
  return url.pathname + url.search + url.hash;
}

// Supabase errors in words a customer can act on.
export function authMessage(err) {
  if (err?.code === 'invalid_credentials') return 'Email or password is wrong.';
  if (/rate_limit/.test(err?.code)) return 'Too many tries just now. Wait a few minutes, then try again.';
  if (err?.code === 'same_password') return 'Choose a password that is different from the current one.';
  return err?.message || 'Something went wrong. Please try again.';
}

// Signed in from an emailed link, not with a password. Only then may /reset-password skip the current password.
export function cameFromEmailLink(session) {
  try {
    const claims = JSON.parse(atob(session.access_token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    return claims.amr.some(({ method }) => method !== 'password');
  } catch {
    return false;
  }
}

// Fills the empty checkout fields from what the customer saved on /profile.
export function prefillCustomer(current, user) {
  const saved = user?.user_metadata || {};
  const fields = { name: saved.full_name, phone: saved.phone, email: user?.email, country: saved.country, city: saved.city, address: saved.address };
  const filled = Object.entries(fields).map(([key, value]) => [key, current[key] || String(value || '')]);
  return { ...current, ...Object.fromEntries(filled) };
}

export async function getSession() {
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  return data.session || null;
}

export async function getAccessToken() {
  const session = await getSession();
  return session?.access_token || '';
}

const roleKey = (session) => `a7role:${session.user.id}`;
export async function askIsOwner(session) {
  const r = await fetch(`${API_URL}/api/account/role`, { headers: { Authorization: `Bearer ${session.access_token}` } });
  if (!r.ok) throw new Error('role');
  const owner = (await r.json()).admin === true;
  sessionStorage.setItem(roleKey(session), owner ? 'owner' : 'customer');
  return owner;
}

// Only decides which links and pages to show, so one answer per browser tab is enough. The server guards the data.
export async function isOwner(session) {
  if (!session) return false;
  try {
    const known = sessionStorage.getItem(roleKey(session));
    return known ? known === 'owner' : await askIsOwner(session);
  } catch {
    return false; // the server could not be asked: treat as a customer, and ask again on the next page
  }
}

export function watchSession(onChange) {
  if (!supabase) {
    onChange(null);
    return () => {};
  }
  supabase.auth.getSession().then(({ data }) => onChange(data.session || null));
  const { data } = supabase.auth.onAuthStateChange((_event, session) => onChange(session || null));
  return () => data.subscription.unsubscribe();
}
