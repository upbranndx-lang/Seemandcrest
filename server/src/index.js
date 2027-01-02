import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { randomBytes } from 'node:crypto';
import { STYLES, LEATHERS, unitPrice, discountOk } from './price.js';
import { Artwork, DesignerItem, designerPrice } from './designer-price.js';
import { db, checkConnection } from './supabase.js';
import { mailConfigured, mailCustomer, notify } from './mail.js';
import { approvedRatings, registerReviews } from './reviews.js';
import { CATEGORY_SEED } from './category-seed.js';
import { sanitizeCategoryHtml } from './category-html.js';
import { registerBlogs } from './blogs.js';

const { PORT = 4000 } = process.env;
const ORIGINS = String(process.env.FRONTEND_URL || process.env.CORS_ORIGIN || '')
  .split(',')
  .map((url) => url.trim().replace(/\/+$/, ''))
  .filter(Boolean);
if (!process.env.VERCEL) ORIGINS.push(/^http:\/\/localhost:\d+$/); // local runs always accept the local site, whatever FRONTEND_URL says
const adminEmails = () => String(process.env.ADMIN_EMAILS || '')
  .split(',')
  .map((email) => email.trim().toLowerCase())
  .filter(Boolean);
const SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL', '4XL', '5XL', '6XL'];
const STATUSES = ['new', 'confirmed', 'in_production', 'shipped', 'delivered', 'cancelled'];
const ENQUIRY_STATUSES = ['new', 'replied', 'closed'];
const PAYMENTS = ['Cash on delivery', 'Bank transfer', 'Card'];

