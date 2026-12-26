import { randomUUID } from 'node:crypto';
import rateLimit from 'express-rate-limit';
import multer from 'multer';
import sharp from 'sharp';
import { z } from 'zod';

const BUCKET = 'review-photos';
const MAX_BYTES = 3 * 1024 * 1024;
const FORMATS = { 'image/jpeg': 'jpeg', 'image/png': 'png', 'image/webp': 'webp' };
const PUBLIC = 'id,slug,name,initials,country,rating,quote,product_slug,product_name,created_at';
const ADMIN = `${PUBLIC},active,email,moderated_at,image_path`;
const submission = z.object({
  product_slug: z.string().trim().min(1).max(80),
  name: z.string().trim().min(2).max(60),
  email: z.string().trim().email().max(120),
  country: z.string().trim().max(60).optional().default(''),
  rating: z.union([z.number(), z.string().regex(/^[1-5]$/).transform(Number)]).pipe(z.number().int().min(1).max(5)),
  quote: z.string().trim().min(5).max(600),
});

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_BYTES, files: 1, fields: 6, fieldSize: 4096, fieldNameSize: 40 },
}).single('image');

function readForm(req, res, next) {
  upload(req, res, (err) => {
    if (!err) return next();
    if (err.code === 'LIMIT_FILE_SIZE') return res.status(413).json({ error: 'Choose a photo under 3 MB.' });
    res.status(400).json({ error: 'Check the review fields and attach at most one photo.' });
  });
}

async function photoBytes(file) {
  if (!Object.hasOwn(FORMATS, file.mimetype)) return null;
  try {
    const image = sharp(file.buffer, { limitInputPixels: 25_000_000, failOn: 'warning' });
    const info = await image.metadata();
    if (info.format !== FORMATS[file.mimetype] || info.pages > 1) return null;
    // Re-encode a still image, dropping EXIF (including GPS) and the original filename.
    const bytes = await image.rotate().resize(1600, 1600, { fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 82 }).toBuffer();
    return bytes.length <= MAX_BYTES ? bytes : null;
  } catch {
    return null;
  }
}

function approved(query) {
  return query.eq('active', true).not('product_slug', 'is', null).neq('product_slug', '');
}

export function approvedRatings(db) {
  return approved(db.from('reviews').select('product_slug,rating'));
}

export function registerReviews(app, { db, needDb, needAdmin, dbFail, rowId, notify }) {
  const photos = () => db.storage.from(BUCKET);
  async function discard(path) {
    if (!path) return;
    try {
      const { error } = await photos().remove([path]);
      if (error) throw error;
    } catch {
      console.error('Could not remove private review photo:', path);
    }
  }

  app.get('/api/reviews', needDb, async (req, res) => {
    const product = String(req.query.product || '').trim();
    const limit = Number(req.query.limit);
    function list(columns) {
      let query = approved(db.from('reviews').select(columns))
        .order('created_at', { ascending: false }).order('id', { ascending: false });
      if (product) query = query.eq('product_slug', product);
      if (Number.isInteger(limit) && limit > 0) query = query.limit(Math.min(limit, 100));
      return query;
    }
    let { data, error } = await list(`${PUBLIC},image_path`);
    // Keep previously published reviews readable during the schema rollout.
    if (error?.code === '42703') ({ data, error } = await list(PUBLIC));
    if (error) return dbFail(res, error, 'Could not load reviews');
    res.set('Cache-Control', 'no-store').json({
      reviews: data.map(({ image_path, ...review }) => ({
        ...review, image_url: image_path ? `/api/reviews/${review.id}/photo` : null,
      })),
    });
  });

  // The bucket is private: hiding a review also revokes the public photo immediately.
  function servePhoto(admin) {
    return async (req, res) => {
      res.set('Cache-Control', 'private, no-store');
      let query = db.from('reviews').select('image_path').eq('id', rowId(req.params.id));
      if (!admin) query = approved(query);
      const { data, error } = await query.maybeSingle();
      if (error) return dbFail(res, error, 'Could not load photo');
      if (!data?.image_path) return res.sendStatus(404);
      const photo = await photos().download(data.image_path);
      if (photo.error || !photo.data) return res.sendStatus(404);
      res.set('X-Content-Type-Options', 'nosniff').type('image/webp').send(Buffer.from(await photo.data.arrayBuffer()));
    };
  }
  app.get('/api/reviews/:id/photo', needDb, servePhoto(false));
  app.get('/api/admin/reviews/:id/photo', needDb, needAdmin, servePhoto(true));

  app.post('/api/reviews', rateLimit({ windowMs: 10 * 60_000, limit: 5 }), needDb, readForm, async (req, res) => {
    const parsed = submission.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Please check your name, email, rating and review.' });
    const fields = parsed.data;
    const product = await db.from('products').select('slug,name')
      .eq('slug', fields.product_slug).eq('active', true).maybeSingle();
    if (product.error) return dbFail(res, product.error, 'Could not save the review');
    if (!product.data) return res.status(404).json({ error: 'Product not found' });

    const slug = `review-${randomUUID()}`;
    const path = req.file ? `${slug}.webp` : null;
    if (req.file) {
      const bytes = await photoBytes(req.file);
      if (!bytes) return res.status(400).json({ error: 'Choose a valid JPG, PNG or WebP photo.' });
      const { error } = await photos().upload(path, bytes, { contentType: 'image/webp', upsert: false });
      if (error) return dbFail(res, error, 'Could not upload the photo. Please try again.');
    }
    const { error } = await db.from('reviews').insert({
      ...fields, slug, active: false, product_name: product.data.name, image_path: path,
      initials: fields.name.split(/\s+/).map((word) => word.match(/[\p{L}\p{N}]/u)?.[0] || '').join('').slice(0, 2).toUpperCase() || '?',
    });
    if (error) {
      await discard(path);
      return dbFail(res, error, 'Could not save the review');
    }
    await notify(`Review awaiting approval: ${product.data.name}`,
      `${fields.name} rated ${product.data.name} ${fields.rating}/5.\n\n${fields.quote}\n\nOpen Reviews in the admin panel to check this submission${path ? ' and its photo' : ''} before publishing.`);
    res.status(201).json({ status: 'pending' });
  });

  app.get('/api/admin/reviews', needDb, needAdmin, async (_req, res) => {
    const { data, error } = await db.from('reviews').select(ADMIN)
      .order('created_at', { ascending: false }).order('id', { ascending: false });
    if (error) return dbFail(res, error, 'Could not load reviews');
    res.set('Cache-Control', 'private, no-store').json({ reviews: data });
  });

  app.patch('/api/admin/reviews/:id', needDb, needAdmin, async (req, res) => {
    const active = req.body?.active;
    if (typeof active !== 'boolean') return res.status(400).json({ error: 'Choose approve or hide.' });
    const { data, error } = await db.from('reviews').update({ active, moderated_at: new Date().toISOString() })
      .eq('id', rowId(req.params.id)).not('product_slug', 'is', null).neq('product_slug', '')
      .select(ADMIN).maybeSingle();
    if (error) return dbFail(res, error, 'Could not update the review');
    if (!data) return res.status(404).json({ error: 'Product review not found' });
    res.json({ review: data });
  });

  app.delete('/api/admin/reviews/:id', needDb, needAdmin, async (req, res) => {
    const { data, error } = await db.from('reviews').delete().eq('id', rowId(req.params.id)).select('id,image_path').maybeSingle();
    if (error) return dbFail(res, error, 'Could not delete the review');
    if (!data) return res.status(404).json({ error: 'Review not found' });
    await discard(data.image_path);
    res.json({ ok: true });
  });
}
