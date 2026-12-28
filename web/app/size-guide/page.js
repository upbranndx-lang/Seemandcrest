import Nav from '../../components/Nav';
import Footer from '../../components/Footer';
import Reveal from '../../components/Reveal';
import SizeFinder from '../../components/SizeFinder';
import { pageMetadata } from '../../components/ContentPage';
import { SITE } from '../../lib/seo';
import { SIZE_CHART, MEASURE_STEPS } from '../../lib/support';
import './size-guide.css';

const PATH = '/size-guide';
export const metadata = pageMetadata(
  PATH,
  'Jacket Size Guide',
  'Find your varsity, bomber, puffer or denim jacket size. Unisex XS–6XL size chart in inches and cm, how to measure, and a quick size finder.',
  ['varsity jacket size chart', 'letterman jacket sizing', 'jacket size guide'],
);

const FIT = [
  ['Varsity', 'Classic, slightly boxy fit at the hip. Size up one if you wear hoodies underneath.'],
  ['Bomber', 'Sits at the waist with ribbed cuffs. True to size for a light layer underneath.'],
  ['Puffer', 'Cut with room for layering. Size down one for a closer fit.'],
  ['Denim', 'Ends at the hip. True to size over a tee; size up over a sweater.'],
];

const crumbs = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: SITE },
    { '@type': 'ListItem', position: 2, name: 'Size Guide', item: `${SITE}${PATH}` },
  ],
};

export default function SizeGuidePage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(crumbs) }} />
      <Nav current={PATH} />
      <main id="top" className="size-page">
        <header className="size-hero wrap">
          <nav className="crumbs" aria-label="Breadcrumb">
            <ol>
              <li><a href="/">Home</a></li>
              <li aria-current="page">Size Guide</li>
            </ol>
          </nav>
          <span className="size-kicker">Fit guide</span>
          <h1>Jacket Size Guide</h1>
          <p>All Seam & Crest jackets are cut in unisex sizes from XS to 6XL. Measure yourself once, then use the finder or the chart below. Between sizes? Choose the larger one.</p>
          <div className="size-jumps">
            <a href="#finder">Size finder</a>
            <a href="#chart">Size chart</a>
            <a href="#measure">How to measure</a>
            <a href="/design-your-own/varsity-jackets">Made-to-measure</a>
          </div>
        </header>

        <section id="finder" className="size-block wrap" aria-labelledby="finder-h">
          <div className="size-head">
            <span className="size-kicker">Quick match</span>
            <h2 id="finder-h">Find your size in 10 seconds</h2>
            <p>Enter your chest measurement and how you like your jacket to fit.</p>
          </div>
          <SizeFinder />
        </section>

        <section id="chart" className="size-block wrap" aria-labelledby="chart-h">
          <div className="size-head">
            <span className="size-kicker">Chart</span>
            <h2 id="chart-h">Unisex size chart</h2>
            <p>Garment measurements in inches, with centimetres in brackets. Chest is the body measurement each size fits.</p>
          </div>
          <div className="size-table-wrap">
            <table className="size-table">
              <thead>
                <tr>
                  <th>Size</th>
                  <th>Chest up to</th>
                  <th>Shoulder</th>
                  <th>Sleeve</th>
                  <th>Body length</th>
                </tr>
              </thead>
              <tbody>
                {SIZE_CHART.map(([size, chest, shoulder, sleeve, length]) => (
                  <tr key={size}>
                    <th scope="row">{size}</th>
                    <td>{chest}" <small>({Math.round(chest * 2.54)})</small></td>
                    <td>{shoulder}" <small>({Math.round(shoulder * 2.54)})</small></td>
                    <td>{sleeve}" <small>({Math.round(sleeve * 2.54)})</small></td>
                    <td>{length}" <small>({Math.round(length * 2.54)})</small></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="size-note">If you are between sizes, choose the larger one. If a delivered jacket has a size issue, contact us within 7 days.</p>
        </section>

        <section id="measure" className="size-block wrap" aria-labelledby="measure-h">
          <div className="size-head">
            <span className="size-kicker">Measure</span>
            <h2 id="measure-h">How to measure</h2>
            <p>Use a soft tape measure over a thin T-shirt. Ask a friend to help for the most accurate result.</p>
          </div>
          <ol className="size-steps">
            {MEASURE_STEPS.map(([title, text], index) => (
              <li key={title}>
                <span>{String(index + 1).padStart(2, '0')}</span>
                <h3>{title}</h3>
                <p>{text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section id="fit" className="size-block wrap" aria-labelledby="fit-h">
          <div className="size-head">
            <span className="size-kicker">By style</span>
            <h2 id="fit-h">Fit by style</h2>
            <p>The same size chart applies, but each cut sits a little differently on the body.</p>
          </div>
          <div className="size-fits">
            {FIT.map(([title, text]) => (
              <article key={title}>
                <h3>{title}</h3>
                <p>{text}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="size-cta">
          <div className="wrap">
            <h2>Not a standard size?</h2>
            <p>Choose made-to-measure in the design lab and we cut your jacket to your exact measurements.</p>
            <div className="size-cta-actions">
              <a className="btn acc" href="/design-your-own/varsity-jackets">Open the design lab</a>
              <a className="btn ghost" href="/contact-us">Ask a sizing question</a>
            </div>
          </div>
        </section>
      </main>
      <Footer />
      <Reveal />
    </>
  );
}