const app = express();
app.set('trust proxy', 1);
app.use(cors({ origin: ORIGINS }));
const smallJson = express.json({ limit: '100kb' }), orderJson = express.json({ limit: '4mb' }); // a designer order carries its artwork; Vercel stops at 4.5 MB
app.use((req, res, next) => (req.method === 'POST' && req.path === '/api/orders' ? orderJson : smallJson)(req, res, next));
const needDb = (_req, res, next) => (db ? next() : res.status(503).json({ error: 'Database not configured' }));
const dbFail = (res, error, fallback) => {
  console.error(error);
  if (error?.code === '42P01' || error?.code === 'PGRST205') {
    return res.status(503).json({ error: 'Database tables are missing. Run supabase/setup.sql, supabase/accounts.sql, supabase/reviews.sql, supabase/categories.sql, and supabase/blogs.sql in the Supabase SQL editor.' });
  }
  if (error?.code === '42703' || error?.code === 'PGRST204') {
    return res.status(503).json({ error: 'Database columns are missing. Run supabase/images.sql, supabase/accounts.sql, supabase/product-seo.sql, supabase/product-discount.sql, and supabase/product-reviews.sql in the Supabase SQL editor.' });
  }
  return res.status(500).json({ error: fallback });
};
const isOwner = (user) => Boolean(user.email_confirmed_at) && adminEmails().includes(String(user.email || '').trim().toLowerCase());
const needAdmin = async (req, res, next) => {
  try {
    const header = req.get('authorization') || '';
    const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
    if (!token) return res.status(401).json({ error: 'Unauthorized' });
    if (!adminEmails().length) return res.status(503).json({ error: 'Admin login is not configured' });
    const { data, error } = await db.auth.getUser(token);
    if (error || !data?.user) return res.status(401).json({ error: 'Unauthorized' });
    if (!isOwner(data.user)) return res.status(403).json({ error: 'This account cannot open admin' });
    next();
  } catch (error) {
    console.error(error);
    res.status(401).json({ error: 'Unauthorized' });
  }
};
// Admin lists: ?offset=&limit=, plus the total so the page knows when to stop.
async function listRows(req, res, query, key, fallback) {
  const offset = Math.max(0, Math.trunc(Number(req.query.offset)) || 0);
  const limit = Math.min(1000, Math.max(1, Math.trunc(Number(req.query.limit)) || 50));
  const { data, error, count } = await query.order('created_at', { ascending: false }).order('id', { ascending: false }).range(offset, offset + limit - 1);
  if (error && error.code !== 'PGRST103') return dbFail(res, error, fallback); // PGRST103: offset past the last row
  res.json({ [key]: data || [], total: count ?? offset });
}
const searchText = (value) => String(value || '').trim().slice(0, 80).replace(/["\\%*]/g, '');
const rowId = (value) => (/^\d{1,15}$/.test(String(value)) ? Number(value) : 0);
const badFields = (parsed, what) => `Check the ${what} fields: ${[...new Set(parsed.error.issues.map((issue) => issue.path[0]).filter(Boolean))].join(', ') || 'invalid value'}`;
const readUser = async (req) => {
  try {
    const header = req.get('authorization') || '';
    const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
    if (!token || !db) return null;
    const { data, error } = await db.auth.getUser(token);
    if (error || !data?.user) return null;
    return data.user;
  } catch {
    return null;
  }
};
const needUser = async (req, res, next) => {
  const user = await readUser(req);
  if (!user) return res.status(401).json({ error: 'Sign in required' });
  req.user = user;
  next();
};
const emptyCart = () => ({ catalog: [], design: [] });
const asCart = (value) => ({
  catalog: Array.isArray(value?.catalog) ? value.catalog : [],
  design: Array.isArray(value?.design) ? value.design : [],
});
async function ensureProfile(user, extra = {}) {
  const email = String(user.email || '').trim().toLowerCase();
  const full_name = String(extra.full_name ?? user.user_metadata?.full_name ?? '').trim();
  const phone = String(extra.phone ?? '').trim();
  const row = { id: user.id, email, full_name, phone };
  const { data: existing } = await db.from('profiles').select('id,full_name,phone').eq('id', user.id).maybeSingle();
  if (!existing) {
    const { data, error } = await db.from('profiles').insert(row).select('id,email,full_name,phone,created_at').maybeSingle();
    if (error) throw error;
    return data;
  }
  if (extra.full_name !== undefined || extra.phone !== undefined) {
    const { data, error } = await db.from('profiles').update({
      full_name: extra.full_name !== undefined ? full_name : existing.full_name,
      phone: extra.phone !== undefined ? phone : existing.phone,
      email,
    }).eq('id', user.id).select('id,email,full_name,phone,created_at').maybeSingle();
    if (error) throw error;
    return data;
  }
  const { data, error } = await db.from('profiles').select('id,email,full_name,phone,created_at').eq('id', user.id).maybeSingle();
  if (error) throw error;
  return data;
}
async function pricedCatalog(items) {
  const lines = [];
  for (const item of items) {
    const { data, error } = await db.from('products')
      .select('slug,name,style,price,color_name,images')
      .eq('slug', item.slug)
      .eq('active', true)
      .maybeSingle();
    if (error) throw error;
    if (!data) {
      const missing = new Error('Unknown product');
      missing.status = 400;
      throw missing;
    }
    const quantity = Math.min(10, Math.max(1, Number(item.quantity || 1)));
    lines.push({
      slug: data.slug,
      name: data.name,
      size: item.size,
      quantity,
      price: data.price,
      style: data.style,
      colorName: data.color_name,
      image: Array.isArray(data.images) ? data.images[0] || '' : '',
    });
  }
  return lines;
}

const PRODUCT_COLS_BASE = 'slug,name,style,leather,leather_label,color_name,price,rating,reviews,category,featured,sort,images,sku,description,seo_title,seo_description,seo_keywords,image_alt,og_title,og_description,image_alts,schema_json,features';
const PRODUCT_COLS = `${PRODUCT_COLS_BASE},compare_at_price,faqs`;
const missingFaqs = (error) => error?.code === '42703' && String(error.message || '').includes('faqs');
const asFaqs = (value) => {
  let rows = value;
  if (typeof value === 'string') {
    try { rows = JSON.parse(value); } catch { rows = []; }
  }
  if (!Array.isArray(rows)) return [];
  return rows
    .map((item) => ({
      q: String(item?.q || '').trim().slice(0, 160),
      a: String(item?.a || '').trim().slice(0, 800),
    }))
    .filter((item) => item.q && item.a)
    .slice(0, 12);
};
const withFaqs = (product) => (product ? { ...product, faqs: asFaqs(product.faqs) } : product);
const fillFaqs = (data) => (Array.isArray(data) ? data.map(withFaqs) : withFaqs(data));
async function selectProducts(cols, run) {
  let result = await run(cols);
  // The store keeps working until supabase/product-discount.sql has been run.
  if (missingColumn(result.error, 'compare_at_price')) {
    cols = cols.replace(',compare_at_price', '');
    result = await run(cols);
  }
  if (missingFaqs(result.error) && String(cols).includes('faqs')) {
    result = await run(String(cols).replace(/,faqs\b/, ''));
    if (!result.error) result = { ...result, data: Array.isArray(result.data) ? result.data.map((row) => ({ ...row, faqs: [] })) : (result.data ? { ...result.data, faqs: [] } : result.data) };
  } else if (!result.error) {
    result = { ...result, data: fillFaqs(result.data) };
  }
  return result;
}
const IMAGE_BUCKET = 'product-images';
const IMAGE_TYPES = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};
const MAX_PRODUCT_IMAGES = 8;
const imageBody = express.raw({ type: Object.keys(IMAGE_TYPES), limit: '5mb' });
const publicImageUrl = (path) => `${String(process.env.SUPABASE_URL || '').replace(/\/$/, '')}/storage/v1/object/public/${IMAGE_BUCKET}/${path}`;
const imagePathFromUrl = (url) => {
  const marker = `/storage/v1/object/public/${IMAGE_BUCKET}/`;
  const value = String(url || '');
  const at = value.indexOf(marker);
  return at >= 0 ? decodeURIComponent(value.slice(at + marker.length)) : '';
};
const asImages = (value) => (Array.isArray(value) ? value.filter((item) => typeof item === 'string' && item) : []);
const asAlts = (value) => (value && typeof value === 'object' && !Array.isArray(value) ? value : {});
const cleanAlts = (alts, images) => Object.fromEntries(
  asImages(images).map((url) => [url, String(asAlts(alts)[url] || '').trim().slice(0, 120)]),
);
async function removeStoredImages(urls) {
  const paths = asImages(urls).map(imagePathFromUrl).filter(Boolean);
  if (!paths.length) return;
  const { error } = await db.storage.from(IMAGE_BUCKET).remove(paths);
  if (error) console.error(error);
}
const ADMIN_PRODUCT_COLS = `${PRODUCT_COLS},active`;
const PRODUCT_CATEGORIES = [
  'varsity-jackets',
  'bomber-jackets',
  'puffer-jackets',
  'denim-jackets',
  'varsity-jackets/wool-leather',
  'varsity-jackets/all-wool',
  'varsity-jackets/faux-leather',
  'varsity-jackets/all-leather',
  'varsity-jackets/hooded',
  'varsity-jackets/retro',
  'varsity-jackets/satin',
  'varsity-jackets/fleece',
  'varsity-jackets/cotton-twill',
];
const CATEGORY_COLS_BASE = 'path,slug,parent_path,name,short,intro,content,seo_title,seo_description,seo_keywords,og_title,og_description,style,sort,active,created_at,updated_at';
const CATEGORY_COLS_SCHEMA = `${CATEGORY_COLS_BASE},schema_json`;
const CATEGORY_COLS = `${CATEGORY_COLS_SCHEMA},image,image_alt`;
const missingColumn = (error, name) => error?.code === '42703' && String(error.message || '').includes(name);
const missingSchema = (error) => missingColumn(error, 'schema_json');
const missingCategoryImage = (error) => missingColumn(error, 'image');
const withCategoryDefaults = (row, { schema = true, image = true } = {}) => (row ? {
  ...row,
  schema_json: schema ? (row.schema_json || '') : '',
  image: image ? (row.image || '') : '',
  image_alt: image ? (row.image_alt || '') : '',
} : row);
const CATEGORY_STYLES = ['varsity', 'bomber', 'puffer', 'denim'];
const RESERVED_PATHS = new Set([
  'about', 'admin', 'api', 'bulk-orders', 'cart', 'checkout', 'contact-us', 'customer-photos',
  'blogs', 'design-your-own', 'faqs', 'forgot-password', 'how-to-customize', 'jacket-care', 'login', 'materials-colors',
  'patches-embroidery', 'privacy', 'products', 'profile', 'reset-password', 'returns', 'reviews',
  'shipping', 'signup', 'size-guide', 'terms', 'track-order',
]);
const pathPart = z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).min(2).max(80);
const categoryPath = (value) => String(value || '').trim().toLowerCase();
const fallbackStyle = (category) => {
  if (category === 'bomber-jackets' || category.startsWith('bomber-jackets/')) return 'bomber';
  if (category === 'puffer-jackets' || category.startsWith('puffer-jackets/')) return 'puffer';
  if (category === 'denim-jackets' || category.startsWith('denim-jackets/')) return 'denim';
  return 'varsity';
};
const missingCategories = (error) => error?.code === '42P01' || error?.code === 'PGRST205';
async function ensureCategories() {
  const { data, error } = await db.from('categories').select('path').limit(1);
  if (error) throw error;
  if (data?.length) return;
  const parents = CATEGORY_SEED.filter((row) => !row.parent_path);
  const children = CATEGORY_SEED.filter((row) => row.parent_path);
  const first = await db.from('categories').insert(parents);
  if (first.error) throw first.error;
  const second = await db.from('categories').insert(children);
  if (second.error) throw second.error;
}
async function selectCategories(run) {
  let result = await run(CATEGORY_COLS);
  if (missingCategoryImage(result.error)) {
    result = await run(CATEGORY_COLS_SCHEMA);
    if (!result.error) {
      result = {
        ...result,
        data: Array.isArray(result.data)
          ? result.data.map((row) => withCategoryDefaults(row, { image: false }))
          : withCategoryDefaults(result.data, { image: false }),
      };
    }
  }
  if (missingSchema(result.error)) {
    result = await run(CATEGORY_COLS_BASE);
    if (!result.error) {
      result = {
        ...result,
        data: Array.isArray(result.data)
          ? result.data.map((row) => withCategoryDefaults(row, { schema: false, image: false }))
          : withCategoryDefaults(result.data, { schema: false, image: false }),
      };
    }
  } else if (!result.error) {
    result = {
      ...result,
      data: Array.isArray(result.data)
        ? result.data.map((row) => withCategoryDefaults(row))
        : withCategoryDefaults(result.data),
    };
  }
  return result;
}
async function loadCategories({ includeHidden = false } = {}) {
  await ensureCategories();
  const { data, error } = await selectCategories((cols) => {
    let query = db.from('categories').select(cols).order('sort').order('name');
    if (!includeHidden) query = query.eq('active', true);
    return query;
  });
  if (error) throw error;
  return data || [];
}
async function categoryRecord(path) {
  await ensureCategories();
  const { data, error } = await selectCategories((cols) => db.from('categories').select(cols).eq('path', path).maybeSingle());
  if (error) throw error;
  return data;
}
async function styleForCategory(category) {
  try {
    const row = await categoryRecord(category);
    if (row?.style && CATEGORY_STYLES.includes(row.style)) return row.style;
  } catch (error) {
    if (!missingCategories(error)) throw error;
  }
  return fallbackStyle(category);
}
async function categoryAllowed(category) {
  try {
    const row = await categoryRecord(category);
    return Boolean(row);
  } catch (error) {
    if (missingCategories(error)) return PRODUCT_CATEGORIES.includes(category);
    throw error;
  }
}
const CategoryBody = z.object({
  name: z.string().trim().min(2).max(80),
  slug: pathPart,
  parent_path: z.string().trim().toLowerCase().max(80).optional().default(''),
  short: z.string().trim().max(40).optional().default(''),
  intro: z.string().trim().max(600).optional().default(''),
  content: z.string().max(50000).optional().default(''),
  seo_title: z.string().trim().max(70).optional().default(''),
  seo_description: z.string().trim().max(180).optional().default(''),
  seo_keywords: z.string().trim().max(200).optional().default(''),
  og_title: z.string().trim().max(70).optional().default(''),
  og_description: z.string().trim().max(200).optional().default(''),
  schema_json: z.string().max(8000).optional().default('').refine((value) => {
    const text = value.trim();
    if (!text) return true;
    try {
      const parsed = JSON.parse(text);
      return Boolean(parsed) && typeof parsed === 'object';
    } catch {
      return false;
    }
  }, 'Schema must be valid JSON'),
  image_alt: z.string().trim().max(120).optional().default(''),
  style: z.enum(CATEGORY_STYLES).optional().default('varsity'),
  sort: z.number().int().min(0).max(10000).optional().default(0),
  active: z.boolean().optional().default(true),
});
const CategoryPatch = CategoryBody.partial();
const ProductBody = z.object({
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).min(2).max(80),
  name: z.string().trim().min(2).max(80),
  leather: z.enum(LEATHERS),
  leather_label: z.string().trim().min(2).max(60),
  color_name: z.string().trim().min(2).max(30),
  price: z.number().int().min(1).max(20000),
  compare_at_price: z.number().int().min(1).max(20000).nullable().optional(),
  rating: z.number().min(0).max(5).optional().default(4.5),
  reviews: z.number().int().min(0).max(100000).optional().default(0),
  category: z.string().trim().toLowerCase().min(2).max(80),
  featured: z.boolean().optional().default(false),
  sort: z.number().int().min(0).max(10000).optional().default(0),
  active: z.boolean().optional().default(true),
  sku: z.string().trim().max(40).optional().default(''),
  description: z.string().trim().max(2000).optional().default(''),
  seo_title: z.string().trim().max(70).optional().default(''),
  seo_description: z.string().trim().max(180).optional().default(''),
  seo_keywords: z.string().trim().max(200).optional().default(''),
  image_alt: z.string().trim().max(120).optional().default(''),
  og_title: z.string().trim().max(70).optional().default(''),
  og_description: z.string().trim().max(200).optional().default(''),
  image_alts: z.record(z.string().max(500), z.string().trim().max(120)).optional().default({}),
  schema_json: z.string().max(8000).optional().default('').refine((value) => {
    const text = value.trim();
    if (!text) return true;
    try {
      const parsed = JSON.parse(text);
      return Boolean(parsed) && typeof parsed === 'object';
    } catch {
      return false;
    }
  }, 'Schema must be valid JSON'),
  features: z.string().max(2000).optional().default(''),
  faqs: z.array(z.object({
    q: z.string().trim().min(2).max(160),
    a: z.string().trim().min(2).max(800),
  })).max(12).optional().default([]),
});
const ProductPatch = ProductBody.partial().extend({ images: z.array(z.string().max(500)).max(MAX_PRODUCT_IMAGES).optional() });
registerReviews(app, { db, needDb, needAdmin, dbFail, rowId, notify });
registerBlogs(app, { db, needDb, needAdmin, dbFail, badFields, imageBody, imageTypes: IMAGE_TYPES, imageBucket: IMAGE_BUCKET, publicImageUrl, removeStoredImages });

