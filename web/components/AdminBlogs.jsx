'use client';
import { useEffect, useMemo, useState } from 'react';
import { IconButton, ListFoot, PAGE_SIZE } from './admin-ui';

const EMPTY = {
  title: '', slug: '', excerpt: '', image_alt: '', featured: false, published: true, sort: '0',
  seo_title: '', seo_description: '',
};
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_BYTES = 4 * 1024 * 1024;
const SITE = String(process.env.NEXT_PUBLIC_SITE_URL || '').replace(/\/+$/, '');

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
const slugify = (name) => name.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').slice(0, 80).replace(/^-+|-+$/g, '');
const countClass = (value, good) => (value.length > good ? 'admin-seo-count over' : 'admin-seo-count');
const pairs = (value, left, right) => (Array.isArray(value) ? value : []).map((item) => (
  Array.isArray(item) ? [item[0] || '', item[1] || ''] : [item?.[left] || '', item?.[right] || '']
));
const toForm = (blog) => ({
  ...EMPTY,
  title: blog.title || '',
  slug: blog.slug || '',
  excerpt: blog.excerpt || '',
  image_alt: blog.image_alt || blog.imageAlt || '',
  featured: Boolean(blog.featured),
  published: blog.published !== false,
  sort: String(blog.sort ?? 0),
  seo_title: blog.seo_title || '',
  seo_description: blog.seo_description || '',
});

