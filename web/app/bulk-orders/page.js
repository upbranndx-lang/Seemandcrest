import Nav from '../../components/Nav';
import Footer from '../../components/Footer';
import Reveal from '../../components/Reveal';
import EnquiryForm from '../../components/EnquiryForm';
import { pageMetadata } from '../../components/ContentPage';
import { BULK_TIERS } from '../../lib/support';
import { CONTACT_EMAIL } from '../../lib/config';
import { SITE } from '../../lib/seo';
import './bulk-orders.css';

const PATH = '/bulk-orders';
export const metadata = pageMetadata(
  PATH,
  'Bulk & Team Orders',
  'Custom varsity, bomber, puffer and denim jackets in bulk for schools, teams, companies and private-label brands. Volume pricing from 10 jackets, free design proof.',
  ['bulk varsity jackets', 'team letterman jackets', 'wholesale custom jackets', 'private label jackets'],
);

const FACTS = [
  ['10+', 'Jackets to start a bulk order'],
  ['Free', 'Design proof before production'],
  ['Names', 'And numbers on each jacket'],
  ['3–5 wks', 'Bulk production time'],
];

const SEGMENTS = [
  {
    title: 'Schools & Teams',
    text: 'Letterman jackets for graduating classes, sports teams, bands and clubs — each with its own name and number.',
    image: '/images/bulk-school-team.webp',
    alt: 'Three teammates standing together in matching green varsity jackets with numbers on the back',
    points: ['Individual names and numbers', 'School crest digitized once, reused every year', 'Size kits for fitting days'],
  },
  {
    title: 'Corporate',
    text: 'Branded jackets for staff, events and client gifts in your brand colours.',
    image: '/images/bulk-company-crew.webp',
    alt: 'Three colleagues standing together in matching navy bomber jackets',
    points: ['Logo embroidery or chenille', 'Mixed styles in one order', 'Gift-ready packaging on request'],
  },
  {
    title: 'Private Label',
    text: 'Your brand, made by our workshop — from sample to production run.',
    image: '/images/bulk-private-crew.webp',
    alt: 'A group standing together in matching burgundy varsity jackets',
    points: ['Custom woven labels and hang tags', 'Sampling before production', 'Repeatable specs for re-orders'],
  },
];

const PROCESS = [
  ['Send your brief', 'Quantity, style, colours, logo and deadline.'],
  ['Free proof & quote', 'Within 24–48 hours, with per-jacket pricing.'],
  ['Sample (optional)', 'A physical sample for orders of 50+.'],
  ['Production', '3–5 weeks depending on quantity.'],
  ['Delivery', 'One shipment, or split by location.'],
];