async function statsBySlug(slugs) {
  let q = approvedRatings(db);
  if (slugs?.length) q = q.in('product_slug', slugs);
  const { data, error } = await q;
  if (error) throw error;
  const totals = {};
  for (const row of data || []) {
    if (!row.product_slug) continue;
    const current = totals[row.product_slug] || { sum: 0, count: 0 };
    current.sum += row.rating;
    current.count += 1;
    totals[row.product_slug] = current;
  }
  return Object.fromEntries(Object.entries(totals).map(([slug, item]) => [
    slug,
    { rating: Math.round((item.sum / item.count) * 10) / 10, reviews: item.count },
  ]));
}

const withReviewStats = (product, stats) => {
  const item = stats[product.slug];
  return { ...product, rating: item?.rating ?? 0, reviews: item?.reviews ?? 0 };
};

app.get('/api/health', async (_req, res) => {
  const c = await checkConnection();
  res.status(c.ok ? 200 : 503).json({ ok: c.ok, db: c.ok, ...(c.ok ? {} : { error: c.error }) });
});

app.get('/api/categories', needDb, async (_req, res) => {
  try {
    res.json({ categories: await loadCategories() });
  } catch (error) {
    if (missingCategories(error)) return res.json({ categories: CATEGORY_SEED });
    return dbFail(res, error, 'Could not load categories');
  }
});

app.get('/api/category', needDb, async (req, res) => {
  const path = categoryPath(req.query.path);
  if (!path) return res.status(400).json({ error: 'Category path is required' });
  try {
    const category = await categoryRecord(path);
    if (!category || !category.active) return res.status(404).json({ error: 'Category not found' });
    res.json({ category });
  } catch (error) {
    if (missingCategories(error)) {
      const category = CATEGORY_SEED.find((row) => row.path === path);
      if (!category) return res.status(404).json({ error: 'Category not found' });
      return res.json({ category });
    }
    return dbFail(res, error, 'Could not load category');
  }
});

app.get('/api/products', needDb, async (req, res) => {
  const { data, error } = await selectProducts(PRODUCT_COLS, (cols) => {
    let q = db.from('products').select(cols).eq('active', true).order('sort');
    if (req.query.style) q = q.eq('style', String(req.query.style));
    if (req.query.category) q = q.eq('category', String(req.query.category));
    if (req.query.featured === '1' || req.query.featured === 'true') q = q.eq('featured', true);
    return q;
  });
  if (error) return dbFail(res, error, 'Could not load products');
  try {
    const stats = await statsBySlug((data || []).map((product) => product.slug));
    res.json({ products: (data || []).map((product) => withReviewStats(product, stats)) });
  } catch (statsError) {
    return dbFail(res, statsError, 'Could not load products');
  }
});

app.get('/api/products/:slug', needDb, async (req, res) => {
  const { data, error } = await selectProducts(PRODUCT_COLS, (cols) => db.from('products')
    .select(cols)
    .eq('slug', String(req.params.slug))
    .eq('active', true)
    .maybeSingle());
  if (error) return dbFail(res, error, 'Could not load product');
  if (!data) return res.status(404).json({ error: 'Product not found' });
  try {
    const stats = await statsBySlug([data.slug]);
    res.json({ product: withReviewStats(data, stats) });
  } catch (statsError) {
    return dbFail(res, statsError, 'Could not load product');
  }
});

