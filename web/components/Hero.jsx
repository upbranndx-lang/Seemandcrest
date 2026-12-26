'use client';
import { useEffect, useRef, useState } from 'react';
import { HERO, formatCount } from '../lib/hero-config';
import { fetchReviews } from '../lib/api';

const DESIGN = '/design-your-own/varsity-jackets';
// Cloth colors for the hero photo. White leaves the photo's own cream as it is.
const CLOTH = ['#ffffff', '#8d1f2f', '#2f4a86', '#68724a'];

export default function Hero() {
  const visual = useRef(null);
  const from = useRef(null);
  const to = useRef(null);
  const scan = useRef(null);
  const [reviewStats, setReviewStats] = useState(null);

  useEffect(() => {
    fetchReviews()
      .then((reviews) => {
        if (!reviews.length) return setReviewStats({ count: 0, rating: 0 });
        const rating = reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length;
        setReviewStats({ count: reviews.length, rating });
      })
      .catch(() => setReviewStats({ count: 0, rating: 0 }));
  }, []);

  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
    const timing = { duration: 1300, easing: 'cubic-bezier(.65,0,.3,1)', fill: 'both' };
    let i = 0;
    const t = setInterval(() => {
      from.current.style.backgroundColor = CLOTH[i];
      i = (i + 1) % CLOTH.length;
      to.current.style.backgroundColor = CLOTH[i];
      visual.current.style.setProperty('--glow', CLOTH[i]);
      // Old color leaves as the new one arrives, with the light line on the seam between them.
      from.current.animate([{ clipPath: 'inset(0 0 0 0)' }, { clipPath: 'inset(100% 0 0 0)' }], timing);
      to.current.animate([{ clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0 0)' }], timing);
      scan.current.animate([
        { transform: 'translateY(-25%)', opacity: 0 },
        { opacity: 1, offset: 0.15 },
        { opacity: 1, offset: 0.85 },
        { transform: 'translateY(25%)', opacity: 0 },
      ], timing);
    }, 3800);
    return () => clearInterval(t);
  }, []);

  function tilt(e) {
    if (e.pointerType !== 'mouse') return;
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--tx', (e.clientX - r.left) / r.width - 0.5);
    e.currentTarget.style.setProperty('--ty', (e.clientY - r.top) / r.height - 0.5);
  }
  function untilt(e) {
    e.currentTarget.style.setProperty('--tx', 0);
    e.currentTarget.style.setProperty('--ty', 0);
  }

  return (
    <section className="hero" id="top" aria-labelledby="hero-heading">
      <div className="hero-copy glass">
        <p className="hero-kicker">Seam &amp; Crest · Made to order</p>
        <h1 id="hero-heading">Custom varsity and letterman jackets.</h1>
        <p className="hero-meta">
          <span>Ships worldwide</span>
          <span>From ${HERO.fromPrice}</span>
        </p>
        <p className="hero-lead">
          Melton wool, leather sleeves, chenille letters, and your colors. Design it online, then we cut it to order. Production usually takes {HERO.productionDays} days.
        </p>
        <div className="hero-actions">
          <a className="btn acc" href={DESIGN}>Design your jacket</a>
          <a className="btn hero-secondary" href="#products">Shop bestsellers</a>
        </div>
        <p className="hero-stats">
          {formatCount(HERO.jacketsMade)} jackets made
          <span aria-hidden="true"> · </span>
          {formatCount(HERO.happyCustomers)} happy customers
          <span aria-hidden="true"> · </span>
          {formatCount(HERO.countries)} countries
        </p>
        {reviewStats?.count ? (
          <p className="hero-rating">
            <span className="hero-stars" aria-hidden="true">★★★★★</span>
            <span>{reviewStats.rating.toFixed(1)}/5 from {formatCount(reviewStats.count)} {reviewStats.count === 1 ? 'review' : 'reviews'}</span>
          </p>
        ) : null}
      </div>
      <div className="hero-visual glass" ref={visual} onPointerMove={tilt} onPointerLeave={untilt}>
        <div className="hero-jacket">
          <div className="hero-tilt">
            <div className="hero-photo">
              <img
                src="/images/hero-jacket.webp"
                alt="Varsity jacket with leather sleeves, a chenille letter A, and embroidered eagle and lion patches"
                width="1121"
                height="1127"
                fetchPriority="high"
              />
              <span className="hero-cloth" ref={from} />
              <span className="hero-cloth" ref={to} />
              <span className="hero-light"><i ref={scan} /></span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
