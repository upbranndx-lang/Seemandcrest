'use client';
import { useEffect, useMemo, useState } from 'react';
import { Icon, IconButton, ListFoot, money, PAGE_SIZE } from './admin-ui';
import WasPrice from './WasPrice';

const FALLBACK_CATEGORIES = [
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
  price: '', sale_price: '', rating: '4.5', reviews: '0', featured: false, active: true, sort: '0',
  sku: '', description: '', seo_title: '', seo_description: '', seo_keywords: '',
  image_alt: '', og_title: '', og_description: '', schema_json: '', features: '', faqs: [],
};
const SITE = String(process.env.NEXT_PUBLIC_SITE_URL || '').replace(/\/+$/, '');
const MAX_IMAGES = 8;
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_BYTES = 4 * 1024 * 1024; // Vercel refuses request bodies over 4.5 MB

const slugify = (name) => name.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').slice(0, 80).replace(/^-+|-+$/g, '');
const imagesOf = (product) => (Array.isArray(product?.images) ? product.images : []);
const faqRows = (value) => (Array.isArray(value) ? value : []).map((item) => ({
  q: String(item?.q || ''),
  a: String(item?.a || ''),
}));
const altsOf = (product) => (product?.image_alts && typeof product.image_alts === 'object' && !Array.isArray(product.image_alts) ? product.image_alts : {});
const bySort = (a, b) => a.sort - b.sort || a.name.localeCompare(b.name);
const toForm = (product) => ({
  ...Object.fromEntries(Object.keys(EMPTY).map((key) => [key, product[key] ?? EMPTY[key]])),
  // Saved as price (what the customer pays) and compare_at_price (the crossed-out original).
  price: product.compare_at_price ?? product.price,
  sale_price: product.compare_at_price ? product.price : '',
  leather_label: product.leather_label || '',
  sku: product.sku || '',
  description: product.description || '',
  seo_title: product.seo_title || '',
  seo_description: product.seo_description || '',
  seo_keywords: product.seo_keywords || '',
  image_alt: product.image_alt || '',
  og_title: product.og_title || '',
  og_description: product.og_description || '',
  schema_json: product.schema_json || '',
  features: product.features || '',
  faqs: faqRows(product.faqs),
});
const countClass = (value, good) => (value.length > good ? 'admin-seo-count over' : 'admin-seo-count');
const toBody = ({ slug, sale_price, ...form }, imageAlts, product) => ({
  ...form,
  price: Number(sale_price || form.price),
  // Left out when there is no discount to set or clear, so products save before product-discount.sql has been run.
  compare_at_price: sale_price ? Number(form.price) : (product?.compare_at_price ? null : undefined),
  rating: Number(form.rating),
  reviews: Number(form.reviews),
  sort: Number(form.sort),
  image_alts: imageAlts,
  image_alt: imageAlts[imagesOf(product)[0]] || form.image_alt || '',
  faqs: faqRows(form.faqs).map((item) => ({ q: item.q.trim(), a: item.a.trim() })).filter((item) => item.q && item.a),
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

const moved = (list, from, to) => {
  const next = [...list];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
};

function ImageCard({ src, alt, badge, busy, index, total, onAlt, onMove, onRemove }) {
  return (
    <div className="admin-image">
      <img src={src} alt={alt || ''} />
      {badge}
      <label>
        Position
        <select value={index} disabled={busy || total < 2} onChange={(e) => onMove(Number(e.target.value))}>
          {Array.from({ length: total }, (_, i) => <option key={i} value={i}>Picture {i + 1}</option>)}
        </select>
      </label>
      <label>
        Alt text
        <input value={alt} onChange={(e) => onAlt(e.target.value)} maxLength={120} placeholder="Describe this photo" />
      </label>
      <div className="admin-row-actions">
        <button type="button" className="admin-btn danger" disabled={busy} onClick={onRemove}>Remove</button>
      </div>
    </div>
  );
}

function Images({ product, pending, setPending, alts, setAlts, api, upload, run, busy, onSaved }) {
  const images = imagesOf(product);
  const path = product ? `/api/admin/products/${encodeURIComponent(product.slug)}` : '';
  const count = images.length + pending.length;

  const addPending = (files) => {
    if (count + files.length > MAX_IMAGES) throw new Error(`A product can have up to ${MAX_IMAGES} images.`);
    const next = files.map((file) => {
      if (!IMAGE_TYPES.includes(file.type)) throw new Error(`${file.name}: use a JPG, PNG, or WebP image.`);
      return { id: `${file.name}-${file.size}-${file.lastModified}-${Math.random()}`, file, preview: URL.createObjectURL(file), alt: '' };
    });
    setPending((old) => [...old, ...next]);
  };
  const addSaved = (files) => run(async () => {
    if (images.length + files.length > MAX_IMAGES) throw new Error(`A product can have up to ${MAX_IMAGES} images.`);
    for (const file of files) onSaved((await upload(product.slug, await fitImage(file))).product);
  }, 'Images uploaded.');
  const moveSaved = (from, to) => run(async () => {
    onSaved((await api(path, 'PATCH', { images: moved(images, from, to) })).product);
  }, 'Picture order saved.');
  const removeSaved = (url) => window.confirm('Remove this image?') && run(async () => {
    onSaved((await api(`${path}/images`, 'DELETE', { url })).product);
    setAlts((old) => {
      const next = { ...old };
      delete next[url];
      return next;
    });
  }, 'Image removed.');
  const removePending = (id) => {
    setPending((old) => {
      const item = old.find((row) => row.id === id);
      if (item) URL.revokeObjectURL(item.preview);
      return old.filter((row) => row.id !== id);
    });
  };

  useEffect(() => () => pending.forEach((item) => URL.revokeObjectURL(item.preview)), []);

  return (
    <section className="admin-card-box pad admin-images">
      <h2>Images</h2>
      <p className="admin-muted">JPG, PNG, or WebP, up to {MAX_IMAGES}. Use Position to choose which picture comes first, second, third, and so on. Picture 1 is the store photo. Give every photo its own alt text. Without images the store shows a drawing.</p>
      <div className="admin-image-list">
        {images.map((url, i) => (
          <ImageCard
            key={url}
            src={url}
            alt={alts[url] || ''}
            badge={i ? null : <span className="admin-badge">Store photo</span>}
            busy={busy}
            onAlt={(value) => setAlts((old) => ({ ...old, [url]: value }))}
            index={i}
            total={images.length}
            onMove={(to) => moveSaved(i, to)}
            onRemove={() => removeSaved(url)}
          />
        ))}
        {pending.map((item, i) => (
          <ImageCard
            key={item.id}
            src={item.preview}
            alt={item.alt}
            badge={!images.length && !i ? <span className="admin-badge">Store photo</span> : <span className="admin-badge">New</span>}
            busy={busy}
            onAlt={(value) => setPending((old) => old.map((row) => (row.id === item.id ? { ...row, alt: value } : row)))}
            index={i}
            total={pending.length}
            onMove={(to) => setPending((old) => moved(old, i, to))}
            onRemove={() => removePending(item.id)}
          />
        ))}
      </div>
      <label>
        Add images
        <input
          type="file"
          accept={IMAGE_TYPES.join(',')}
          multiple
          disabled={busy || count >= MAX_IMAGES}
          onChange={(e) => {
            const files = [...e.target.files];
            e.target.value = '';
            try {
              if (product) addSaved(files);
              else addPending(files);
            } catch (error) {
              window.alert(error.message);
            }
          }}
        />
      </label>
    </section>
  );
}

function ProductEditor({ product, close, onSaved, categories, ...page }) {
  const { api, upload, run, busy } = page;
  const options = categories?.length ? categories : FALLBACK_CATEGORIES;
  const [form, setForm] = useState(product ? toForm(product) : EMPTY);
  const [ownSlug, setOwnSlug] = useState(false);
  const [pending, setPending] = useState([]);
  const [alts, setAlts] = useState(() => {
    const saved = altsOf(product);
    return Object.fromEntries(imagesOf(product).map((url) => [url, saved[url] || product?.image_alt || '']));
  });
  const set = (key) => (e) => setForm((old) => ({ ...old, [key]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  const slug = product || ownSlug ? form.slug : slugify(form.name);
  const previewTitle = form.seo_title || form.name || 'Product name';
  const previewDescription = form.seo_description || form.description || 'The meta description appears here. If you leave it empty, the store writes one from the product name, material, and colour.';
  const previewUrl = `${SITE || ''}/products/${slug || 'product-name'}`;
  useEffect(() => {
    const saved = altsOf(product);
    setAlts((old) => Object.fromEntries(imagesOf(product).map((url) => [url, old[url] ?? saved[url] ?? product?.image_alt ?? ''])));
  }, [product]);

  const save = (e) => {
    e.preventDefault();
    run(async () => {
      if (form.schema_json.trim()) {
        try {
          const parsed = JSON.parse(form.schema_json);
          if (!parsed || typeof parsed !== 'object') throw new Error('bad');
        } catch {
          throw new Error('Schema must be valid JSON.');
        }
      }
      const incomplete = faqRows(form.faqs).some((item) => (item.q.trim() && !item.a.trim()) || (!item.q.trim() && item.a.trim()));
      if (incomplete) throw new Error('Each FAQ needs both a question and an answer.');
      if (product) {
        const { product: saved } = await api(`/api/admin/products/${encodeURIComponent(product.slug)}`, 'PATCH', { ...toBody(form, alts, product), slug });
        onSaved(saved, false, product.slug);
        return;
      }
      const { product: created } = await api('/api/admin/products', 'POST', { ...toBody(form, {}), slug });
      let saved = created;
      const nextAlts = {};
      for (const item of pending) {
        const uploaded = await upload(created.slug, await fitImage(item.file));
        saved = uploaded.product;
        nextAlts[uploaded.url] = item.alt;
      }
      if (pending.length) {
        saved = (await api(`/api/admin/products/${encodeURIComponent(created.slug)}`, 'PATCH', {
          image_alts: nextAlts,
          image_alt: pending[0]?.alt || '',
        })).product;
      }
      pending.forEach((item) => URL.revokeObjectURL(item.preview));
      onSaved(saved, true);
    }, product ? 'Product saved.' : 'Product added.');
  };

  return (
    <>
      <Images product={product} pending={pending} setPending={setPending} alts={alts} setAlts={setAlts} onSaved={onSaved} {...page} />
      <form className="admin-card-box pad" onSubmit={save}>
        <div className="admin-toolbar">
          <button type="button" className="admin-btn" onClick={close}>← Back</button>
          {product?.active ? <a className="admin-btn" href={`/products/${product.slug}`} target="_blank" rel="noreferrer">View in store</a> : null}
        </div>
        <h2>{product ? product.name : 'Add product'}</h2>
        <div className="ef-row">
          <label>Name<input value={form.name} onChange={set('name')} required minLength={2} maxLength={80} /></label>
          <label>
            Slug (/products/…)
            <input
              value={slug}
              onChange={(e) => { setOwnSlug(true); set('slug')(e); }}
              required
              minLength={2}
              maxLength={80}
              pattern="[a-z0-9]+(-[a-z0-9]+)*"
              title="Small letters, numbers, and single dashes"
            />
          </label>
        </div>
        <div className="ef-row">
          <label>
            Category
            <select value={form.category} onChange={set('category')}>
              {options.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          <label>Price in USD<input type="number" min="1" max="20000" value={form.price} onChange={set('price')} required /></label>
        </div>
        <label>
          Discounted price in USD (optional)
          <input type="number" min="1" max={form.price ? form.price - 1 : 20000} value={form.sale_price} onChange={set('sale_price')} placeholder="Leave empty for no discount" />
          <span className="admin-muted">Customers pay this price, and the store shows the normal price crossed out next to it.</span>
        </label>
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
        <label>SKU<input value={form.sku} onChange={set('sku')} maxLength={40} placeholder="Optional product code" /></label>
        <label>
          Product description
          <textarea value={form.description} onChange={set('description')} maxLength={2000} rows={5} placeholder="What the jacket is made of, who it is for, and how it is made. Shown on the product page." />
        </label>
        <label>
          Key features
          <textarea value={form.features} onChange={set('features')} maxLength={2000} rows={5} placeholder={'One feature per line\nMelton wool body\nCowhide sleeves\nMade to order, sizes XS–6XL'} />
          <span className="admin-muted">Each line becomes one feature on the product page.</span>
        </label>
        <section className="admin-seo">
          <h2>FAQs</h2>
          <p className="admin-muted">These questions appear on the product page, above the reviews. Leave this empty to show the store’s default FAQs.</p>
          {form.faqs.map((item, index) => (
            <div className="admin-faq" key={index}>
              <label>
                Question
                <input
                  value={item.q}
                  maxLength={160}
                  onChange={(e) => setForm((old) => ({
                    ...old,
                    faqs: old.faqs.map((row, i) => (i === index ? { ...row, q: e.target.value } : row)),
                  }))}
                />
              </label>
              <label>
                Answer
                <textarea
                  value={item.a}
                  maxLength={800}
                  rows={3}
                  onChange={(e) => setForm((old) => ({
                    ...old,
                    faqs: old.faqs.map((row, i) => (i === index ? { ...row, a: e.target.value } : row)),
                  }))}
                />
              </label>
              <button
                type="button"
                className="admin-btn"
                onClick={() => setForm((old) => ({ ...old, faqs: old.faqs.filter((_, i) => i !== index) }))}
              >
                Remove FAQ
              </button>
            </div>
          ))}
          <div className="admin-row-actions">
            <button
              type="button"
              className="admin-btn"
              disabled={form.faqs.length >= 12}
              onClick={() => setForm((old) => ({ ...old, faqs: [...old.faqs, { q: '', a: '' }] }))}
            >
              Add FAQ
            </button>
          </div>
        </section>
        <div className="admin-checks">
          <label><input type="checkbox" checked={form.active} onChange={set('active')} />Visible in the store</label>
          <label><input type="checkbox" checked={form.featured} onChange={set('featured')} />Featured on the homepage</label>
        </div>
        <section className="admin-seo">
          <h2>Search engine listing</h2>
          <p className="admin-muted">These fields control the Google result, the browser tab, the share card, and the product schema. Leave a field empty to use the product name or description.</p>
          <div className="admin-seo-preview" aria-label="Search result preview">
            <small>{previewUrl}</small>
            <strong>{previewTitle} | ATELIER 7</strong>
            <p>{previewDescription}</p>
          </div>
          <label>
            Slug
            <input
              value={slug}
              onChange={(e) => { setOwnSlug(true); set('slug')(e); }}
              required
              minLength={2}
              maxLength={80}
              pattern="[a-z0-9]+(-[a-z0-9]+)*"
              title="Small letters, numbers, and single dashes"
            />
            <span className="admin-muted">This is the product URL. If you change it, links to the old URL stop working.</span>
          </label>
          <label>
            Canonical URL
            <input value={previewUrl} disabled readOnly />
            <span className="admin-muted">Made automatically from the slug.</span>
          </label>
          <label>
            SEO title
            <input value={form.seo_title} onChange={set('seo_title')} maxLength={70} placeholder={form.name || 'Classic Black Letterman Jacket'} />
            <span className={countClass(form.seo_title, 60)}>{form.seo_title.length}/70 · about 60 characters shows in Google</span>
          </label>
          <label>
            Meta description
            <textarea value={form.seo_description} onChange={set('seo_description')} maxLength={180} rows={3} placeholder="Made-to-order black letterman jacket in melton wool and leather. Sizes XS–6XL." />
            <span className={countClass(form.seo_description, 160)}>{form.seo_description.length}/180 · about 155 characters shows in Google</span>
          </label>
          <label>
            Keywords
            <input value={form.seo_keywords} onChange={set('seo_keywords')} maxLength={200} placeholder="black letterman jacket, varsity jacket, custom letterman" />
          </label>
          <div className="ef-row">
            <label>
              Social share title
              <input value={form.og_title} onChange={set('og_title')} maxLength={70} placeholder={form.seo_title || form.name || 'Same as SEO title'} />
            </label>
            <label>
              Social share description
              <input value={form.og_description} onChange={set('og_description')} maxLength={200} placeholder={form.seo_description || 'Same as meta description'} />
            </label>
          </div>
        </section>
        <section className="admin-seo">
          <h2>Schema</h2>
          <p className="admin-muted">Paste the product schema JSON here. Leave it empty to keep the store’s default product schema.</p>
          <label>
            Schema JSON
            <textarea className="admin-schema-input" value={form.schema_json} onChange={set('schema_json')} maxLength={8000} rows={10} placeholder='{"@context":"https://schema.org","@type":"Product","name":"Classic Black Letterman"}' />
          </label>
        </section>
        <p className="admin-muted">Lower positions come first. The homepage shows the first 8 featured products.</p>
        <div className="admin-row-actions">
          <button className="admin-btn primary" type="submit" disabled={busy}>{product ? 'Save product' : 'Add product'}</button>
        </div>
      </form>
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
  const [categories, setCategories] = useState(FALLBACK_CATEGORIES);

  useEffect(() => {
    run(async () => {
      const [productData, categoryData] = await Promise.all([
        api('/api/admin/products'),
        api('/api/admin/categories').catch(() => ({ categories: [] })),
      ]);
      setRows(productData.products);
      if (categoryData.categories?.length) {
        setCategories(categoryData.categories.map((item) => [item.path, item.parent_path ? `${item.name}` : item.name]));
      }
    });
  }, [reloads]);

  const visible = useMemo(() => {
    const text = q.trim().toLowerCase();
    return rows?.filter((p) => (!category || p.category === category)
      && (!text || [p.name, p.slug, p.color_name, p.leather_label].some((value) => String(value || '').toLowerCase().includes(text))));
  }, [rows, q, category]);

  const onSaved = (product, isNew, oldSlug = product.slug) => {
    setRows((old) => [...old.filter((row) => row.slug !== product.slug && row.slug !== oldSlug), product].sort(bySort));
    if (isNew || oldSlug !== product.slug) setOpen(product.slug);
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
    return <ProductEditor key={open} {...admin} categories={categories} product={open === 'new product' ? null : rows.find((row) => row.slug === open)} close={() => setOpen('')} onSaved={onSaved} />;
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
            {categories.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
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
                      {imagesOf(product)[0] ? <img className="admin-thumb" src={product.images[0]} alt={altsOf(product)[product.images[0]] || product.image_alt || ''} loading="lazy" /> : <span className="admin-thumb"><Icon name="products" /></span>}
                      <div><strong>{product.name}</strong><small>{product.leather_label} · {product.color_name}</small></div>
                    </div>
                  </td>
                  <td>{categories.find(([value]) => value === product.category)?.[1] || product.category}</td>
                  <td>{money(product.price)} <WasPrice product={product} /></td>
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
