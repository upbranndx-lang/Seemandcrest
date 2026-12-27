const BRANDS = [
  { name: 'Westbrook Academy', src: '/images/brands/westbrook_academy.png' },
  { name: 'UrbanFit', src: '/images/brands/urbanfit.png' },
  { name: 'Titans Basketball', src: '/images/brands/titans_basketball.png' },
  { name: 'ThreadCo', src: '/images/brands/threadco.png' },
  { name: 'Taco Town', src: '/images/brands/taco_town.png' },
  { name: 'Summit Sports Club', src: '/images/brands/summit_sports_club.png' },
  { name: 'Riverview High School', src: '/images/brands/riverview_high_school.png' },
  { name: 'Combaxx Fitness', src: '/images/brands/COMBAXX_FITNESS_black_transparent.png' },
  { name: 'Riverside Basketball', src: '/images/brands/riverside_basketball.png' },
  { name: 'ProSports Club', src: '/images/brands/prosports_club.png' },
  { name: 'Pizza Zone', src: '/images/brands/pizza_zone.png' },
  { name: 'NovaWear', src: '/images/brands/novawear.png' },
  { name: 'Lakeside College', src: '/images/brands/lakeside_college.png' },
  { name: 'Burger Hub', src: '/images/brands/burger_hub.png' },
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
