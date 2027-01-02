import { productHref } from '../lib/products';
import { renderForStyle } from '../lib/categories';
import WasPrice, { OffBadge } from './WasPrice';

export default function RelatedProducts({ products, categoryName, categoryHref, style }) {
  if (!products?.length) return null;
  const render = renderForStyle(style);
  return (
    <section className="pp-related" aria-labelledby="pp-related-heading">
      <div className="pp-related-head">
        <h2 id="pp-related-heading">More from {categoryName}</h2>
        {categoryHref ? <a href={categoryHref}>View all</a> : null}
      </div>
      <div className="cg-grid">
        {products.map((product) => {
          const photo = product.images?.[0];
          const hover = product.images?.[1];
          return (
            <article key={product.slug} className="cg-card">
              <a className="cg-media" href={productHref(product.slug)} aria-label={`View ${product.name}`}>
                {photo ? (
                  <>
                    <img className="cg-photo" src={photo} alt={product.image_alts?.[photo] || product.image_alt || product.name} />
                    {hover ? <img className="cg-photo cg-photo-hover" src={hover} alt="" /> : null}
                  </>
                ) : (
                  <div className="pv" dangerouslySetInnerHTML={{ __html: render(product) }} />
                )}
                <OffBadge product={product} />
              </a>
              <div className="cg-body">
                <h3 className="cg-name"><a href={productHref(product.slug)}>{product.name}</a></h3>
                <p className="cg-meta">{[product.material || product.mat, product.colorName].filter(Boolean).join(' · ')}</p>
                {product.reviews ? (
                  <p className="cg-rating" aria-label={`${Number(product.rating).toFixed(1)} out of 5 stars from ${product.reviews} reviews`}>
                    <span className="cg-stars" aria-hidden="true"><span style={{ width: `${((Number(product.rating) || 0) / 5) * 100}%` }} /></span>
                    <span>{Number(product.rating).toFixed(1)} ({product.reviews})</span>
                  </p>
                ) : (
                  <p className="cg-rating">No reviews yet</p>
                )}
                <div className="cg-foot">
                  <p className="cg-price">${product.price} <WasPrice product={product} /></p>
                  <a className="cg-cta" href={productHref(product.slug)}>View jacket</a>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
