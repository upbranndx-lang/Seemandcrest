'use client';
import { useEffect, useMemo, useState } from 'react';
import { CATEGORIES, renderForStyle } from '../lib/categories';
import { catalogCard, productHref } from '../lib/products';
import WasPrice, { OffBadge } from './WasPrice';
import { fetchProducts } from '../lib/api';

const SORTS = [
  ['featured', 'Featured'],
  ['low', 'Price: low to high'],
  ['high', 'Price: high to low'],
  ['rating', 'Top rated'],
];

export default function CategoryGrid({ slug, category }) {
  const local = CATEGORIES[slug];
  const cat = {
    short: category?.short || local?.short || 'jacket',
    products: category?.products || local?.products || [],
    render: local?.render || renderForStyle(category?.style),
  };
  const [mat, setMat] = useState('All');
  const [sort, setSort] = useState('featured');
  const [live, setLive] = useState(null);

  useEffect(() => {
    let cancelled = false;
    const params = slug === 'varsity-jackets' ? { style: 'varsity' } : { category: slug };
    fetchProducts(params)
      .then((rows) => {
        if (!cancelled) setLive(Object.fromEntries((rows || []).map((row) => [row.slug, row])));
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [slug]);

  const products = useMemo(() => {
    if (!live) return cat.products;
    const localBySlug = Object.fromEntries(cat.products.map((p) => [p.slug, p]));
    const hubSlugs = new Set(cat.products.map((p) => p.slug));
    const rows = Object.values(live).filter((row) => (
      slug === 'varsity-jackets'
        ? hubSlugs.has(row.slug) || row.category === 'varsity-jackets'
        : true
    ));
    return rows.map((row) => catalogCard(row, localBySlug[row.slug]));
  }, [cat, live, slug]);

  const mats = useMemo(() => {
    const m = {};
    products.forEach((p) => { m[p.mat] = (m[p.mat] || 0) + 1; });
    return [['All', products.length], ...Object.entries(m)];
  }, [products]);

  const list = useMemo(() => {
    const l = products.filter((p) => mat === 'All' || p.mat === mat);
    if (sort === 'low') return [...l].sort((a, b) => a.price - b.price);
    if (sort === 'high') return [...l].sort((a, b) => b.price - a.price);
    if (sort === 'rating') return [...l].sort((a, b) => b.rating - a.rating || b.reviews - a.reviews);
    return l;
  }, [products, mat, sort]);

  return (
    <section className="cg" aria-label={`${cat.short} jackets`}>
      <div className="cg-bar">
        <div className="cg-chips" role="group" aria-label="Filter by material">
          {mats.map(([m]) => (
            <button
              key={m}
              type="button"
              className={m === mat ? 'on' : undefined}
              aria-pressed={m === mat}
              onClick={() => setMat(m)}
            >
              {m}
            </button>
          ))}
        </div>
        <div className="cg-tools">
          <p className="cg-count" aria-live="polite">{list.length} {list.length === 1 ? 'item' : 'items'}</p>
          <label className="cg-sort">
            <span>Sort By</span>
            <select value={sort} onChange={(e) => setSort(e.target.value)}>
              {SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </label>
        </div>
      </div>

      {list.length ? null : <p className="cg-empty">No jackets in this category yet.</p>}
      <div className="cg-grid">
        {list.map((p) => {
          const photo = p.images?.[0];
          const hover = p.images?.[1];
          return (
            <article key={p.slug} className="cg-card">
              <a className="cg-media" href={productHref(p.slug)} aria-label={`View ${p.name}`}>
                {photo ? (
                  <>
                    <img className="cg-photo" src={photo} alt={p.image_alts?.[photo] || p.image_alt || p.name} />
                    {hover ? <img className="cg-photo cg-photo-hover" src={hover} alt="" /> : null}
                  </>
                ) : (
                  <div className="pv" dangerouslySetInnerHTML={{ __html: cat.render(p) }} />
                )}
                <OffBadge product={p} />
              </a>
              <div className="cg-body">
                <h2 className="cg-name"><a href={productHref(p.slug)}>{p.name}</a></h2>
                <p className="cg-meta">{[p.mat, p.colorName].filter(Boolean).join(' · ')}</p>
                {p.reviews ? (
                  <p className="cg-rating" aria-label={`${Number(p.rating).toFixed(1)} out of 5 stars from ${p.reviews} reviews`}>
                    <span className="cg-stars" aria-hidden="true"><span style={{ width: `${((Number(p.rating) || 0) / 5) * 100}%` }} /></span>
                    <span>{Number(p.rating).toFixed(1)} ({p.reviews})</span>
                  </p>
                ) : (
                  <p className="cg-rating">No reviews yet</p>
                )}
                <div className="cg-foot">
                  <p className="cg-price">${p.price} <WasPrice product={p} /></p>
                  <a className="cg-cta" href={productHref(p.slug)}>View jacket</a>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
