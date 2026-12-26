const clean = (url) => String(url || '').trim().replace(/\/+$/, '');

export const API_URL = clean(process.env.NEXT_PUBLIC_API_URL);
export const SITE_URL = clean(process.env.NEXT_PUBLIC_SITE_URL);
export const CONTACT_EMAIL = 'seamandcrest@gmail.com';
