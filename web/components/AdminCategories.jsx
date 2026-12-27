'use client';
import { useEffect, useMemo, useState } from 'react';
import { IconButton, ListFoot, PAGE_SIZE } from './admin-ui';
import ContentEditor from './ContentEditor';

const EMPTY = {
  name: '', slug: '', parent_path: '', short: '', intro: '', content: '',
  seo_title: '', seo_description: '', seo_keywords: '', og_title: '', og_description: '',
  schema_json: '', style: 'varsity', sort: '0', active: true,
};
const SITE = String(process.env.NEXT_PUBLIC_SITE_URL || '').replace(/\/+$/, '');
const STYLES = [['varsity', 'Varsity'], ['bomber', 'Bomber'], ['puffer', 'Puffer'], ['denim', 'Denim']];
const slugify = (name) => name.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').slice(0, 80).replace(/^-+|-+$/g, '');
const countClass = (value, good) => (value.length > good ? 'admin-seo-count over' : 'admin-seo-count');
const toForm = (category) => ({
  ...EMPTY,
  ...Object.fromEntries(Object.keys(EMPTY).map((key) => [key, category[key] ?? EMPTY[key]])),
  parent_path: category.parent_path || '',
  sort: String(category.sort ?? 0),
  active: category.active !== false,
});
const toBody = (form) => ({
  ...form,
  parent_path: form.parent_path || '',
  sort: Number(form.sort),
  short: form.short || form.name,
});

