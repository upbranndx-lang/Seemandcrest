'use client';
import VarsityDesigner from './VarsityDesigner';
import Order from './Order';
import { SEED } from '../lib/seed';
import { go } from '../lib/store';

const LAB_STEPS = [
  { t: 'Pick a build', d: 'Wool, leather, satin, fleece and more.' },
  { t: 'Set the colours', d: 'Body, sleeves, knit, buttons and lining.' },
  { t: 'Make it yours', d: 'Add names, letters, symbols or your own art.' },
  { t: 'Size and order', d: 'Add each jacket to the cart, then order them together.' },
];

const LAB_POINTS = [
  { t: 'The price is the real price', d: 'It updates with every choice you make and shows what each part costs.' },
  { t: 'Only varsity options', d: 'Every material, collar and cuff here belongs on a letterman jacket.' },
  { t: 'One page, one order', d: 'Design as many as ten jackets, then send them all in a single order on this page.' },
  { t: 'A size that fits', d: 'Use the size guide, or enter your own measurements in the Size tab.' },
];

const LAB_FAQS = [
  {
    q: 'Is this only for varsity / letterman jackets?',
    a: 'Yes. This lab is locked to varsity so you never get lost in bomber or biker options. Every control is letterman-relevant.',
  },
  {
    q: 'Why don’t I see crossed-out “sale” prices?',
    a: 'We show the real running total as you configure. No fake discounts, no bait from-prices that jump at checkout.',
  },
  {
    q: 'Can I start from a jacket I saw on the homepage?',
    a: 'Yes. Product and silhouette links open this lab with that colorway or type preloaded. Change anything from there.',
  },
  {
    q: 'Do you send a design proof?',
    a: 'The live preview plus your order summary are the proof. Leave a note at checkout if you need an embroidery sheet before cut.',
  },
  {
    q: 'Can I change an order after placing it?',
    a: 'Within 24 hours and before production starts, message us with your order ID. After cut begins, materials are committed.',
  },
  {
    q: 'Is custom sizing available?',
    a: 'Yes. Use standard US unisex sizes, or enter measurements in the Size tab for a made-to-measure fit.',
  },
];

export default function DesignLab({ start, type }) {
  const TYPE_LABELS = {
    'wool-leather': 'Wool & leather',
    'all-leather': 'All-leather varsity',
    'all-wool': 'All-wool varsity',
    retro: 'Retro letterman',
  };
  const startLabel = start
    ? SEED.find((p) => p.slug === start)?.name
    : type
      ? TYPE_LABELS[type] || type.replace(/-/g, ' ')
      : null;

  return (
    <div className="lab">
      <section className="wrap lab-hero">
        <div className="lab-hero-text lab-glass">
          <h1>Design your own varsity jacket</h1>
          <p>
            {startLabel ? (
              <>
                Starting from <strong>{startLabel}</strong>. Change anything you like, watch the jacket and
                the price update, then order it on this page.
              </>
            ) : (
              <>Choose the materials, colours and patches, watch the jacket and the price update, then order it on this page.</>
            )}
          </p>
          <div className="lab-hero-row">
            <button type="button" className="btn acc" onClick={() => go('vd')}>Start designing</button>
            <button type="button" className="btn" onClick={() => go('order')}>Go to order form</button>
          </div>
        </div>
        <img src="/images/creation-group.jpg" fetchPriority="high" width="1152" height="864" alt="Three friends wearing varsity jackets in navy, green and burgundy" />
        <ol className="lab-glass">
          {LAB_STEPS.map((s) => (
            <li key={s.t}>
              <strong>{s.t}</strong>
              <span>{s.d}</span>
            </li>
          ))}
        </ol>
      </section>

      <VarsityDesigner />

      <Order />

      <section className="wrap lab-why">
        <img src="/images/creation-back.jpg" width="1152" height="864" loading="lazy" alt="Blue and gold varsity jacket with Dream Big stitched across the back" />
        <div className="lab-glass">
          <h2>Made to order, priced as you build</h2>
          <ul>
            {LAB_POINTS.map((p) => (
              <li key={p.t}>
                <strong>{p.t}</strong>
                <span>{p.d}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="wrap lab-faq lab-glass" id="lab-faq" aria-labelledby="lab-faq-heading">
        <div>
          <h2 id="lab-faq-heading">Questions before you order</h2>
          <p>Something else on your mind? <a href="/contact-us">Contact us</a> and we will help.</p>
        </div>
        <div className="faq">
          {LAB_FAQS.map((item) => (
            <details key={item.q}>
              <summary>{item.q}</summary>
              <p>{item.a}</p>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
