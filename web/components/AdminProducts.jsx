'use client';
import { useEffect, useMemo, useState } from 'react';
import { Icon, IconButton, ListFoot, money, PAGE_SIZE } from './admin-ui';

const CATEGORIES = [
  ['varsity-jackets', 'Varsity Jackets'],
  ['varsity-jackets/wool-leather', 'Varsity: Wool Leather'],
  ['varsity-jackets/all-wool', 'Varsity: All Wool'],
  ['varsity-jackets/faux-leather', 'Varsity: Faux Leather'],
  ['varsity-jackets/all-leather', 'Varsity: Full Leather'],
  ['varsity-jackets/hooded', 'Varsity: Hooded Style'],
  ['varsity-jackets/retro', 'Varsity: Retro Style'],
  ['varsity-jackets/satin', 'Varsity: Polyester Satin'],
  ['varsity-jackets/fleece', 'Varsity: Cotton Fleece'],
  ['varsity-jackets/cotton-twill', 'Varsity: Cotton Twill'],
  ['bomber-jackets', 'Bomber Jackets'],
  ['puffer-jackets', 'Puffer Jackets'],
  ['denim-jackets', 'Denim Jackets'],
];
const LEATHERS = [['cow', 'Cowhide'], ['lamb', 'Lambskin'], ['goat', 'Goatskin'], ['buff', 'Buffalo'], ['suede', 'Suede'], ['pu', 'Vegan PU']];
const EMPTY = {
  slug: '', name: '', category: 'varsity-jackets', leather: 'cow', leather_label: '', color_name: '',
  price: '', rating: '4.5', reviews: '0', featured: false, active: true, sort: '0',
};
const MAX_IMAGES = 8;
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_BYTES = 4 * 1024 * 1024; // Vercel refuses request bodies over 4.5 MB

const slugify = (name) => name.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').slice(0, 80).replace(/^-+|-+$/g, '');
const imagesOf = (product) => (Array.isArray(product?.images) ? product.images : []);
const bySort = (a, b) => a.sort - b.sort || a.name.localeCompare(b.name);
const toForm = (product) => ({
  ...Object.fromEntries(Object.keys(EMPTY).map((key) => [key, product[key] ?? EMPTY[key]])),
  leather_label: product.leather_label || '',
});
const toBody = ({ slug, ...form }) => ({
  ...form,
  price: Number(form.price),
  rating: Number(form.rating),
  reviews: Number(form.reviews),
  sort: Number(form.sort),
});

// Phone photos are often over the upload limit, so large ones are scaled down first.
async function fitImage(file) {
  if (!IMAGE_TYPES.includes(file.type)) throw new Error(`${file.name}: use a JPG, PNG, or WebP image.`);
  if (file.size <= MAX_BYTES) return file;
  const bitmap = await createImageBitmap(file).catch(() => { throw new Error(`${file.name} could not be read as an image.`); });
  const ratio = Math.min(1, 2000 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * ratio);
  canvas.height = Math.round(bitmap.height * ratio);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.88));
  if (!blob || blob.size > MAX_BYTES) throw new Error(`${file.name} is too large.`);
  return blob;
}

function Images({ product, api, upload, run, busy, onSaved }) {
  const images = imagesOf(product);
  const path = `/api/admin/products/${encodeURIComponent(product.slug)}`;

  const add = (files) => run(async () => {
    if (images.length + files.length > MAX_IMAGES) throw new Error(`A product can have up to ${MAX_IMAGES} images.`);
    for (const file of files) onSaved((await upload(product.slug, await fitImage(file))).product);
  }, 'Images uploaded.');
  const makeMain = (url) => run(async () => {
    onSaved((await api(path, 'PATCH', { images: [url, ...images.filter((item) => item !== url)] })).product);
  }, 'Store photo changed.');
  const remove = (url) => window.confirm('Remove this image?') && run(async () => {
    onSaved((await api(`${path}/images`, 'DELETE', { url })).product);
  }, 'Image removed.');

  return (
    <section className="admin-card-box pad admin-images">
      <h2>Images</h2>
      <p className="admin-muted">JPG, PNG, or WebP, up to {MAX_IMAGES}. The first image is the store photo. Without images the store shows a drawing.</p>
      <div className="admin-image-list">
        {images.map((url, i) => (
          <div key={url} className="admin-image">
            <img src={url} alt={`${product.name} ${i + 1}`} />
            {i ? <button type="button" className="admin-btn" disabled={busy} onClick={() => makeMain(url)}>Make first</button> : <span className="admin-badge">Store photo</span>}
            <button type="button" className="admin-btn danger" disabled={busy} onClick={() => remove(url)}>Remove</button>
          </div>
        ))}
      </div>
      <label>
        Add images
        <input
          type="file"
          accept={IMAGE_TYPES.join(',')}
          multiple
          disabled={busy || images.length >= MAX_IMAGES}
          onChange={(e) => {
            add([...e.target.files]);
            e.target.value = '';
          }}
        />
      </label>
    </section>
  );
}