const Customer = z.object({
  name: z.string().trim().min(2).max(80),
  phone: z.string().regex(/^\+?[\d\s()-]{7,20}$/),
  email: z.string().email().max(120),
  country: z.string().trim().min(2).max(60),
  city: z.string().trim().min(2).max(60),
  address: z.string().trim().min(5).max(200),
});

const Design = z.object({
  style: z.enum(STYLES), leatherType: z.enum(LEATHERS),
  finish: z.string().max(20), colorName: z.string().max(30),
  color: z.string().regex(/^#[0-9a-f]{6}$/i),
  custom: z.number().optional(), measure: z.number().optional(),
  collar: z.string().max(20), zipper: z.string().max(20), pockets: z.string().max(20), cuffs: z.string().max(20),
  monogram: z.string().max(12), patches: z.array(z.string().max(20)).max(4), size: z.string().max(8),
}).passthrough();

const DesignOrder = z.object({
  customer: Customer,
  design: Design,
  quantity: z.number().int().min(1).max(10),
  payment: z.enum(PAYMENTS),
  notes: z.string().max(1000).optional().default(''),
  ack: z.literal(true),
});

// Varsity designer cart: one line per jacket (the orders table allows 10 per order)
const DesignerOrder = DesignOrder.omit({ design: true, quantity: true }).extend({
  designs: z.array(DesignerItem).min(1).max(10),
  artwork: z.array(Artwork).max(20).optional().default([]), // uploaded pictures; a design points at one by its place in this list
}).refine((o) => o.designs.every((d) => Object.values(d.d).every((pl) => pl.upload?.file === undefined || pl.upload.file < o.artwork.length)), 'Artwork is missing');

const CatalogItem = z.object({
  slug: z.string().trim().min(2).max(80),
  size: z.enum(SIZES),
  quantity: z.number().int().min(1).max(10).optional().default(1),
});
const CatalogOrder = z.object({
  customer: Customer,
  product: z.object({
    slug: z.string().trim().min(2).max(80),
    size: z.enum(SIZES),
  }).optional(),
  items: z.array(CatalogItem).min(1).max(20).optional(),
  quantity: z.number().int().min(1).max(10).optional().default(1),
  payment: z.enum(PAYMENTS),
  notes: z.string().max(1000).optional().default(''),
  ack: z.literal(true),
}).refine((value) => Boolean(value.product || value.items?.length));
const CartBody = z.object({
  items: z.object({
    catalog: z.array(z.object({
      slug: z.string().trim().min(2).max(80),
      size: z.enum(SIZES),
      quantity: z.number().int().min(1).max(10).optional().default(1),
    })).max(30).optional().default([]),
    design: z.array(z.record(z.any())).max(20).optional().default([]),
  }),
});
const ProfilePatch = z.object({
  full_name: z.string().trim().min(2).max(80).optional(),
  phone: z.string().trim().max(30).optional(),
});

app.post('/api/orders', rateLimit({ windowMs: 60_000, limit: 10 }), needDb, async (req, res, next) => {
  if (!req.body?.designs) return next();
  const parsed = DesignerOrder.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Check your details and designs', details: parsed.error.flatten() });
  const o = parsed.data;
  const items = o.designs.map((d) => ({ ...d, quantity: 1, price: designerPrice(d) })); // never trust a client-sent price
  const total = items.reduce((sum, item) => sum + item.price, 0);
  const code = 'ORD-' + randomBytes(4).toString('hex').toUpperCase();
  const user = await readUser(req);
  const { error } = await db.from('orders').insert({
    order_code: code,
    customer: o.customer,
    design: { kind: 'varsity', style: 'varsity', name: items[0].name, items, ...(o.artwork.length ? { artwork: o.artwork } : {}) },
    quantity: items.length,
    total,
    payment: o.payment,
    notes: o.notes,
    kind: 'design',
    size: items.length === 1 ? items[0].size : 'mixed',
    user_id: user?.id || null,
  });
  if (error) return dbFail(res, error, 'Could not save order');
  if (user) {
    try { await ensureProfile(user); } catch (profileError) { console.error(profileError); }
  }
  await notify(
    `New order ${code}`,
    `Order ${code}\nName: ${o.customer.name}\nEmail: ${o.customer.email}\nPhone: ${o.customer.phone}\nPayment: ${o.payment}\nQuantity: ${items.length}\nTotal: $${total}\n\n${o.notes || ''}`.trim(),
  );
  await mailCustomer(
    o.customer.email,
    `Order ${code} received`,
    `Hi ${o.customer.name},\n\nWe received your order ${code}. Total: $${total}. Payment: ${o.payment}.\n\nWe send a design proof before production. Production usually takes 10–12 days after you approve the proof, then shipping takes 3–10 business days.\n\nIf you need to change anything, reply to this email.\n\nSeam & Crest`,
  );
  res.status(201).json({ id: code, total });
}, async (req, res) => {
  const catalog = CatalogOrder.safeParse(req.body);
  const design = DesignOrder.safeParse(req.body);
  if (!catalog.success && !design.success) {
    return res.status(400).json({ error: 'Invalid order', details: (req.body?.product || req.body?.items ? catalog : design).error.flatten() });
  }

  const code = 'ORD-' + randomBytes(4).toString('hex').toUpperCase();
  const user = await readUser(req);

  if (catalog.success) {
    const o = catalog.data;
    const requested = o.items?.length
      ? o.items
      : [{ slug: o.product.slug, size: o.product.size, quantity: o.quantity }];
    let lines;
    try {
      lines = await pricedCatalog(requested);
    } catch (error) {
      if (error.status === 400) return res.status(400).json({ error: 'Unknown product' });
      return dbFail(res, error, 'Could not load product');
    }
    const quantity = lines.reduce((sum, line) => sum + line.quantity, 0);
    if (quantity < 1 || quantity > 50) return res.status(400).json({ error: 'Check the cart quantities' });
    const total = lines.reduce((sum, line) => sum + line.price * line.quantity, 0);
    const first = lines[0];
    const { error } = await db.from('orders').insert({
      order_code: code,
      customer: o.customer,
      design: {
        kind: 'catalog',
        slug: first.slug,
        name: first.name,
        size: first.size,
        price: first.price,
        style: first.style,
        colorName: first.colorName,
        items: lines,
      },
      quantity,
      total,
      payment: o.payment,
      notes: o.notes,
      kind: 'catalog',
      product_slug: first.slug,
      size: lines.length === 1 ? first.size : 'mixed',
      user_id: user?.id || null,
    });
    if (error) return dbFail(res, error, 'Could not save order');
    if (user) {
      try { await ensureProfile(user); } catch (profileError) { console.error(profileError); }
      // Buy now orders a single product independently of the saved cart.
      if (o.items?.length) {
        await db.from('carts').upsert({ user_id: user.id, items: emptyCart(), updated_at: new Date().toISOString() });
      }
    }
    await notify(
      `New order ${code}`,
      `Order ${code}\nName: ${o.customer.name}\nEmail: ${o.customer.email}\nPhone: ${o.customer.phone}\nPayment: ${o.payment}\nQuantity: ${quantity}\nTotal: $${total}\nItems: ${lines.map((line) => `${line.name} (${line.size}) x${line.quantity}`).join(', ')}\n\n${o.notes || ''}`.trim(),
    );
    await mailCustomer(
      o.customer.email,
      `Order ${code} received`,
      `Hi ${o.customer.name},\n\nWe received your order ${code}. Total: $${total}. Payment: ${o.payment}.\n\nWe send a design proof before production. Production usually takes 10–12 days after you approve the proof, then shipping takes 3–10 business days.\n\nIf you need to change anything, reply to this email.\n\nSeam & Crest`,
    );
    return res.status(201).json({ id: code, total });
  }

  const o = design.data;
  const total = unitPrice(o.design) * o.quantity; // never trust a client-sent price
  const { error } = await db.from('orders').insert({
    order_code: code,
    customer: o.customer,
    design: o.design,
    quantity: o.quantity,
    total,
    payment: o.payment,
    notes: o.notes,
    kind: 'design',
    size: o.design.size,
    user_id: user?.id || null,
  });
  if (error) return dbFail(res, error, 'Could not save order');
  if (user) {
    try { await ensureProfile(user); } catch (profileError) { console.error(profileError); }
  }
  await notify(
    `New order ${code}`,
    `Order ${code}\nName: ${o.customer.name}\nEmail: ${o.customer.email}\nPhone: ${o.customer.phone}\nPayment: ${o.payment}\nQuantity: ${o.quantity}\nTotal: $${total}\nSize: ${o.design.size}\n\n${o.notes || ''}`.trim(),
  );
  await mailCustomer(
    o.customer.email,
    `Order ${code} received`,
    `Hi ${o.customer.name},\n\nWe received your order ${code}. Total: $${total}. Payment: ${o.payment}.\n\nWe send a design proof before production. Production usually takes 10–12 days after you approve the proof, then shipping takes 3–10 business days.\n\nIf you need to change anything, reply to this email.\n\nSeam & Crest`,
  );
  res.status(201).json({ id: code, total });
});

app.get('/api/cart', needDb, needUser, async (req, res) => {
  const { data, error } = await db.from('carts').select('items').eq('user_id', req.user.id).maybeSingle();
  if (error) return dbFail(res, error, 'Could not load cart');
  res.json({ items: asCart(data?.items) });
});

app.put('/api/cart', needDb, needUser, async (req, res) => {
  const parsed = CartBody.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Check the cart items' });
  try {
    await ensureProfile(req.user);
    const catalog = parsed.data.items.catalog.length ? await pricedCatalog(parsed.data.items.catalog) : [];
    const items = { catalog, design: parsed.data.items.design };
    const { error } = await db.from('carts').upsert({
      user_id: req.user.id,
      items,
      updated_at: new Date().toISOString(),
    });
    if (error) return dbFail(res, error, 'Could not save cart');
    res.json({ items });
  } catch (error) {
    if (error.status === 400) return res.status(400).json({ error: 'Unknown product' });
    return dbFail(res, error, 'Could not save cart');
  }
});

// Tells the site whether to show Admin or Profile. The admin routes check the owner again themselves.
app.get('/api/account/role', needDb, needUser, (req, res) => res.json({ admin: isOwner(req.user) }));

app.get('/api/account', needDb, needUser, async (req, res) => {
  try {
    const profile = await ensureProfile(req.user);
    // Guest orders are matched by email, so only an address the customer has confirmed counts.
    const email = req.user.email_confirmed_at ? String(req.user.email || '').trim().toLowerCase() : '';
    const mine = `user_id.eq.${req.user.id}`;
    const { data, error } = await db.from('orders')
      .select('order_code,status,created_at,quantity,total,payment,kind,product_slug,size,design,customer,user_id')
      .or(email ? `${mine},customer->>email.ilike."${email.replace(/["\\]/g, '\\$&')}"` : mine)
      .order('created_at', { ascending: false })
      .limit(100);
    if (error) return dbFail(res, error, 'Could not load orders');
    const orders = (data || [])
      .filter((row) => row.user_id === req.user.id || (email && String(row.customer?.email || '').toLowerCase() === email))
      .map((row) => ({
        code: row.order_code,
        status: row.status,
        created_at: row.created_at,
        quantity: row.quantity,
        total: row.total,
        payment: row.payment,
        kind: row.kind,
        product_slug: row.product_slug,
        size: row.size,
        name: row.design?.name || row.product_slug,
        style: row.design?.style,
        items: Array.isArray(row.design?.items) ? row.design.items : [],
        // Not on guest orders: a mistyped email there would show a stranger's address.
        delivery: row.user_id === req.user.id
          ? { name: row.customer?.name, phone: row.customer?.phone, address: row.customer?.address, city: row.customer?.city, country: row.customer?.country }
          : null,
      }));
    res.json({ profile, orders });
  } catch (error) {
    return dbFail(res, error, 'Could not load profile');
  }
});

app.patch('/api/account', needDb, needUser, async (req, res) => {
  const parsed = ProfilePatch.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Check the profile fields' });
  try {
    const profile = await ensureProfile(req.user, parsed.data);
    res.json({ profile });
  } catch (error) {
    return dbFail(res, error, 'Could not save profile');
  }
});

const Enquiry = z.object({
  kind: z.enum(['bulk', 'contact']),
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().max(120),
  phone: z.string().trim().max(30).optional().default(''),
  organization: z.string().trim().max(140).optional().default(''),
  quantity: z.number().int().min(0).max(100000).optional(),
  style: z.string().max(60).optional().default(''),
  deadline: z.string().max(40).optional().default(''),
  topic: z.string().max(60).optional().default(''),
  message: z.string().trim().min(5).max(2000),
});

app.post('/api/enquiries', rateLimit({ windowMs: 60_000, limit: 5 }), needDb, async (req, res) => {
  const p = Enquiry.safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: 'Please check the form fields', details: p.error.flatten() });
  const { kind, ...payload } = p.data;
  const { error } = await db.from('enquiries').insert({ kind, email: payload.email, payload });
  if (error) return dbFail(res, error, 'Could not save your message');
  await notify(
    kind === 'bulk' ? `Bulk quote from ${payload.name}` : `Enquiry from ${payload.name}`,
    `Kind: ${kind}\nName: ${payload.name}\nEmail: ${payload.email}\nPhone: ${payload.phone || '—'}\nTopic: ${payload.topic || '—'}\nOrganization: ${payload.organization || '—'}\nQuantity: ${payload.quantity || '—'}\nStyle: ${payload.style || '—'}\nDeadline: ${payload.deadline || '—'}\n\n${payload.message}`,
  );
  await mailCustomer(
    payload.email,
    kind === 'bulk' ? 'We received your bulk quote request' : 'We received your message',
    `Hi ${payload.name},\n\nThanks for writing to Seam & Crest. We received your message and will reply within one business day.\n\nSeam & Crest`,
  );
  res.status(201).json({ ok: true });
});

