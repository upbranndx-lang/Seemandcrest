import { supabase } from './supabase';

// Only same-site paths: "//evil.com" and "/\\evil.com" also start with "/".
export function safeNext(value, fallback) {
  if (!value?.startsWith('/') || !URL.canParse(value, 'http://site.invalid')) return fallback;
  const url = new URL(value, 'http://site.invalid');
  if (url.host !== 'site.invalid' || url.pathname.startsWith('//')) return fallback;
  return url.pathname + url.search + url.hash;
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

export function watchSession(onChange) {
  if (!supabase) {
    onChange(null);
    return () => {};
  }
  supabase.auth.getSession().then(({ data }) => onChange(data.session || null));
  const { data } = supabase.auth.onAuthStateChange((_event, session) => onChange(session || null));
  return () => data.subscription.unsubscribe();
}