export default function BulkOrdersPage() {
  const crumbs = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: SITE },
      { '@type': 'ListItem', position: 2, name: 'Bulk & Team Orders', item: `${SITE}${PATH}` },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(crumbs) }} />
      <Nav current={PATH} />
      <main id="top" className="bulk">
        <section className="bulk-hero">
          <div className="wrap">
            <div className="bulk-hero-copy">
              <nav className="crumbs" aria-label="Breadcrumb">
                <ol>
                  <li><a href="/">Home</a></li>
                  <li aria-current="page">Bulk & Team Orders</li>
                </ol>
              </nav>
              <span className="kicker">Schools, teams and companies</span>
              <h1>Jackets for the whole group</h1>
              <p>One shared design, made to the same standard, with a name or number on each jacket. Bulk orders start at 10 jackets, and the design proof is free.</p>
              <div className="bulk-hero-actions">
                <a className="btn acc" href="#quote">Get a quote</a>
                <a className="btn" href="#pricing">Volume pricing</a>
                <a className="btn" href="#process">How it works</a>
              </div>
            </div>
            <figure className="bulk-hero-photo">
              <img
                src="/images/bulk-varsity-team.webp"
                alt="A group of students standing together on stone steps in matching green varsity jackets"
                width="1280"
                height="720"
              />
              <figcaption>One design. A jacket for every person in the group.</figcaption>
            </figure>
          </div>
        </section>

        <section className="bulk-facts" aria-label="Bulk order basics">
          <div className="wrap bulk-facts-grid">
            {FACTS.map(([value, label]) => (
              <div key={label}>
                <strong>{value}</strong>
                <span>{label}</span>
              </div>
            ))}
          </div>
        </section>

        <section id="who" className="bulk-sec rv" aria-labelledby="who-h">
          <div className="wrap">
            <div className="bulk-head">
              <span className="kicker">Who we make for</span>
              <h2 id="who-h">Schools, staff and your own label</h2>
              <p>Each order is cut for the group: shared colours and crest, then the details that belong to one person.</p>
            </div>
            <div className="bulk-cards">
              {SEGMENTS.map((item) => (
                <article key={item.title}>
                  <img src={item.image} alt={item.alt} width="1152" height="864" />
                  <div>
                    <h3>{item.title}</h3>
                    <p>{item.text}</p>
                    <ul>
                      {item.points.map((point) => <li key={point}>{point}</li>)}
                    </ul>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="bulk-sec rv" aria-labelledby="look-h">
          <div className="wrap bulk-look">
            <div className="bulk-look-photos">
              <img
                src="/images/bulk-private-label.webp"
                alt="A row of matching burgundy varsity jackets hanging together before a group order"
                width="1152"
                height="864"
              />
              <img
                src="/images/bulk-atelier-detail.webp"
                alt="Hands setting a chenille letter onto a green varsity jacket"
                width="1152"
                height="864"
              />
            </div>
            <div className="bulk-look-copy">
              <span className="kicker">Made as a set</span>
              <h2 id="look-h">The group matches. Each jacket is still personal.</h2>
              <p>We digitize the crest once, then add names, numbers and sizes jacket by jacket. You see a free proof before anything goes into production.</p>
              <ul className="bulk-checks">
                <li>Proof before production</li>
                <li>Sizes from XS to 6XL</li>
                <li>One shipment, or split by location</li>
              </ul>
            </div>
          </div>
        </section>

        <section id="pricing" className="bulk-sec rv" aria-labelledby="pricing-h">
          <div className="wrap">
            <div className="bulk-head">
              <span className="kicker">Volume pricing</span>
              <h2 id="pricing-h">The more jackets, the lower the base price</h2>
              <p>These rates apply to the jacket base price. Names, numbers and personalization can still be added.</p>
            </div>
            <div className="bulk-tiers">
              {BULK_TIERS.map(([qty, rate, included]) => (
                <article key={qty}>
                  <span>{qty}</span>
                  <strong>{rate}</strong>
                  <p>{included}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="process" className="bulk-sec rv" aria-labelledby="process-h">
          <div className="wrap">
            <div className="bulk-head">
              <span className="kicker">How it works</span>
              <h2 id="process-h">From brief to one delivery</h2>
              <p>You send the group details. We reply with a proof and a quote, then make the run.</p>
            </div>
            <ol className="bulk-steps">
              {PROCESS.map(([title, text], i) => (
                <li key={title}>
                  <span>{i + 1}</span>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="quote" className="bulk-sec rv" aria-labelledby="quote-h">
          <div className="wrap bulk-quote">
            <div>
              <div className="bulk-head bulk-head-left">
                <span className="kicker">Request a quote</span>
                <h2 id="quote-h">Tell us about the group</h2>
                <p>We reply with a proof and pricing within one business day.</p>
              </div>
              <EnquiryForm kind="bulk" />
            </div>
            <aside className="bulk-aside">
              <img
                src="/images/bulk-school-team.webp"
                alt="Three teammates standing together in matching varsity jackets with numbers on the back"
                width="1152"
                height="864"
              />
              <h3>What to include</h3>
              <ul className="bulk-checks">
                <li>Your logo or crest, in any format</li>
                <li>Body, sleeve and trim colours</li>
                <li>Approximate size breakdown</li>
                <li>Names and numbers, if any</li>
                <li>The date you need the jackets</li>
              </ul>
              <p>Prefer email? Write to <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.</p>
            </aside>
          </div>
        </section>
      </main>
      <Footer />
      <Reveal />
    </>
  );
}