const Newsletter = z.object({
  email: z.string().trim().email().max(120),
});

app.post('/api/newsletter', rateLimit({ windowMs: 60_000, limit: 8 }), needDb, async (req, res) => {
  const p = Newsletter.safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: 'Enter a valid email address.' });
  const email = p.data.email.toLowerCase();
  const { error } = await db.from('newsletter_signups').upsert(
    { email, offer: 'first-order-10' },
    { onConflict: 'email', ignoreDuplicates: true },
  );
  if (error) return dbFail(res, error, 'Could not save your email. Write to seamandcrest@gmail.com and we will send the offer.');
  await notify('New newsletter signup', `Email: ${email}`);
  await mailCustomer(
    email,
    'Your Seam & Crest email is saved',
    'Thanks for joining the Seam & Crest list. We saved your email for the first-order offer.\n\nIf you did not ask for this, reply to this email and we will remove it.\n\nSeam & Crest',
  );
  res.status(201).json({ ok: true });
});

// Public tracking: requires both the order code and the email it was placed with.
app.get('/api/orders/track', rateLimit({ windowMs: 60_000, limit: 20 }), needDb, async (req, res) => {
  const code = String(req.query.code || '').trim().toUpperCase();
  const email = String(req.query.email || '').trim().toLowerCase();
  if (!/^ORD-[0-9A-F]{8}$/.test(code) || !email) return res.status(400).json({ error: 'Order number and email are required' });
  const { data, error } = await db.from('orders')
    .select('order_code,status,created_at,quantity,total,customer,kind,product_slug,size')
    .eq('order_code', code).maybeSingle();
  if (error) return dbFail(res, error, 'Tracking is unavailable');
  if (!data || String(data.customer?.email || '').toLowerCase() !== email) {
    return res.status(404).json({ error: 'No order found with that number and email' });
  }
  res.json({
    order: {
      code: data.order_code,
      status: data.status,
      created_at: data.created_at,
      quantity: data.quantity,
      total: data.total,
      kind: data.kind,
      product_slug: data.product_slug,
      size: data.size,
    },
  });
});

