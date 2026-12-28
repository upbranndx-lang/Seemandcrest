import { randomBytes } from 'node:crypto';
import { z } from 'zod';
import { BLOG_SEED } from './blog-seed.js';

const BLOG_COLS = 'slug,title,excerpt,image,image_alt,featured,published,sort,sections,links,seo_title,seo_description,created_at,updated_at';
const slugPart = z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).min(2).max(80);
const pair = z.union([
  z.tuple([z.string().trim().max(120), z.string().trim().max(1200)]),
  z.object({ title: z.string().trim().max(120).optional(), text: z.string().trim().max(1200).optional(), label: z.string().trim().max(80).optional(), href: z.string().trim().max(200).optional() }),
]);
const BlogBody = z.object({
  slug: slugPart,
  title: z.string().trim().min(2).max(120),
  excerpt: z.string().trim().max(400).optional().default(''),
  image: z.string().trim().max(500).optional().default(''),
  image_alt: z.string().trim().max(120).optional().default(''),
  featured: z.boolean().optional().default(false),
  published: z.boolean().optional().default(true),
  sort: z.coerce.number().int().min(0).max(10000).optional().default(0),
  sections: z.array(pair).max(20).optional().default([]),
  links: z.array(pair).max(8).optional().default([]),
  seo_title: z.string().trim().max(70).optional().default(''),
  seo_description: z.string().trim().max(180).optional().default(''),
});
const BlogPatch = BlogBody.omit({ slug: true }).partial();

const missingBlogs = (error) => error?.code === '42P01' || error?.code === 'PGRST205';
const asPairs = (value, left, right) => (Array.isArray(value) ? value : [])
  .map((item) => (Array.isArray(item) ? [String(item[0] || '').trim(), String(item[1] || '').trim()] : [String(item?.[left] || '').trim(), String(item?.[right] || '').trim()]))
  .filter(([a, b]) => a || b);

function publicBlog(row) {
  if (!row) return null;
  return {
    slug: row.slug,
    title: row.title,
    excerpt: row.excerpt || '',
    image: row.image || '',
    imageAlt: row.image_alt || row.imageAlt || '',
    image_alt: row.image_alt || row.imageAlt || '',
    featured: Boolean(row.featured),
    published: row.published !== false,
    sort: Number(row.sort) || 0,
    sections: asPairs(row.sections, 'title', 'text'),
    links: asPairs(row.links, 'label', 'href'),
    seo_title: row.seo_title || '',
    seo_description: row.seo_description || '',
  };
}

function rowFromBody(data) {
  return {
    ...data,
    sections: asPairs(data.sections, 'title', 'text'),
    links: asPairs(data.links, 'label', 'href'),
    updated_at: new Date().toISOString(),
  };
}

