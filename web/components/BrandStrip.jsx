const BRANDS = [
  { name: 'Northline Club', src: '/images/brands/northline-club.png' },
  { name: 'Cedar & Hide', src: '/images/brands/cedar-hide.png' },
  { name: 'Harbor Row', src: '/images/brands/harbor-row.png' },
  { name: 'Red Oak Goods', src: '/images/brands/red-oak-goods.png' },
  { name: 'Pine Street', src: '/images/brands/pine-street.png' },
  { name: 'Lakeshore Co.', src: '/images/brands/lakeshore-co.png' },
  { name: 'Maple Yard', src: '/images/brands/maple-yard.png' },
  { name: 'Iron Twill', src: '/images/brands/iron-twill.png' },
];

function LogoRow({ hidden }) {
  return (
    <ul className="brand-slider-row" aria-hidden={hidden || undefined}>
      {BRANDS.map((brand) => (
        <li key={`${hidden ? 'loop-' : ''}${brand.src}`}>
          <span className="brand-chip glass">
            <img src={brand.src} alt={hidden ? '' : brand.name} />
          </span>
        </li>
      ))}
    </ul>
  );
}

export default function BrandStrip() {
  return (
    <section className="brand-strip rv" aria-labelledby="brand-strip-heading">
      <div className="wrap brand-strip-head">
        <span className="kicker">Made for groups</span>
        <h2 id="brand-strip-heading">Schools, teams, and local brands</h2>
        <p>Clubs, campuses, and small labels use the same made-to-order jackets, with names, numbers, and colors set for the group.</p>
      </div>
      <div className="brand-slider" aria-label="Brand logos">
        <div className="brand-slider-track">
          <LogoRow />
          <LogoRow hidden />
        </div>
      </div>
    </section>
  );
}