// Owner view: Authorization: Bearer <supabase access token> for an email in ADMIN_EMAILS
app.get('/api/admin/summary', needDb, needAdmin, async (_req, res) => {
  const count = (table, filter = (q) => q) => filter(db.from(table).select('id', { count: 'exact', head: true }));
  const orders = { total: 0, sales: 0, byStatus: Object.fromEntries(STATUSES.map((status) => [status, 0])) };
  for (let from = 0; ; from += 1000) { // Supabase returns at most 1000 rows per request
    const { data, error } = await db.from('orders').select('status,total').order('id').range(from, from + 999);
    if (error) return dbFail(res, error, 'Could not load the summary');
    for (const row of data) {
      orders.total += 1;
      orders.byStatus[row.status] = (orders.byStatus[row.status] || 0) + 1;
      if (row.status !== 'cancelled') orders.sales += Number(row.total);
    }
    if (data.length < 1000) break;
  }
  const results = await Promise.all([
    count('products'),
    count('products', (q) => q.eq('active', true)),
    count('enquiries', (q) => q.eq('status', 'new')),
    count('newsletter_signups'),
    count('reviews'),
  ]);
  const failed = results.find((result) => result.error);
  if (failed) return dbFail(res, failed.error, 'Could not load the summary');
  const [products, visibleProducts, newEnquiries, newsletter, reviews] = results.map((result) => result.count || 0);
  res.json({ orders, products, visibleProducts, newEnquiries, newsletter, reviews });
});

// The list leaves out the full design; GET /api/orders/:code has it.
app.get('/api/orders', needDb, needAdmin, async (req, res) => {
  let query = db.from('orders').select('id,order_code,status,created_at,customer,quantity,total,payment,kind,size,name:design->>name,style:design->>style', { count: 'exact' });
  if (STATUSES.includes(req.query.status)) query = query.eq('status', req.query.status);
  const q = searchText(req.query.q);
  if (q) query = query.or(['order_code', 'customer->>name', 'customer->>email', 'customer->>phone', 'customer->>city'].map((col) => `${col}.ilike."%${q}%"`).join(','));
  return listRows(req, res, query, 'orders', 'Could not load orders');
});

app.get('/api/orders/:code', needDb, needAdmin, async (req, res) => {
  const { data, error } = await db.from('orders').select('*').eq('order_code', String(req.params.code).toUpperCase()).maybeSingle();
  if (error) return dbFail(res, error, 'Could not load the order');
  if (!data) return res.status(404).json({ error: 'Order not found' });
  res.json({ order: data });
});

app.patch('/api/orders/:code', needDb, needAdmin, async (req, res) => {
  const code = String(req.params.code || '').trim().toUpperCase();
  const status = String(req.body?.status || '');
  if (!/^ORD-[0-9A-F]{8}$/.test(code) || !STATUSES.includes(status)) {
    return res.status(400).json({ error: 'Order code and a valid status are required' });
  }
  const { data, error } = await db.from('orders').update({ status }).eq('order_code', code).select('order_code,status').maybeSingle();
  if (error?.code === '23514') return res.status(503).json({ error: 'Cancelling needs one database update. Run supabase/admin.sql in the Supabase SQL editor.' });
  if (error) return dbFail(res, error, 'Could not update order');
  if (!data) return res.status(404).json({ error: 'Order not found' });
  res.json({ order: data });
});

app.get('/api/enquiries', needDb, needAdmin, async (req, res) => {
  let query = db.from('enquiries').select('*', { count: 'exact' });
  if (ENQUIRY_STATUSES.includes(req.query.status)) query = query.eq('status', req.query.status);
  const q = searchText(req.query.q);
  if (q) query = query.or(['email', 'payload->>name', 'payload->>organization', 'payload->>message'].map((col) => `${col}.ilike."%${q}%"`).join(','));
  return listRows(req, res, query, 'enquiries', 'Could not load enquiries');
});

app.patch('/api/enquiries/:id', needDb, needAdmin, async (req, res) => {
  const id = rowId(req.params.id);
  const status = String(req.body?.status || '');
  if (!id || !ENQUIRY_STATUSES.includes(status)) return res.status(400).json({ error: 'A valid enquiry status is required' });
  const { data, error } = await db.from('enquiries').update({ status }).eq('id', id).select('id,status').maybeSingle();
  if (error) return dbFail(res, error, 'Could not update the enquiry');
  if (!data) return res.status(404).json({ error: 'Enquiry not found' });
  res.json({ enquiry: data });
});

app.delete('/api/enquiries/:id', needDb, needAdmin, async (req, res) => {
  const { data, error } = await db.from('enquiries').delete().eq('id', rowId(req.params.id)).select('id').maybeSingle();
  if (error) return dbFail(res, error, 'Could not delete the enquiry');
  if (!data) return res.status(404).json({ error: 'Enquiry not found' });
  res.json({ ok: true });
});

app.get('/api/newsletter', needDb, needAdmin, async (req, res) => {
  let query = db.from('newsletter_signups').select('id,email,offer,created_at', { count: 'exact' });
  const q = searchText(req.query.q);
  if (q) query = query.ilike('email', `%${q}%`);
  return listRows(req, res, query, 'signups', 'Could not load newsletter signups');
});

app.delete('/api/newsletter/:id', needDb, needAdmin, async (req, res) => {
  const { data, error } = await db.from('newsletter_signups').delete().eq('id', rowId(req.params.id)).select('id').maybeSingle();
  if (error) return dbFail(res, error, 'Could not remove the email');
  if (!data) return res.status(404).json({ error: 'Email not found' });
  res.json({ ok: true });
});

app.get('/api/admin/products', needDb, needAdmin, async (_req, res) => {
  const { data, error } = await selectProducts(ADMIN_PRODUCT_COLS, (cols) => db.from('products').select(cols).order('sort').order('name'));
  if (error) return dbFail(res, error, 'Could not load products');
  res.json({ products: data });
});