export function registerBlogs(app, { db, needDb, needAdmin, dbFail, badFields, imageBody, imageTypes, imageBucket, publicImageUrl, removeStoredImages }) {
  async function ensureBlogs() {
    const { data, error } = await db.from('blogs').select('slug').limit(1);
    if (error) throw error;
    if (data?.length) return;
    const inserted = await db.from('blogs').insert(BLOG_SEED.map((row) => ({ ...row, seo_title: '', seo_description: '' })));
    if (inserted.error) throw inserted.error;
  }

  async function loadBlogs({ includeHidden = false } = {}) {
    await ensureBlogs();
    let query = db.from('blogs').select(BLOG_COLS).order('sort', { ascending: true }).order('title', { ascending: true });
    if (!includeHidden) query = query.eq('published', true);
    const { data, error } = await query;
    if (error) throw error;
    return (data || []).map(publicBlog);
  }

  async function blogRecord(slug) {
    await ensureBlogs();
    const { data, error } = await db.from('blogs').select(BLOG_COLS).eq('slug', slug).maybeSingle();
    if (error) throw error;
    return publicBlog(data);
  }

  async function clearOtherFeatured(slug) {
    const { error } = await db.from('blogs').update({ featured: false, updated_at: new Date().toISOString() }).neq('slug', slug).eq('featured', true);
    if (error) throw error;
  }

  app.get('/api/blogs', needDb, async (_req, res) => {
    try {
      res.json({ blogs: await loadBlogs() });
    } catch (error) {
      if (missingBlogs(error)) return res.json({ blogs: BLOG_SEED.map(publicBlog) });
      return dbFail(res, error, 'Could not load blogs');
    }
  });

  app.get('/api/blog', needDb, async (req, res) => {
    const slug = String(req.query.slug || '').trim().toLowerCase();
    if (!slug) return res.status(400).json({ error: 'Blog slug is required' });
    try {
      const blog = await blogRecord(slug);
      if (!blog || !blog.published) return res.status(404).json({ error: 'Blog not found' });
      res.json({ blog });
    } catch (error) {
      if (missingBlogs(error)) {
        const blog = BLOG_SEED.map(publicBlog).find((row) => row.slug === slug);
        if (!blog) return res.status(404).json({ error: 'Blog not found' });
        return res.json({ blog });
      }
      return dbFail(res, error, 'Could not load blog');
    }
  });

  app.get('/api/admin/blogs', needDb, needAdmin, async (_req, res) => {
    try {
      res.json({ blogs: await loadBlogs({ includeHidden: true }) });
    } catch (error) {
      if (missingBlogs(error)) return res.status(503).json({ error: 'Blog storage is not set up yet. Run supabase/blogs.sql in the Supabase SQL editor.' });
      return dbFail(res, error, 'Could not load blogs');
    }
  });

  app.post('/api/admin/blogs', needDb, needAdmin, async (req, res) => {
    const parsed = BlogBody.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: badFields(parsed, 'blog'), details: parsed.error.flatten() });
    try {
      await ensureBlogs();
      const row = rowFromBody(parsed.data);
      const { data, error } = await db.from('blogs').insert(row).select(BLOG_COLS).maybeSingle();
      if (error?.code === '23505') return res.status(409).json({ error: 'That blog URL already exists' });
      if (error) return dbFail(res, error, 'Could not add blog');
      if (row.featured) await clearOtherFeatured(row.slug);
      res.status(201).json({ blog: publicBlog(data) });
    } catch (error) {
      if (missingBlogs(error)) return res.status(503).json({ error: 'Blog storage is not set up yet. Run supabase/blogs.sql in the Supabase SQL editor.' });
      return dbFail(res, error, 'Could not add blog');
    }
  });

  app.patch('/api/admin/blogs', needDb, needAdmin, async (req, res) => {
    const slug = String(req.body?.slug || '').trim().toLowerCase();
    if (!slug) return res.status(400).json({ error: 'Blog slug is required' });
    const parsed = BlogPatch.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: badFields(parsed, 'blog') });
    const patch = { ...parsed.data };
    if (!Object.keys(patch).length) return res.status(400).json({ error: 'No blog changes sent' });
    if (patch.sections) patch.sections = asPairs(patch.sections, 'title', 'text');
    if (patch.links) patch.links = asPairs(patch.links, 'label', 'href');
    patch.updated_at = new Date().toISOString();
    try {
      await ensureBlogs();
      const { data, error } = await db.from('blogs').update(patch).eq('slug', slug).select(BLOG_COLS).maybeSingle();
      if (error) return dbFail(res, error, 'Could not update blog');
      if (!data) return res.status(404).json({ error: 'Blog not found' });
      if (patch.featured) await clearOtherFeatured(slug);
      res.json({ blog: publicBlog(data) });
    } catch (error) {
      if (missingBlogs(error)) return res.status(503).json({ error: 'Blog storage is not set up yet. Run supabase/blogs.sql in the Supabase SQL editor.' });
      return dbFail(res, error, 'Could not update blog');
    }
  });

  app.delete('/api/admin/blogs', needDb, needAdmin, async (req, res) => {
    const slug = String(req.query.slug || req.body?.slug || '').trim().toLowerCase();
    if (!slug) return res.status(400).json({ error: 'Blog slug is required' });
    try {
      await ensureBlogs();
      const current = await blogRecord(slug);
      if (!current) return res.status(404).json({ error: 'Blog not found' });
      const { data, error } = await db.from('blogs').delete().eq('slug', slug).select('slug').maybeSingle();
      if (error) return dbFail(res, error, 'Could not delete blog');
      if (!data) return res.status(404).json({ error: 'Blog not found' });
      if (current.image) await removeStoredImages([current.image]);
      res.json({ ok: true, slug: data.slug });
    } catch (error) {
      if (missingBlogs(error)) return res.status(503).json({ error: 'Blog storage is not set up yet. Run supabase/blogs.sql in the Supabase SQL editor.' });
      return dbFail(res, error, 'Could not delete blog');
    }
  });

  app.post('/api/admin/blogs/image', needDb, needAdmin, imageBody, async (req, res) => {
    const slug = String(req.query.slug || '').trim().toLowerCase();
    const type = String(req.get('content-type') || '').split(';')[0].trim().toLowerCase();
    const ext = imageTypes[type];
    if (!slug) return res.status(400).json({ error: 'Blog slug is required' });
    if (!ext) return res.status(400).json({ error: 'Use a JPG, PNG, or WebP image' });
    if (!Buffer.isBuffer(req.body) || !req.body.length) return res.status(400).json({ error: 'Choose an image file' });
    try {
      const blog = await blogRecord(slug);
      if (!blog) return res.status(404).json({ error: 'Blog not found' });
      const filePath = `blogs/${slug}/${Date.now()}-${randomBytes(4).toString('hex')}.${ext}`;
      const uploaded = await db.storage.from(imageBucket).upload(filePath, req.body, { contentType: type, upsert: false });
      if (uploaded.error) {
        console.error(uploaded.error);
        return res.status(500).json({ error: 'Could not upload image' });
      }
      const url = publicImageUrl(filePath);
      const { data, error } = await db.from('blogs').update({ image: url, updated_at: new Date().toISOString() }).eq('slug', slug).select(BLOG_COLS).maybeSingle();
      if (error) {
        await db.storage.from(imageBucket).remove([filePath]);
        return dbFail(res, error, 'Could not save image');
      }
      if (blog.image && blog.image !== url) await removeStoredImages([blog.image]);
      res.status(201).json({ blog: publicBlog(data), url });
    } catch (error) {
      if (missingBlogs(error)) return res.status(503).json({ error: 'Blog storage is not set up yet. Run supabase/blogs.sql in the Supabase SQL editor.' });
      return dbFail(res, error, 'Could not upload image');
    }
  });

  app.delete('/api/admin/blogs/image', needDb, needAdmin, async (req, res) => {
    const slug = String(req.query.slug || req.body?.slug || '').trim().toLowerCase();
    if (!slug) return res.status(400).json({ error: 'Blog slug is required' });
    try {
      const blog = await blogRecord(slug);
      if (!blog) return res.status(404).json({ error: 'Blog not found' });
      const { data, error } = await db.from('blogs').update({ image: '', updated_at: new Date().toISOString() }).eq('slug', slug).select(BLOG_COLS).maybeSingle();
      if (error) return dbFail(res, error, 'Could not remove image');
      if (blog.image) await removeStoredImages([blog.image]);
      res.json({ blog: publicBlog(data) });
    } catch (error) {
      if (missingBlogs(error)) return res.status(503).json({ error: 'Blog storage is not set up yet. Run supabase/blogs.sql in the Supabase SQL editor.' });
      return dbFail(res, error, 'Could not remove image');
    }
  });
}