function CategoryEditor({ category, categories, close, onSaved, ...page }) {
  const { api, run, busy } = page;
  const [form, setForm] = useState(category ? toForm(category) : EMPTY);
  const [ownSlug, setOwnSlug] = useState(Boolean(category));
  const set = (key) => (e) => setForm((old) => ({ ...old, [key]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  const slug = category?.slug || (ownSlug ? form.slug : slugify(form.name));
  const path = category?.path || (form.parent_path ? `${form.parent_path}/${slug}` : slug);
  const previewTitle = form.seo_title || form.name || 'Category name';
  const previewDescription = form.seo_description || form.intro || 'The meta description appears here. If you leave it empty, the store uses the category intro.';
  const previewUrl = `${SITE || ''}/${path || 'category-name'}`;
  const parents = categories.filter((item) => !item.parent_path && item.path !== category?.path);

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
      if (category) {
        const { category: saved } = await api('/api/admin/categories', 'PATCH', { ...toBody(form), path: category.path });
        onSaved(saved, false);
        return;
      }
      const { category: created } = await api('/api/admin/categories', 'POST', { ...toBody(form), slug });
      onSaved(created, true);
    }, category ? 'Category saved.' : 'Category added.');
  };

  return (
    <form className="admin-card-box pad" onSubmit={save}>
      <div className="admin-toolbar">
        <button type="button" className="admin-btn" onClick={close}>← Back</button>
        {category?.active ? <a className="admin-btn" href={`/${category.path}`} target="_blank" rel="noreferrer">View in store</a> : null}
      </div>
      <h2>{category ? category.name : 'Add category'}</h2>
      <div className="ef-row">
        <label>Name<input value={form.name} onChange={set('name')} required minLength={2} maxLength={80} /></label>
        <label>Short name<input value={form.short} onChange={set('short')} maxLength={40} placeholder={form.name || 'Bomber'} /></label>
      </div>
      <div className="ef-row">
        <label>
          Parent category
          <select value={form.parent_path} onChange={set('parent_path')} disabled={Boolean(category)}>
            <option value="">None, top-level category</option>
            {parents.map((item) => <option key={item.path} value={item.path}>{item.name}</option>)}
          </select>
        </label>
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
            disabled={Boolean(category)}
          />
        </label>
      </div>
      <p className="admin-muted">Store URL: /{path || 'category-name'}. After the category is added, the URL stays fixed.</p>
      <div className="ef-row">
        <label>
          Jacket style
          <select value={form.style} onChange={set('style')}>
            {STYLES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        <label>Position<input type="number" min="0" max="10000" value={form.sort} onChange={set('sort')} required /></label>
      </div>
      <label>
        Intro
        <textarea value={form.intro} onChange={set('intro')} maxLength={600} rows={3} placeholder="A short paragraph under the category name." />
      </label>
      <div className="admin-editor-field">
        <span>Page content</span>
        <ContentEditor value={form.content} onChange={(content) => setForm((old) => ({ ...old, content }))} />
      </div>
      <div className="admin-checks">
        <label><input type="checkbox" checked={form.active} onChange={set('active')} />Visible in the store</label>
      </div>
      <section className="admin-seo">
        <h2>Search engine listing</h2>
        <p className="admin-muted">These fields control the Google result, the browser tab, and the share card. Leave a field empty to use the category name or intro.</p>
        <div className="admin-seo-preview" aria-label="Search result preview">
          <small>{previewUrl}</small>
          <strong>{previewTitle} | ATELIER 7</strong>
          <p>{previewDescription}</p>
        </div>
        <label>
          SEO title
          <input value={form.seo_title} onChange={set('seo_title')} maxLength={70} placeholder={form.name || 'Custom Bomber Jackets'} />
          <span className={countClass(form.seo_title, 60)}>{form.seo_title.length}/70 · about 60 characters shows in Google</span>
        </label>
        <label>
          Meta description
          <textarea value={form.seo_description} onChange={set('seo_description')} maxLength={180} rows={3} placeholder="Shop custom bomber jackets in leather, suede, satin and nylon." />
          <span className={countClass(form.seo_description, 160)}>{form.seo_description.length}/180 · about 155 characters shows in Google</span>
        </label>
        <label>
          Keywords
          <input value={form.seo_keywords} onChange={set('seo_keywords')} maxLength={200} placeholder="custom bomber jacket, leather bomber jacket" />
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
        <p className="admin-muted">Paste the category schema JSON here. Leave it empty to keep the store’s default collection schema.</p>
        <label>
          Schema JSON
          <textarea className="admin-schema-input" value={form.schema_json} onChange={set('schema_json')} maxLength={8000} rows={10} placeholder='{"@context":"https://schema.org","@type":"CollectionPage","name":"Varsity Jackets"}' />
        </label>
      </section>
      <div className="admin-row-actions">
        <button className="admin-btn primary" type="submit" disabled={busy}>{category ? 'Save category' : 'Add category'}</button>
      </div>
    </form>
  );
}

export default function AdminCategories(admin) {
  const { api, run, busy, reloads } = admin;
  const [rows, setRows] = useState(null);
  const [open, setOpen] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    run(async () => setRows((await api('/api/admin/categories')).categories));
  }, [reloads]);

  const visible = useMemo(() => {
    const text = q.trim().toLowerCase();
    return rows?.filter((row) => !text || [row.name, row.path, row.short].some((value) => String(value || '').toLowerCase().includes(text)));
  }, [rows, q]);

  const onSaved = (category, isNew) => {
    setRows((old) => [...(old || []).filter((row) => row.path !== category.path), category].sort((a, b) => a.sort - b.sort || a.name.localeCompare(b.name)));
    if (isNew) setOpen(category.path);
  };
  const remove = (category) => window.confirm(`Delete ${category.name}? Products in this category must be moved first.`) && run(async () => {
    await api(`/api/admin/categories?path=${encodeURIComponent(category.path)}`, 'DELETE');
    setRows((old) => old.filter((row) => row.path !== category.path));
  }, `${category.name} deleted.`);

  if (open) {
    return (
      <CategoryEditor
        key={open}
        {...admin}
        categories={rows || []}
        category={open === 'new category' ? null : rows.find((row) => row.path === open)}
        close={() => setOpen('')}
        onSaved={onSaved}
      />
    );
  }
  const shown = Math.min(page, Math.ceil((visible?.length || 1) / PAGE_SIZE));
  return (
    <section className="admin-card-box">
      <div className="admin-card-head">
        <h2>All categories</h2>
        <div className="admin-tools">
          <input type="search" aria-label="Search categories" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder="Name or URL" />
          <button type="button" className="admin-btn primary" onClick={() => setOpen('new category')} disabled={!rows}>+ Add category</button>
        </div>
      </div>
      {visible?.length ? (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead><tr><th>Category</th><th>URL</th><th>Parent</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              {visible.slice((shown - 1) * PAGE_SIZE, shown * PAGE_SIZE).map((category) => (
                <tr key={category.path}>
                  <td><strong>{category.name}</strong><small>{category.short}</small></td>
                  <td>/{category.path}</td>
                  <td>{rows.find((row) => row.path === category.parent_path)?.name || '—'}</td>
                  <td><span className={`admin-badge ${category.active ? 'visible' : 'hidden'}`}>{category.active ? 'Visible' : 'Hidden'}</span></td>
                  <td>
                    <div className="admin-row-actions">
                      <IconButton icon="edit" label={`Edit ${category.name}`} disabled={busy} onClick={() => setOpen(category.path)} />
                      <IconButton icon="remove" danger label={`Delete ${category.name}`} disabled={busy} onClick={() => remove(category)} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
      <ListFoot rows={visible} total={visible?.length} page={shown} setPage={setPage} busy={busy} empty={rows?.length ? 'No categories match.' : 'No categories yet.'} />
    </section>
  );
}
