import { HERO } from '../lib/hero-config';

const DESIGN = '/design-your-own/varsity-jackets';

export default function Hero() {
  return (
    <section className="hero hero-banner" id="top" aria-labelledby="hero-heading">
      <picture>
        <source media="(max-width: 640px)" srcSet="/images/seam&crest-hero-banner-mobile.webp" width="941" height="1672" />
        <img
          className="hero-banner-photo"
          src="/images/hero-banner.webp"
          alt="Three people wearing green and black varsity jackets with a chenille F over white hoodies"
          width="1918"
          height="930"
          fetchPriority="high"
        />
      </picture>
      <div className="hero-banner-shade" aria-hidden="true" />
      <div className="hero-banner-copy wrap">
        <p className="hero-kicker">Seam &amp; Crest · Made to order</p>
        <h1 id="hero-heading">Custom varsity jackets crafted with wool &amp; leather</h1>
        <p className="hero-lead">
          Made-to-order letterman jackets with chenille patches, embroidery, rib-knit trim, and your colors — for schools, teams, and individuals.
        </p>
        <p className="hero-note">
          Proof before production. Usually ready in {HERO.productionDays} days. Ships worldwide.
        </p>
        <div className="hero-actions">
          <a className="btn acc" href={DESIGN}>Design your jacket</a>
          <a className="btn hero-secondary" href="/varsity-jackets">Explore varsity jackets</a>
        </div>
      </div>
    </section>
  );
}
