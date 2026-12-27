import { productHref } from '../lib/products';
import { renderForStyle } from '../lib/categories';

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
              </a>
              <h3 className="cg-name"><a href={productHref(product.slug)}>{product.name}</a></h3>
              <p className="cg-meta">{product.colorName}</p>
              <p className="cg-price">${product.price}</p>
            </article>
          );
        })}
      </div>
    </section>
  );
}
