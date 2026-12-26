const POINTS = [
  {
    title: 'Full custom options',
    body: 'Colors, sleeve materials, rib trim, patches, names, and numbers.',
    icon: (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 3.5 4.8 7.2v9.6L12 20.5l7.2-3.7V7.2L12 3.5Z" />
        <path d="M12 12 4.8 7.2M12 12l7.2-4.8M12 12v8.5" />
      </svg>
    ),
  },
  {
    title: 'Built to last',
    body: 'Melton wool, leather options, and stitched chenille and embroidery.',
    icon: (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 3.2 19 6v5.4c0 4.3-2.8 7.4-7 8.4-4.2-1-7-4.1-7-8.4V6l7-2.8Z" />
        <path d="m8.8 12.1 2.2 2.2 4.3-4.4" />
      </svg>
    ),
  },
  {
    title: 'No minimum order',
    body: 'One jacket for yourself, or a full set for a school or team.',
    icon: (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M8.2 8.2a3.8 3.8 0 1 1 7.6 0" />
        <path d="M5.4 19.2c.5-3.2 3-5.1 6.6-5.1s6.1 1.9 6.6 5.1" />
        <path d="M16.8 7.4a2.7 2.7 0 1 1 3.4 2.6" />
        <path d="M18.6 14.4c1.7.5 2.9 1.8 3.3 3.6" />
      </svg>
    ),
  },
  {
    title: 'Clear timelines',
    body: 'Made to order in about 10–12 days, then tracked shipping.',
    icon: (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="8.2" />
        <path d="M12 7.6V12l3.1 2" />
      </svg>
    ),
  },
];

export default function Trust() {
  return (
    <section className="trust rv" aria-labelledby="trust-heading">
      <div className="wrap">
        <div className="section-head">
          <span className="kicker">Why order here</span>
          <h2 id="trust-heading">Made for one jacket or a full team</h2>
          <p>Custom options, honest production time, and no minimum order, whether you need one jacket or a set for a school.</p>
        </div>
        <div className="trust-row">
          {POINTS.map((point) => (
            <article className="glass trust-card" key={point.title}>
              <span className="trust-icon">{point.icon}</span>
              <h3>{point.title}</h3>
              <p>{point.body}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