app.post('/api/admin/products', needDb, needAdmin, async (req, res) => {
  const parsed = ProductBody.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: badFields(parsed, 'product'), details: parsed.error.flatten() });
  if (!discountOk(parsed.data)) return res.status(400).json({ error: 'The discounted price must be lower than the price' });
  if (!(await categoryAllowed(parsed.data.category))) return res.status(400).json({ error: 'Choose a category that exists in the store' });
  const row = { ...parsed.data, faqs: asFaqs(parsed.data.faqs), style: await styleForCategory(parsed.data.category) };
  const { data, error } = await selectProducts(ADMIN_PRODUCT_COLS, (cols) => db.from('products').insert(row).select(cols).maybeSingle());
  if (error?.code === '23505') return res.status(409).json({ error: 'That product slug already exists' });
  if (missingFaqs(error)) return res.status(503).json({ error: 'FAQ storage is not set up yet. Run the product FAQ SQL, then save again.' });
  if (error) return dbFail(res, error, 'Could not add product');
  res.status(201).json({ product: data });
});

app.patch('/api/admin/products/:slug', needDb, needAdmin, async (req, res) => {
  const slug = String(req.params.slug || '').trim().toLowerCase();
  const parsed = ProductPatch.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: badFields(parsed, 'product') });
  const patch = { ...parsed.data };
  if (!discountOk(patch)) return res.status(400).json({ error: 'The discounted price must be lower than the price' });
  if (patch.category) {
    if (!(await categoryAllowed(patch.category))) return res.status(400).json({ error: 'Choose a category that exists in the store' });
    patch.style = await styleForCategory(patch.category);
  }
  if (!Object.keys(patch).length) return res.status(400).json({ error: 'No product changes sent' });
  if (patch.images || patch.image_alts) {
    const { data: current, error: loadError } = await db.from('products').select('images,image_alts').eq('slug', slug).maybeSingle();
    if (loadError) return dbFail(res, loadError, 'Could not update product');
    if (patch.images && JSON.stringify([...patch.images].sort()) !== JSON.stringify(asImages(current?.images).sort())) {
      return res.status(409).json({ error: 'The images changed. Refresh and try again.' });
    }
    if (patch.image_alts) patch.image_alts = cleanAlts(patch.image_alts, current?.images);
    if (patch.image_alts && !patch.image_alt) {
      const first = asImages(current?.images)[0];
      if (first) patch.image_alt = patch.image_alts[first] || '';
    }
  }
  if (patch.faqs) patch.faqs = asFaqs(patch.faqs);
  const { data, error } = await selectProducts(ADMIN_PRODUCT_COLS, (cols) => db.from('products').update(patch).eq('slug', slug).select(cols).maybeSingle());
  if (error?.code === '23505') return res.status(409).json({ error: 'That product slug already exists' });
  if (missingFaqs(error)) return res.status(503).json({ error: 'FAQ storage is not set up yet. Run the product FAQ SQL, then save again.' });
  if (error) return dbFail(res, error, 'Could not update product');
  if (!data) return res.status(404).json({ error: 'Product not found' });
  if (data.slug !== slug) {
    const moved = await db.from('reviews').update({ product_slug: data.slug }).eq('product_slug', slug);
    if (moved.error) {
      await db.from('products').update({ slug }).eq('slug', data.slug);
      return dbFail(res, moved.error, 'Could not move the reviews to the new slug, so the slug was not changed');
    }
  }
  res.json({ product: data });
});

app.delete('/api/admin/products/:slug', needDb, needAdmin, async (req, res) => {
  const slug = String(req.params.slug || '').trim().toLowerCase();
  if (!slug) return res.status(400).json({ error: 'Product slug is required' });
  const { data: existing, error: loadError } = await db.from('products').select('slug,images').eq('slug', slug).maybeSingle();
  if (loadError) return dbFail(res, loadError, 'Could not delete product');
  if (!existing) return res.status(404).json({ error: 'Product not found' });
  const { data, error } = await db.from('products').delete().eq('slug', slug).select('slug').maybeSingle();
  if (error) return dbFail(res, error, 'Could not delete product');
  if (!data) return res.status(404).json({ error: 'Product not found' });
  await removeStoredImages(existing.images);
  // The rest of the slug's folder stays: a product whose slug was changed can still have its pictures there.
  res.json({ ok: true, slug: data.slug });
});

app.post('/api/admin/products/:slug/images', needDb, needAdmin, imageBody, async (req, res) => {
  const slug = String(req.params.slug || '').trim().toLowerCase();
  const type = String(req.get('content-type') || '').split(';')[0].trim().toLowerCase();
  const ext = IMAGE_TYPES[type];
  if (!slug || !ext) return res.status(400).json({ error: 'Use a JPG, PNG, or WebP image' });
  if (!Buffer.isBuffer(req.body) || !req.body.length) return res.status(400).json({ error: 'Choose an image file' });
  const { data: product, error: loadError } = await db.from('products').select('slug,images').eq('slug', slug).maybeSingle();
  if (loadError) return dbFail(res, loadError, 'Could not load product');
  if (!product) return res.status(404).json({ error: 'Product not found' });
  const images = asImages(product.images);
  if (images.length >= MAX_PRODUCT_IMAGES) return res.status(400).json({ error: 'A product can have up to 8 images' });
  const path = `${slug}/${Date.now()}-${randomBytes(4).toString('hex')}.${ext}`;
  const uploaded = await db.storage.from(IMAGE_BUCKET).upload(path, req.body, { contentType: type, upsert: false });
  if (uploaded.error) {
    console.error(uploaded.error);
    return res.status(500).json({ error: 'Could not upload image' });
  }
  const url = publicImageUrl(path);
  const next = [...images, url];
  const { data, error } = await selectProducts(ADMIN_PRODUCT_COLS, (cols) => db.from('products').update({ images: next }).eq('slug', slug).select(cols).maybeSingle());
  if (error) {
    await db.storage.from(IMAGE_BUCKET).remove([path]);
    return dbFail(res, error, 'Could not save image');
  }
  res.status(201).json({ product: data, url });
});

app.delete('/api/admin/products/:slug/images', needDb, needAdmin, async (req, res) => {
  const slug = String(req.params.slug || '').trim().toLowerCase();
  const url = String(req.body?.url || '').trim();
  if (!slug || !url) return res.status(400).json({ error: 'Product slug and image URL are required' });
  const { data: product, error: loadError } = await db.from('products').select('slug,images,image_alts').eq('slug', slug).maybeSingle();
  if (loadError) return dbFail(res, loadError, 'Could not load product');
  if (!product) return res.status(404).json({ error: 'Product not found' });
  const images = asImages(product.images);
  if (!images.includes(url)) return res.status(404).json({ error: 'Image not found' });
  const next = images.filter((item) => item !== url);
  const alts = { ...asAlts(product.image_alts) };
  delete alts[url];
  const { data, error } = await selectProducts(ADMIN_PRODUCT_COLS, (cols) => db.from('products').update({ images: next, image_alts: alts, image_alt: alts[next[0]] || '' }).eq('slug', slug).select(cols).maybeSingle());
  if (error) return dbFail(res, error, 'Could not remove image');
  await removeStoredImages([url]);
  res.json({ product: data });
});

const categoryImageFolder = (path) => `categories/${String(path || '').replace(/\//g, '--')}`;

