import { API_URL } from './config';
import { BLOGS } from './blogs';

function asPairs(value) {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => (Array.isArray(item) ? [String(item[0] || ''), String(item[1] || '')] : [String(item?.title || item?.label || ''), String(item?.text || item?.href || '')]))
    .filter(([left, right]) => left || right);
}

export function normalizeBlog(row) {
  if (!row) return null;
  return {
    slug: row.slug,
    title: row.title,
    excerpt: row.excerpt || '',
    image: row.image || '',
    imageAlt: row.imageAlt || row.image_alt || row.title || '',
    featured: Boolean(row.featured),
    published: row.published !== false,
    sort: Number(row.sort) || 0,
    sections: asPairs(row.sections),
    links: asPairs(row.links),
    seo_title: row.seo_title || '',
    seo_description: row.seo_description || '',
  };
}

export function featuredFrom(blogs) {
  return blogs.find((post) => post.featured) || blogs[0] || null;
}

export async function loadBlogs() {
  try {
    const response = await fetch(`${API_URL}/api/blogs`, { cache: 'no-store' });
    if (!response.ok) throw new Error('blogs');
    const blogs = ((await response.json()).blogs || []).map(normalizeBlog).filter((post) => post?.slug);
    return blogs.length ? blogs : BLOGS.map(normalizeBlog);
  } catch {
    return BLOGS.map(normalizeBlog);
  }
}

export async function loadBlog(slug) {
  try {
    const response = await fetch(`${API_URL}/api/blog?slug=${encodeURIComponent(slug)}`, { cache: 'no-store' });
    if (response.status === 404) return null;
    if (!response.ok) throw new Error('blog');
    return normalizeBlog((await response.json()).blog);
  } catch {
    return normalizeBlog(BLOGS.find((post) => post.slug === slug) || null);
  }
}