function BlogEditor({ blog, close, onSaved, ...page }) {
  const { api, run, busy, uploadBlog } = page;
  const [form, setForm] = useState(blog ? toForm(blog) : EMPTY);
  const [sections, setSections] = useState(blog ? pairs(blog.sections, 'title', 'text') : [['', '']]);
  const [links, setLinks] = useState(blog ? pairs(blog.links, 'label', 'href') : [['', '']]);
  const [image, setImage] = useState(blog?.image || '');
  const [ownSlug, setOwnSlug] = useState(Boolean(blog));
  const set = (key) => (e) => setForm((old) => ({ ...old, [key]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  const slug = blog?.slug || (ownSlug ? form.slug : slugify(form.title));
  const previewTitle = form.seo_title || form.title || 'Blog title';
  const previewDescription = form.seo_description || form.excerpt || 'The meta description appears here. If you leave it empty, the store uses the excerpt.';

  const save = (e) => {
    e.preventDefault();
    run(async () => {
      const body = {
        ...form,
        slug,
        sort: Number(form.sort),
        sections: sections.map(([title, text]) => [title.trim(), text.trim()]).filter(([title, text]) => title || text),
        links: links.map(([label, href]) => [label.trim(), href.trim()]).filter(([label, href]) => label && href),
      };
      if (blog) {
        const { blog: saved } = await api('/api/admin/blogs', 'PATCH', body);
        onSaved(saved, false);
        return;
      }
      const { blog: created } = await api('/api/admin/blogs', 'POST', body);
      onSaved(created, true);
    }, blog ? 'Blog saved.' : 'Blog added.');
  };

  return (
    <form className="admin-card-box pad" onSubmit={save}>
      <div className="admin-toolbar">
        <button type="button" className="admin-btn" onClick={close}>← Back</button>
        {blog?.published ? <a className="admin-btn" href={`/blogs/${blog.slug}`} target="_blank" rel="noreferrer">View in store</a> : null}
      </div>
      <h2>{blog ? blog.title : 'Add blog'}</h2>
      <div className="ef-row">
        <label>Title<input value={form.title} onChange={set('title')} required minLength={2} maxLength={120} /></label>
        <label>
          URL slug
          <input
            value={slug}
            onChange={(e) => { setOwnSlug(true); set('slug')(e); }}
            required
            minLength={2}
            maxLength={80}
            pattern="[a-z0-9]+(-[a-z0-9]+)*"
            title="Small letters, numbers, and single dashes"
            disabled={Boolean(blog)}
          />
        </label>
      </div>
      <p className="admin-muted">Store URL: /blogs/{slug || 'blog-title'}. After the blog is added, the URL stays fixed.</p>
      <label>
        Excerpt
        <textarea value={form.excerpt} onChange={set('excerpt')} maxLength={400} rows={3} placeholder="A short summary for the blogs page." />
      </label>
      <div className="ef-row">
        <label>Position<input type="number" min="0" max="10000" value={form.sort} onChange={set('sort')} required /></label>
        <label>Image alt text<input value={form.image_alt} onChange={set('image_alt')} maxLength={120} placeholder={form.title || 'Describe this photo'} /></label>
      </div>
      <section className="admin-card-image">
        <h2>Cover image</h2>
        <p className="admin-muted">This photo shows on the blogs page and the article. JPG, PNG, or WebP. Save a new blog first, then add the image.</p>
        {image ? <img src={image} alt={form.image_alt || form.title || 'Blog cover'} /> : <p className="admin-muted">No cover image yet.</p>}
        {blog ? (
          <div className="admin-row-actions">
            <label className="admin-btn">
              {image ? 'Replace image' : 'Add image'}
              <input
                type="file"
                accept={IMAGE_TYPES.join(',')}
                hidden
                disabled={busy}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  if (!file) return;
                  run(async () => {
                    const { blog: saved } = await uploadBlog(blog.slug, await fitImage(file));
                    setImage(saved.image || '');
                    onSaved(saved, false);
                  }, 'Cover image uploaded.');
                }}
              />
            </label>
            {image ? (
              <button
                type="button"
                className="admin-btn danger"
                disabled={busy}
                onClick={() => window.confirm('Remove this cover image?') && run(async () => {
                  const { blog: saved } = await api(`/api/admin/blogs/image?slug=${encodeURIComponent(blog.slug)}`, 'DELETE');
                  setImage('');
                  onSaved(saved, false);
                }, 'Cover image removed.')}
              >
                Remove image
              </button>
            ) : null}
          </div>
        ) : null}
      </section>
      <section className="admin-blog-blocks">
        <div className="admin-card-head">
          <h2>Article sections</h2>
          <button type="button" className="admin-btn" onClick={() => setSections((old) => [...old, ['', '']])}>Add section</button>
        </div>
        {sections.map(([title, text], index) => (
          <div key={index} className="admin-blog-block">
            <label>Heading<input value={title} onChange={(e) => setSections((old) => old.map((row, i) => (i === index ? [e.target.value, row[1]] : row)))} maxLength={120} /></label>
            <label>Text<textarea value={text} onChange={(e) => setSections((old) => old.map((row, i) => (i === index ? [row[0], e.target.value] : row)))} maxLength={1200} rows={4} /></label>
            <button type="button" className="admin-btn" onClick={() => setSections((old) => old.filter((_, i) => i !== index))}>Remove section</button>
          </div>
        ))}
      </section>
      <section className="admin-blog-blocks">
        <div className="admin-card-head">
          <h2>Article links</h2>
          <button type="button" className="admin-btn" onClick={() => setLinks((old) => [...old, ['', '']])}>Add link</button>
        </div>
        {links.map(([label, href], index) => (
          <div key={index} className="ef-row">
            <label>Label<input value={label} onChange={(e) => setLinks((old) => old.map((row, i) => (i === index ? [e.target.value, row[1]] : row)))} maxLength={80} /></label>
            <label>URL<input value={href} onChange={(e) => setLinks((old) => old.map((row, i) => (i === index ? [row[0], e.target.value] : row)))} maxLength={200} placeholder="/varsity-jackets" /></label>
            <button type="button" className="admin-btn" onClick={() => setLinks((old) => old.filter((_, i) => i !== index))}>Remove</button>
          </div>
        ))}
      </section>
      <div className="admin-checks">
        <label><input type="checkbox" checked={form.published} onChange={set('published')} />Visible in the store</label>
        <label><input type="checkbox" checked={form.featured} onChange={set('featured')} />Featured on the blogs page</label>
      </div>
      <section className="admin-seo">
        <h2>Search engine listing</h2>
        <p className="admin-muted">Leave a field empty to use the blog title or excerpt.</p>
        <div className="admin-seo-preview" aria-label="Search result preview">
          <small>{`${SITE || ''}/blogs/${slug || 'blog-title'}`}</small>
          <strong>{previewTitle} | ATELIER 7</strong>
          <p>{previewDescription}</p>
        </div>
        <label>
          SEO title
          <input value={form.seo_title} onChange={set('seo_title')} maxLength={70} placeholder={form.title || 'How to care for a varsity jacket'} />
          <span className={countClass(form.seo_title, 60)}>{form.seo_title.length}/70 · about 60 characters shows in Google</span>
        </label>
        <label>
          Meta description
          <textarea value={form.seo_description} onChange={set('seo_description')} maxLength={180} rows={3} placeholder={form.excerpt || 'A short description for search results.'} />
          <span className={countClass(form.seo_description, 160)}>{form.seo_description.length}/180 · about 155 characters shows in Google</span>
        </label>
      </section>
      <div className="admin-row-actions">
        <button className="admin-btn primary" type="submit" disabled={busy}>{blog ? 'Save blog' : 'Add blog'}</button>
      </div>
    </form>
  );
}

export default function AdminBlogs(admin) {
  const { api, run, busy, reloads } = admin;
  const [rows, setRows] = useState(null);
  const [open, setOpen] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    run(async () => setRows((await api('/api/admin/blogs')).blogs));
  }, [reloads]);

  const visible = useMemo(() => {
    const text = q.trim().toLowerCase();
    return rows?.filter((row) => !text || [row.title, row.slug, row.excerpt].some((value) => String(value || '').toLowerCase().includes(text)));
  }, [rows, q]);

  const onSaved = (blog, isNew) => {
    setRows((old) => {
      const next = [...(old || []).filter((row) => row.slug !== blog.slug), blog];
      return next
        .map((row) => (blog.featured && row.slug !== blog.slug ? { ...row, featured: false } : row))
        .sort((a, b) => a.sort - b.sort || a.title.localeCompare(b.title));
    });
    if (isNew) setOpen(blog.slug);
  };
  const remove = (blog) => window.confirm(`Delete ${blog.title}?`) && run(async () => {
    await api(`/api/admin/blogs?slug=${encodeURIComponent(blog.slug)}`, 'DELETE');
    setRows((old) => old.filter((row) => row.slug !== blog.slug));
  }, `${blog.title} deleted.`);

  if (open) {
    return (
      <BlogEditor
        key={open}
        {...admin}
        blog={open === 'new blog' ? null : rows.find((row) => row.slug === open)}
        close={() => setOpen('')}
        onSaved={onSaved}
      />
    );
  }
  const shown = Math.min(page, Math.ceil((visible?.length || 1) / PAGE_SIZE));
  return (
    <section className="admin-card-box">
      <div className="admin-card-head">
        <h2>All blogs</h2>
        <div className="admin-tools">
          <input type="search" aria-label="Search blogs" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder="Title or URL" />
          <button type="button" className="admin-btn primary" onClick={() => setOpen('new blog')} disabled={!rows}>+ Add blog</button>
        </div>
      </div>
      {visible?.length ? (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead><tr><th>Blog</th><th>URL</th><th>Featured</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              {visible.slice((shown - 1) * PAGE_SIZE, shown * PAGE_SIZE).map((blog) => (
                <tr key={blog.slug}>
                  <td><strong>{blog.title}</strong><small>{blog.excerpt}</small></td>
                  <td>/blogs/{blog.slug}</td>
                  <td>{blog.featured ? 'Yes' : '—'}</td>
                  <td><span className={`admin-badge ${blog.published ? 'visible' : 'hidden'}`}>{blog.published ? 'Visible' : 'Hidden'}</span></td>
                  <td>
                    <div className="admin-row-actions">
                      <IconButton icon="edit" label={`Edit ${blog.title}`} disabled={busy} onClick={() => setOpen(blog.slug)} />
                      <IconButton icon="remove" danger label={`Delete ${blog.title}`} disabled={busy} onClick={() => remove(blog)} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
      <ListFoot rows={visible} total={visible?.length} page={shown} setPage={setPage} busy={busy} empty={rows?.length ? 'No blogs match.' : 'No blogs yet.'} />
    </section>
  );
}