app.post('/api/admin/categories/image', needDb, needAdmin, imageBody, async (req, res) => {
  const path = categoryPath(req.query.path);
  const type = String(req.get('content-type') || '').split(';')[0].trim().toLowerCase();
  const ext = IMAGE_TYPES[type];
  if (!path) return res.status(400).json({ error: 'Category path is required' });
  if (!ext) return res.status(400).json({ error: 'Use a JPG, PNG, or WebP image' });
  if (!Buffer.isBuffer(req.body) || !req.body.length) return res.status(400).json({ error: 'Choose an image file' });
  try {
    const category = await categoryRecord(path);
    if (!category) return res.status(404).json({ error: 'Category not found' });
    const filePath = `${categoryImageFolder(path)}/${Date.now()}-${randomBytes(4).toString('hex')}.${ext}`;
    const uploaded = await db.storage.from(IMAGE_BUCKET).upload(filePath, req.body, { contentType: type, upsert: false });
    if (uploaded.error) {
      console.error(uploaded.error);
      return res.status(500).json({ error: 'Could not upload image' });
    }
    const url = publicImageUrl(filePath);
    const { data, error } = await selectCategories((cols) => db.from('categories').update({
      image: url,
      updated_at: new Date().toISOString(),
    }).eq('path', path).select(cols).maybeSingle());
    if (missingCategoryImage(error) || (data && !Object.prototype.hasOwnProperty.call(data, 'image'))) {
      await db.storage.from(IMAGE_BUCKET).remove([filePath]);
      return res.status(503).json({ error: 'Category image storage is not set up yet. Run the category image SQL, then try again.' });
    }
    if (error) {
      await db.storage.from(IMAGE_BUCKET).remove([filePath]);
      return dbFail(res, error, 'Could not save image');
    }
    if (category.image && category.image !== url) await removeStoredImages([category.image]);
    res.status(201).json({ category: data, url });
  } catch (error) {
    return dbFail(res, error, 'Could not upload image');
  }
});

app.delete('/api/admin/categories/image', needDb, needAdmin, async (req, res) => {
  const path = categoryPath(req.query.path || req.body?.path);
  if (!path) return res.status(400).json({ error: 'Category path is required' });
  try {
    const category = await categoryRecord(path);
    if (!category) return res.status(404).json({ error: 'Category not found' });
    const { data, error } = await selectCategories((cols) => db.from('categories').update({
      image: '',
      image_alt: '',
      updated_at: new Date().toISOString(),
    }).eq('path', path).select(cols).maybeSingle());
    if (missingCategoryImage(error)) {
      return res.status(503).json({ error: 'Category image storage is not set up yet. Run the category image SQL, then try again.' });
    }
    if (error) return dbFail(res, error, 'Could not remove image');
    if (category.image) await removeStoredImages([category.image]);
    res.json({ category: data });
  } catch (error) {
    return dbFail(res, error, 'Could not remove image');
  }
});

app.get('/api/admin/categories', needDb, needAdmin, async (_req, res) => {
  try {
    res.json({ categories: await loadCategories({ includeHidden: true }) });
  } catch (error) {
    return dbFail(res, error, 'Could not load categories');
  }
});

app.post('/api/admin/categories', needDb, needAdmin, async (req, res) => {
  const parsed = CategoryBody.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: badFields(parsed, 'category'), details: parsed.error.flatten() });
  const parent = parsed.data.parent_path || '';
  const path = parent ? `${parent}/${parsed.data.slug}` : parsed.data.slug;
  if (!parent && RESERVED_PATHS.has(parsed.data.slug)) return res.status(400).json({ error: 'That URL is already used by another page' });
  if (parent) {
    if (parent.includes('/')) return res.status(400).json({ error: 'A category can only sit under a top-level category' });
    try {
      const owner = await categoryRecord(parent);
      if (!owner) return res.status(400).json({ error: 'Choose a parent category that exists' });
    } catch (error) {
      return dbFail(res, error, 'Could not add category');
    }
  }
  const row = {
    ...parsed.data,
    path,
    parent_path: parent || null,
    short: parsed.data.short || parsed.data.name,
    content: sanitizeCategoryHtml(parsed.data.content),
    updated_at: new Date().toISOString(),
  };
  try {
    await ensureCategories();
    let { data, error } = await selectCategories((cols) => db.from('categories').insert(row).select(cols).maybeSingle());
    if (missingCategoryImage(error) || missingColumn(error, 'image_alt')) {
      const { image_alt, ...withoutImage } = row;
      ({ data, error } = await selectCategories((cols) => db.from('categories').insert(withoutImage).select(cols).maybeSingle()));
    }
    if (error?.code === '23505') return res.status(409).json({ error: 'That category URL already exists' });
    if (error) return dbFail(res, error, 'Could not add category');
    res.status(201).json({ category: data });
  } catch (error) {
    return dbFail(res, error, 'Could not add category');
  }
});

app.patch('/api/admin/categories', needDb, needAdmin, async (req, res) => {
  const path = categoryPath(req.body?.path);
  if (!path) return res.status(400).json({ error: 'Category path is required' });
  const parsed = CategoryPatch.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: badFields(parsed, 'category') });
  const patch = { ...parsed.data };
  delete patch.slug;
  delete patch.parent_path;
  if (!Object.keys(patch).length) return res.status(400).json({ error: 'No category changes sent' });
  if (patch.short === '') patch.short = patch.name || undefined;
  if (patch.content !== undefined) patch.content = sanitizeCategoryHtml(patch.content);
  patch.updated_at = new Date().toISOString();
  try {
    await ensureCategories();
    let { data, error } = await selectCategories((cols) => db.from('categories').update(patch).eq('path', path).select(cols).maybeSingle());
    if ((missingCategoryImage(error) || missingColumn(error, 'image_alt')) && patch.image_alt !== undefined) {
      delete patch.image_alt;
      if (!Object.keys(patch).filter((key) => key !== 'updated_at').length) {
        return res.status(503).json({ error: 'Category image storage is not set up yet. Run the category image SQL, then save again.' });
      }
      ({ data, error } = await selectCategories((cols) => db.from('categories').update(patch).eq('path', path).select(cols).maybeSingle()));
    }
    if (error) return dbFail(res, error, 'Could not update category');
    if (!data) return res.status(404).json({ error: 'Category not found' });
    res.json({ category: data });
  } catch (error) {
    return dbFail(res, error, 'Could not update category');
  }
});

app.delete('/api/admin/categories', needDb, needAdmin, async (req, res) => {
  const path = categoryPath(req.query.path || req.body?.path);
  if (!path) return res.status(400).json({ error: 'Category path is required' });
  try {
    await ensureCategories();
    const current = await categoryRecord(path);
    if (!current) return res.status(404).json({ error: 'Category not found' });
    const children = await db.from('categories').select('path', { count: 'exact', head: true }).eq('parent_path', path);
    if (children.error) return dbFail(res, children.error, 'Could not delete category');
    if (children.count) return res.status(409).json({ error: 'Delete or move the categories inside this one first' });
    const products = await db.from('products').select('slug', { count: 'exact', head: true }).eq('category', path);
    if (products.error) return dbFail(res, products.error, 'Could not delete category');
    if (products.count) return res.status(409).json({ error: 'Move or delete the products in this category first' });
    const { data, error } = await db.from('categories').delete().eq('path', path).select('path').maybeSingle();
    if (error) return dbFail(res, error, 'Could not delete category');
    if (!data) return res.status(404).json({ error: 'Category not found' });
    if (current.image) await removeStoredImages([current.image]);
    res.json({ ok: true, path: data.path });
  } catch (error) {
    return dbFail(res, error, 'Could not delete category');
  }
});

app.listen(PORT, async () => {
  console.log(`API listening on port ${PORT}`);
  const c = await checkConnection();
  console.log(c.ok ? 'Supabase: connected' : `Supabase: ${c.error}`);
  console.log(mailConfigured() ? 'Notify mail: on' : 'Notify mail: off');
});
