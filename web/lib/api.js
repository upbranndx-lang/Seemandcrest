import { API_URL as API } from './config';

export async function fetchProducts(params = {}) {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') q.set(key, String(value));
  });
  const r = await fetch(`${API}/api/products${q.toString() ? `?${q}` : ''}`);
  if (!r.ok) throw new Error('products');
  return (await r.json()).products;
}
export async function fetchReviews(params = {}) {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') q.set(key, String(value));
  });
  const r = await fetch(`${API}/api/reviews${q.toString() ? `?${q}` : ''}`, { cache: 'no-store' });
  if (!r.ok) throw new Error('reviews');
  const { reviews = [] } = await r.json();
  return reviews.map((review) => review.image_url
    ? { ...review, image_url: `${API}${review.image_url}` }
    : review);
}
export async function fetchCategories() {
  const r = await fetch(`${API}/api/categories`, { cache: 'no-store' });
  if (!r.ok) throw new Error('categories');
  return (await r.json()).categories || [];
}
export async function fetchCategory(path) {
  const r = await fetch(`${API}/api/category?path=${encodeURIComponent(path)}`, { cache: 'no-store' });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error('category');
  return (await r.json()).category;
}
export async function fetchProduct(slug) {
  const r = await fetch(`${API}/api/products/${encodeURIComponent(slug)}`, { cache: 'no-store' });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error('product');
  return (await r.json()).product;
}
export async function adminUploadCategoryImage(path, accessToken, file) {
  const r = await fetch(`${API}/api/admin/categories/image?path=${encodeURIComponent(path)}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': file.type || 'application/octet-stream',
    },
    body: file,
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) {
    const e = new Error(j.error || 'Could not upload image');
    e.status = r.status;
    throw e;
  }
  return j;
}
export async function adminUploadBlogImage(slug, accessToken, file) {
  const r = await fetch(`${API}/api/admin/blogs/image?slug=${encodeURIComponent(slug)}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': file.type || 'application/octet-stream',
    },
    body: file,
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) {
    const e = new Error(j.error || 'Could not upload image');
    e.status = r.status;
    throw e;
  }
  return j;
}
export async function adminUploadImage(slug, accessToken, file) {
  const r = await fetch(`${API}/api/admin/products/${encodeURIComponent(slug)}/images`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': file.type || 'application/octet-stream',
    },
    body: file,
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) {
    const e = new Error(j.error || 'Could not upload image');
    e.status = r.status;
    throw e;
  }
  return j;
}
export async function adminRequest(path, accessToken, options = {}) {
  const r = await fetch(`${API}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
      ...(options.headers || {}),
    },
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) {
    const e = new Error(j.error || 'Admin request failed');
    e.status = r.status;
    throw e;
  }
  return j;
}
export async function postEnquiry(enquiry) {
  const r = await fetch(`${API}/api/enquiries`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(enquiry),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || 'Could not send your message');
  return j;
}
export async function trackOrder(code, email) {
  const r = await fetch(`${API}/api/orders/track?code=${encodeURIComponent(code)}&email=${encodeURIComponent(email)}`);
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error(j.error || 'Tracking is unavailable right now'); e.status = r.status; throw e; }
  return j.order;
}
export async function postOrder(order) {
  const { getAccessToken } = await import('./account');
  const token = await getAccessToken();
  const r = await fetch(`${API}/api/orders`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(order),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || 'Could not place the order');
  return j;
}
export async function postReview(review) {
  const body = new FormData();
  for (const [field, value] of Object.entries(review)) body.append(field, value);
  const r = await fetch(`${API}/api/reviews`, { method: 'POST', body });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.status !== 'pending') throw new Error(j.error || 'Could not submit your review');
  return j;
}
export async function postNewsletter(email) {
  const r = await fetch(`${API}/api/newsletter`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email }),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || 'Could not save your email');
  return j;
}
