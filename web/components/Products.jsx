'use client';
import { useEffect, useState } from 'react';
import { COL, DEF, jsvg } from '../lib/jacket';
import { fetchProducts } from '../lib/api';
import { SEED } from '../lib/seed';
import { CATEGORIES } from '../lib/categories';
import { productHref } from '../lib/products';
import WasPrice, { OffBadge } from './WasPrice';

const SLUGS = ['varsity-jackets', 'bomber-jackets', 'denim-jackets', 'puffer-jackets'];
const PHOTOS = { 'varsity-jackets': '/images/category.jpeg' };

const toDesign = (p) => ({
  ...structuredClone(DEF),
  style: 'varsity',
  leatherType: p.leather || 'cow',
  colorName: p.color_name,
  color: COL[p.color_name] || '#14110f',
});

const CATEGORY_LINKS = SLUGS.map((slug) => {
  const c = CATEGORIES[slug];
  const p = c.products[0];
  return {
    slug,
    name: c.short || c.name,
    photo: PHOTOS[slug],
    svg: c.render(p),
    from: Math.min(...c.products.map((x) => x.price)),
  };
});

function Stars({ value }) {
  return (
    <span className="cg-stars" aria-hidden="true">
      <span style={{ width: `${((Number(value) || 0) / 5) * 100}%` }} />
    </span>
  );
}

export default function Products() {
  const [list, setList] = useState(SEED);

  useEffect(() => {
    fetchProducts({ featured: '1' })
      .then((p) => {
        const featured = (p || []).filter((x) => x.featured !== false);
        if (featured.length) setList(featured);
      })
      .catch(() => {});
  }, []);

  return (
    <section id="products" className="section rv" aria-labelledby="products-heading">
      <div className="wrap">
        <div className="section-head">
          <span className="kicker">Shop</span>
          <h2 id="products-heading">Shop by style</h2>
          <p>Start with a bestseller, or open a category and set colors, patches, names, and fit.</p>
        </div>
        <div className="pgrid">
          {list.slice(0, 8).map((p) => {
            const design = toDesign(p);
            const photo = Array.isArray(p.images) ? p.images[0] : '';
            return (
              <article key={p.slug} className="product glass">
                <a
                  className="product-media"
                  href={productHref(p.slug)}
                  aria-label={`View ${p.name}`}
                >
                  {photo ? (
                    <>
                      <img className="product-photo" src={photo} alt={p.image_alts?.[photo] || p.image_alt || p.name} />
                      {p.images[1] ? <img className="cg-photo cg-photo-hover" src={p.images[1]} alt="" /> : null}
                    </>
                  ) : (
                    <>
                      <div
                        className="pv product-front"
                        dangerouslySetInnerHTML={{ __html: jsvg(design) }}
                      />
                      <div
                        className="pv product-back"
                        aria-hidden="true"
                        dangerouslySetInnerHTML={{ __html: jsvg(design, { back: true }) }}
                      />
                    </>
                  )}
                  <OffBadge product={p} />
                </a>
                <div className="product-body">
                  <h3 className="product-name"><a href={productHref(p.slug)}>{p.name}</a></h3>
                  <p className="product-meta">{p.leather_label} · {p.color_name}</p>
                  <p className="product-rating" aria-label={p.reviews ? `${Number(p.rating).toFixed(1)} out of 5 stars from ${p.reviews} reviews` : 'No reviews yet'}>
                    {p.reviews ? (
                      <>
                        <Stars value={p.rating} />
                        <span>{Number(p.rating).toFixed(1)} ({p.reviews})</span>
                      </>
                    ) : (
                      <span>No reviews yet</span>
                    )}
                  </p>
                  <div className="product-foot">
                    <p className="product-price">From ${p.price} <WasPrice product={p} /></p>
                    <a className="product-cta" href={productHref(p.slug)}>View jacket</a>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
        <div className="more-link">
          <a className="btn" href="/varsity-jackets">View all varsity jackets</a>
        </div>
        <div className="sbt-grid shop-cats">
          {CATEGORY_LINKS.map((c) => (
            <a key={c.slug} className="sbt-card" href={`/${c.slug}`}>
              {c.photo ? (
                <img className="sbt-photo" src={c.photo} alt="" loading="lazy" />
              ) : (
                <div className="sbt-media" aria-hidden="true" dangerouslySetInnerHTML={{ __html: c.svg }} />
              )}
              <div className="sbt-label">
                <strong>{c.name}</strong>
                <span>{`From $${c.from}`}</span>
              </div>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
