import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import express from 'express';
import sharp from 'sharp';
import { approvedRatings, registerReviews } from '../src/reviews.js';

// Exercise the HTTP routes with isolated tables, storage and mail. No live credentials.
async function fixture(t) {
  const app = express();
  app.use(express.json());
  const files = new Map();
  const tables = { products: [{ name: 'Sample jacket', slug: 'sample', active: true }], reviews: [] };
  const db = {
    storage: { from: () => ({
      upload(path, bytes) { files.set(path, bytes); return {}; },
      download(path) { return { data: new Blob([files.get(path)]) }; },
      remove([path]) { files.delete(path); return {}; },
    }) },
    from(table) {
      let rows = tables[table];
      let columns, changes, remove;
      function result() {
        if (remove) tables[table] = tables[table].filter((row) => !rows.includes(row));
        return rows.map((row) => {
          if (changes) Object.assign(row, changes);
          return Object.fromEntries(columns.map((key) => [key, row[key]]));
        });
      }
      return {
        select(keys) { columns = keys.split(','); return this; },
        eq(key, value) { rows = rows.filter((row) => row[key] === value); return this; },
        neq(key, value) { rows = rows.filter((row) => row[key] !== value); return this; },
        not(key, op, value) { return this.neq(key, value); },
        order() { return this; },
        insert(row) {
          if (db.failInsert) return { error: {} };
          rows.push({ ...row, id: rows.length + 1 });
          return {};
        },
        update(values) { changes = values; return this; },
        delete() { remove = true; return this; },
        maybeSingle() { return { data: result()[0] }; },
        then(resolve) { resolve({ data: result() }); },
      };
    },
  };
  registerReviews(app, {
    db, rowId: Number, notify: async () => {}, needDb: (_, res, next) => next(),
    needAdmin: (req, res, next) => req.get('x-test-admin') ? next() : res.sendStatus(401),
    dbFail: (res) => res.sendStatus(500),
  });
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server.close());
  const request = (path, options) => fetch(`http://127.0.0.1:${server.address().port}/api/${path}`, options);
  return { request, db, files };
}

const sample = { name: 'Customer', email: 'review@example.org', country: 'PK', product_slug: 'sample', rating: '4', quote: 'Fits perfectly.' };
const admin = { 'x-test-admin': 'yes' };
const json = { 'Content-Type': 'application/json' };
async function withPhoto(bytes) {
  const body = new FormData();
  for (const [key, value] of Object.entries(sample)) body.append(key, value);
  const image = bytes || await sharp({ create: { width: 12, height: 12, channels: 3, background: 'black' } }).png().toBuffer();
  body.append('image', new Blob([image], { type: 'image/png' }), 'sample.png');
  return { method: 'POST', body };
}

test('only approved reviews, photos and ratings are public; email is always private', async (t) => {
  const { request, files, db } = await fixture(t);
  const created = await request('reviews', await withPhoto());
  assert.equal(created.status, 201);
  assert.deepEqual(await created.json(), { status: 'pending' });
  assert.deepEqual(await (await request('reviews')).json(), { reviews: [] });
  assert.deepEqual((await approvedRatings(db)).data, []);
  assert.equal((await request('reviews/1/photo')).status, 404);
  assert.equal((await request('admin/reviews/1/photo')).status, 401);
  const privatePhoto = await request('admin/reviews/1/photo', { headers: admin });
  assert.equal((await sharp(Buffer.from(await privatePhoto.arrayBuffer())).metadata()).format, 'webp');
  const queue = await (await request('admin/reviews', { headers: admin })).json();
  assert.equal(queue.reviews[0].email, sample.email);
  assert.equal(queue.reviews[0].active, false);
  const moderate = (active, headers = admin) => request('admin/reviews/1', {
    method: 'PATCH', headers: { ...json, ...headers }, body: JSON.stringify({ active }),
  });
  assert.equal((await moderate(true, {})).status, 401);
  assert.equal((await moderate(true)).status, 200);
  const { reviews } = await (await request('reviews?product=sample')).json();
  assert.equal(reviews.length, 1);
  assert.equal(reviews[0].image_url, '/api/reviews/1/photo');
  assert(!('email' in reviews[0] || 'image_path' in reviews[0]));
  assert.equal((await request('reviews/1/photo')).status, 200);
  assert.deepEqual((await approvedRatings(db)).data, [{ product_slug: 'sample', rating: 4 }]);
  assert.equal((await moderate(false)).status, 200);
  assert.equal((await request('reviews/1/photo')).status, 404);
  assert.deepEqual((await approvedRatings(db)).data, []);
  assert.equal((await request('admin/reviews/1', { method: 'DELETE', headers: admin })).status, 200);
  assert.equal(files.size, 0);
});

test('email is required, photo optional, and clients cannot self-approve', async (t) => {
  const { request } = await fixture(t);
  const post = (fields) => request('reviews', { method: 'POST', headers: json, body: JSON.stringify(fields) });
  assert.equal((await post({ ...sample, email: '' })).status, 400);
  assert.equal((await post({ ...sample, email: 'invalid' })).status, 400);
  assert.equal((await post({ ...sample, active: true, rating: 5 })).status, 201);
  assert.deepEqual(await (await request('reviews')).json(), { reviews: [] });
});

test('rejects invalid or oversized images and cleans up failed submissions', async (t) => {
  const { request, files, db } = await fixture(t);
  assert.equal((await request('reviews', await withPhoto(Buffer.from('not a photo')))).status, 400);
  assert.equal((await request('reviews', await withPhoto(Buffer.alloc(4 * 1024 * 1024)))).status, 413);
  db.failInsert = true;
  assert.equal((await request('reviews', await withPhoto())).status, 500);
  assert.equal(files.size, 0);
});
