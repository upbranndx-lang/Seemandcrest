export default function CategoryCards({ items }) {
  if (!items?.length) return null;
  return (
    <section className="cat-cards" aria-label="Shop by category">
      {items.map((item) => (
        <a key={item.slug} className={item.image ? 'cat-card glass' : 'cat-card cat-card-drawn glass'} href={`/${item.slug}`}>
          <span className="cat-card-media">
            {item.image ? (
              <img src={item.image} alt={item.imageAlt || item.name} />
            ) : item.svg ? (
              <span className="cat-card-svg" aria-hidden="true" dangerouslySetInnerHTML={{ __html: item.svg }} />
            ) : (
              <span className="cat-card-ph" aria-hidden="true" />
            )}
            <span className="cat-card-shade" aria-hidden="true" />
            <span className="cat-card-shop">Shop now</span>
          </span>
          <strong>{item.name}</strong>
          {item.blurb ? <span>{item.blurb}</span> : null}
        </a>
      ))}
    </section>
  );
}
