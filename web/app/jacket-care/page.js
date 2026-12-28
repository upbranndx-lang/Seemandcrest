import Nav from '../../components/Nav';
import Footer from '../../components/Footer';
import Reveal from '../../components/Reveal';
import { pageMetadata } from '../../components/ContentPage';
import { SITE } from '../../lib/seo';
import './jacket-care.css';

const PATH = '/jacket-care';
export const metadata = pageMetadata(
  PATH,
  'Varsity Jacket Care Guide',
  'How to clean, store, and look after a wool and leather varsity jacket. Spot clean, hang the jacket, and use a leather specialist. Never machine wash.',
  ['varsity jacket care', 'letterman jacket cleaning', 'wool leather jacket care'],
);

const EVERYDAY = [
  ['01', 'Avoid frequent washing', 'A varsity jacket does not need a full clean after every wear. Brush off dust and spot clean marks instead of soaking the wool.'],
  ['02', 'Hang it properly', 'Use a wide hanger so the shoulders keep their shape. Do not leave the jacket crumpled on a chair or packed in a tight bag.'],
  ['03', 'Keep it dry', 'If the jacket gets wet, hang it in a ventilated room and let it dry naturally. Keep it away from radiators and long periods of direct heat.'],
  ['04', 'Brush the wool', 'A soft clothes brush lifts dust from melton wool and keeps the surface even. Work in the direction of the fibres.'],
];

const CLEANING = [
  ['Spot cleaning', 'Dab marks with a barely damp cloth. Do not rub hard, and do not soak the wool body. Let the spot dry before you wear the jacket again.'],
  ['Leather sleeve care', 'Wipe leather with a dry cloth. Condition it a couple of times a year so it stays supple. Keep oils and conditioner off the wool and rib trim.'],
  ['Professional cleaning', 'Have the jacket cleaned by a leather specialist. Never machine wash a wool and leather varsity jacket, and do not put it in a household dryer.'],
];

const STORAGE = [
  ['Hang from a hanger', 'Store the jacket on a wide hanger in a cool, dry cupboard. This keeps the shoulders and rib hem in shape.'],
  ['Avoid tight folding', 'A long fold can crease wool and leather. If you must pack it, fold loosely and reshape it when you unpack.'],
  ['Use a garment bag', 'A breathable garment bag keeps dust off. Skip sealed plastic, which can trap moisture against the wool.'],
];

const MATERIALS = [
  ['Wool', 'Brush the body, spot clean marks, and hang the jacket after wear. Melton wool holds its shape when it is not soaked or crushed.'],
  ['Leather', 'Wipe the sleeves, condition them a couple of times a year, and keep them away from long heat. Dry leather can crack.'],
  ['Lining and trim', 'Check the lining and rib collar, cuffs, and hem for marks. Spot clean trim gently and let it dry before hanging the jacket.'],
];

const FAQS = [
  ['Can I machine wash a varsity jacket?', 'No. Wool and leather varsity jackets should never go in a washing machine or dryer. Spot clean, then use a leather specialist when a full clean is needed.'],
  ['How often should I clean it?', 'Brush and air the jacket after wear. Spot clean marks as they appear. A professional clean is only needed when the jacket is heavily soiled.'],
  ['How should I store it between seasons?', 'Clean it first, hang it on a wide hanger, and cover it with a breathable garment bag in a dry cupboard.'],
  ['What if the leather sleeves feel dry?', 'Wipe them clean, then apply a leather conditioner made for jackets. Keep conditioner off the wool body and chenille.'],
  ['Can I iron a varsity jacket?', 'Do not iron leather or chenille. If the wool needs pressing, use a cool iron with a cloth, or ask a specialist.'],
];

const json = {
  '@context': 'https://schema.org',
  '@type': 'HowTo',
  name: 'Varsity jacket care guide',
  description: 'How to clean, store, and look after a wool and leather varsity jacket.',
  url: `${SITE}${PATH}`,
  step: EVERYDAY.map(([name, text]) => ({ '@type': 'HowToStep', name: name.replace(/^\d+\s*/, ''), text })),
};

export default function JacketCarePage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(json) }} />
      <Nav current={PATH} />
      <main id="top" className="care-page">
        <header className="care-hero">
          <img src="/images/creation-back.jpg" alt="Back of a custom varsity jacket" />
          <div className="wrap">
            <nav className="crumbs" aria-label="Breadcrumb">
              <ol>
                <li><a href="/">Home</a></li>
                <li aria-current="page">Jacket Care</li>
              </ol>
            </nav>
            <span className="care-kicker">Care guide</span>
            <h1>Varsity Jacket Care Guide</h1>
            <p>Wool, leather, and rib trim last longer when the jacket is hung, spot cleaned, and kept dry. Never machine wash a letterman.</p>
          </div>
        </header>

        <section className="care-split wrap">
          <div className="care-split-media">
            <img src="/images/mat-melton-wool.jpg" alt="Melton wool used on varsity jackets" />
          </div>
          <div>
            <span className="care-kicker">Why it matters</span>
            <h2>Why varsity jacket care matters</h2>
            <p>A made-to-order jacket is built from wool, leather, and knit trim. Those materials keep their colour and shape when they are cleaned gently and stored well. Hard washing, heat, and tight folds wear them out faster.</p>
            <p>A few simple habits after each wear keep the jacket ready for the next season.</p>
          </div>
        </section>

        <section className="care-block">
          <div className="wrap">
            <div className="care-head">
              <span className="care-kicker">Daily habits</span>
              <h2>Everyday varsity jacket care</h2>
            </div>
            <div className="care-steps">
              {EVERYDAY.map(([num, title, text]) => (
                <article key={title}>
                  <span>{num}</span>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="care-split wrap care-split-flip">
          <div>
            <span className="care-kicker">Cleaning</span>
            <h2>How to clean a varsity jacket</h2>
            <div className="care-clean">
              {CLEANING.map(([title, text]) => (
                <article key={title}>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </article>
              ))}
            </div>
          </div>
          <div className="care-split-media">
            <img src="/images/mat-full-grain-leather.jpg" alt="Leather used on varsity jacket sleeves" />
          </div>
        </section>

        <section className="care-block">
          <div className="wrap">
            <div className="care-head">
              <span className="care-kicker">Storage</span>
              <h2>How to store your varsity jacket</h2>
            </div>
            <div className="care-cards care-cards-3">
              {STORAGE.map(([title, text], index) => (
                <article key={title}>
                  <span>{String(index + 1).padStart(2, '0')}</span>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="care-block">
          <div className="wrap">
            <div className="care-head">
              <span className="care-kicker">Materials</span>
              <h2>Caring for varsity jacket materials</h2>
            </div>
            <div className="care-cards care-cards-3">
              {MATERIALS.map(([title, text]) => (
                <article key={title}>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="care-block">
          <div className="wrap">
            <div className="care-head">
              <span className="care-kicker">Questions</span>
              <h2>Varsity jacket care FAQs</h2>
            </div>
            <div className="faq care-faq">
              {FAQS.map(([question, answer]) => (
                <details key={question}>
                  <summary>{question}</summary>
                  <p>{answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="care-cta">
          <div className="wrap">
            <h2>Keep your varsity jacket looking its best</h2>
            <p>Brush it, hang it, and spot clean marks as they appear. If you need a size check or a repair after delivery, contact us within 7 days.</p>
            <div className="care-cta-actions">
              <a className="btn acc" href="/varsity-jackets">Explore varsity jackets</a>
              <a className="btn ghost" href="/contact-us">Contact us</a>
            </div>
          </div>
        </section>
      </main>
      <Footer />
      <Reveal />
    </>
  );
}