function ProductEditor({ product, close, onSaved, ...page }) {
  const { api, run, busy } = page;
  const [form, setForm] = useState(product ? toForm(product) : EMPTY);
  const [ownSlug, setOwnSlug] = useState(false);
  const set = (key) => (e) => setForm((old) => ({ ...old, [key]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  const slug = product?.slug || (ownSlug ? form.slug : slugify(form.name));

  const save = (e) => {
    e.preventDefault();
    run(async () => {
      const { product: saved } = product
        ? await api(`/api/admin/products/${encodeURIComponent(product.slug)}`, 'PATCH', toBody(form))
        : await api('/api/admin/products', 'POST', { ...toBody(form), slug });
      onSaved(saved, !product);
    }, product ? 'Product saved.' : 'Product added. You can add its images now.');
  };

  return (
    <>
      <form className="admin-card-box pad" onSubmit={save}>
        <div className="admin-toolbar">
          <button type="button" className="admin-btn" onClick={close}>← Back</button>
          {product?.active ? <a className="admin-btn" href={`/products/${product.slug}`} target="_blank" rel="noreferrer">View in store</a> : null}
        </div>
        <h2>{product ? product.name : 'Add product'}</h2>
        <div className="ef-row">
          <label>Name<input value={form.name} onChange={set('name')} required minLength={2} maxLength={80} /></label>
          <label>
            Web address (/products/…)
            <input
              value={slug}
              onChange={(e) => { setOwnSlug(true); set('slug')(e); }}
              required
              minLength={2}
              maxLength={80}
              pattern="[a-z0-9]+(-[a-z0-9]+)*"
              title="Small letters, numbers, and single dashes"
              disabled={Boolean(product)}
            />
          </label>
        </div>
        <div className="ef-row">
          <label>
            Category
            <select value={form.category} onChange={set('category')}>
              {CATEGORIES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          <label>Price in USD<input type="number" min="1" max="20000" value={form.price} onChange={set('price')} required /></label>
        </div>
        <div className="ef-row">
          <label>
            Leather
            <select value={form.leather} onChange={set('leather')}>
              {LEATHERS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          <label>Material shown to customers<input value={form.leather_label} onChange={set('leather_label')} placeholder="Melton wool + cowhide" required minLength={2} maxLength={60} /></label>
        </div>
        <div className="ef-row">
          <label>Color<input value={form.color_name} onChange={set('color_name')} required minLength={2} maxLength={30} /></label>
          <label>Position<input type="number" min="0" max="10000" value={form.sort} onChange={set('sort')} required /></label>
        </div>
        <div className="ef-row">
          <label>Rating<input type="number" min="0" max="5" step="0.1" value={form.rating} onChange={set('rating')} required /></label>
          <label>Number of ratings<input type="number" min="0" max="100000" value={form.reviews} onChange={set('reviews')} required /></label>
        </div>
        <div className="admin-checks">
          <label><input type="checkbox" checked={form.active} onChange={set('active')} />Visible in the store</label>
          <label><input type="checkbox" checked={form.featured} onChange={set('featured')} />Featured on the homepage</label>
        </div>
        <p className="admin-muted">Lower positions come first. The homepage shows the first 8 featured products.</p>
        <div className="admin-row-actions">
          <button className="admin-btn primary" type="submit" disabled={busy}>{product ? 'Save product' : 'Add product'}</button>
        </div>
      </form>
      {product ? <Images product={product} onSaved={onSaved} {...page} /> : null}
    </>
  );
}

export default function AdminProducts(admin) {
  const { api, run, busy, reloads, changed } = admin;
  const [rows, setRows] = useState(null);
  const [open, setOpen] = useState(''); // a slug, or 'new product'
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    run(async () => setRows((await api('/api/admin/products')).products));
  }, [reloads]);

  const visible = useMemo(() => {
    const text = q.trim().toLowerCase();
    return rows?.filter((p) => (!category || p.category === category)
      && (!text || [p.name, p.slug, p.color_name, p.leather_label].some((value) => String(value || '').toLowerCase().includes(text))));
  }, [rows, q, category]);

  const onSaved = (product, isNew) => {
    setRows((old) => [...old.filter((row) => row.slug !== product.slug), product].sort(bySort));
    if (isNew) setOpen(product.slug);
    changed();
  };
  const toggle = (product, key, note) => run(async () => {
    onSaved((await api(`/api/admin/products/${encodeURIComponent(product.slug)}`, 'PATCH', { [key]: !product[key] })).product);
  }, note);
  const remove = (product) => window.confirm(`Delete ${product.name} and its images? This cannot be undone. To take it off the store for now, use Hide.`) && run(async () => {
    await api(`/api/admin/products/${encodeURIComponent(product.slug)}`, 'DELETE');
    setRows((old) => old.filter((row) => row.slug !== product.slug));
    changed();
  }, `${product.name} deleted.`);

  if (open) {
    return <ProductEditor key={open} {...admin} product={rows.find((row) => row.slug === open)} close={() => setOpen('')} onSaved={onSaved} />;
  }
  const shown = Math.min(page, Math.ceil((visible?.length || 1) / PAGE_SIZE));
  return (
    <section className="admin-card-box">
      <div className="admin-card-head">
        <h2>All products</h2>
        <div className="admin-tools">
          <input type="search" aria-label="Search products" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder="Name, color, or material" />
          <select aria-label="Filter by category" value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }}>
            <option value="">All categories</option>
            {CATEGORIES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
          <button type="button" className="admin-btn primary" onClick={() => setOpen('new product')} disabled={!rows}>+ Add product</button>
        </div>
      </div>
      {visible?.length ? (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead><tr><th>Product name</th><th>Category</th><th>Price</th><th>Homepage</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              {visible.slice((shown - 1) * PAGE_SIZE, shown * PAGE_SIZE).map((product) => (
                <tr key={product.slug}>
                  <td>
                    <div className="admin-product-cell">
                      {imagesOf(product)[0] ? <img className="admin-thumb" src={product.images[0]} alt="" loading="lazy" /> : <span className="admin-thumb"><Icon name="products" /></span>}
                      <div><strong>{product.name}</strong><small>{product.leather_label} · {product.color_name}</small></div>
                    </div>
                  </td>
                  <td>{CATEGORIES.find(([value]) => value === product.category)?.[1] || product.category}</td>
                  <td>{money(product.price)}</td>
                  <td>{product.featured ? 'Featured' : '—'}</td>
                  <td><span className={`admin-badge ${product.active ? 'visible' : 'hidden'}`}>{product.active ? 'Visible' : 'Hidden'}</span></td>
                  <td>
                    <div className="admin-row-actions">
                      <IconButton icon="edit" label={`Edit ${product.name}`} disabled={busy} onClick={() => setOpen(product.slug)} />
                      <IconButton icon="reviews" on={product.featured} label={`${product.featured ? 'Remove from homepage' : 'Feature on homepage'}: ${product.name}`} disabled={busy} onClick={() => toggle(product, 'featured', product.featured ? `${product.name} is no longer featured.` : `${product.name} is featured.`)} />
                      <IconButton icon={product.active ? 'hide' : 'view'} label={`${product.active ? 'Hide' : 'Show'} ${product.name}`} disabled={busy} onClick={() => toggle(product, 'active', product.active ? `${product.name} is hidden.` : `${product.name} is visible in the store.`)} />
                      <IconButton icon="remove" danger label={`Delete ${product.name}`} disabled={busy} onClick={() => remove(product)} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
      <ListFoot rows={visible} total={visible?.length} page={shown} setPage={setPage} busy={busy} empty={rows?.length ? 'No products match.' : 'No products yet.'} />
    </section>
  );
}
