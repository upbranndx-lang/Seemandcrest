import ReviewCards from './ReviewCards';
import { fetchReviews } from '../lib/api';

const WHY = [
  ['01', 'Made to order', 'Every jacket is cut after you order. Production usually takes 10–12 days once you approve the proof.'],
  ['02', 'Proof before we cut', 'You see the design proof first. Colours, letters, names and patches are confirmed before production starts.'],
  ['03', 'Honest sizing', 'Unisex XS to 6XL, with a size chart on every product. Made-to-measure is available if you send measurements.'],
  ['04', 'One jacket or a team', 'There is no minimum order. Schools and clubs can share one design and still put a name and number on each jacket.'],
];

const FALLBACK_FAQ = [
  ['What is the difference between a varsity and a letterman jacket?', 'They are the same jacket. “Letterman” comes from the chenille letter students earned for sports and activities.'],
  ['Can I add my school name, letter and number?', 'Yes. Chenille letters, embroidered names, sleeve numbers and back arch lettering are available. We send a design proof before production.'],
  ['How long does a custom varsity jacket take?', 'Production usually takes 10–12 days after you approve the proof, then 3–10 business days for tracked shipping.'],
  ['What sizes are available?', 'Unisex XS to 6XL, plus made-to-measure if you send chest, sleeve and length measurements.'],
  ['Is there a minimum order?', 'No. You can order one jacket, or a matching set for a team, class or club.'],
  ['What if the size is not right?', 'Contact us within 7 days of delivery and we will help you sort out the size issue.'],
];

export default async function CategoryHubSections({ category }) {
  const faqs = (category.faq || []).length ? category.faq : FALLBACK_FAQ;
  let reviews = [];
  try {
    reviews = await fetchReviews({ limit: 3 });
  } catch {
    reviews = [];
  }

  return (
    <>
      <section className="cat-hub-intro" aria-labelledby="cat-hub-intro-heading">
        <div className="wrap glass cat-hub-intro-panel">
          <p className="cat-hub-kicker">Made to order</p>
          <h2 id="cat-hub-intro-heading">Your home for {category.name.toLowerCase()}</h2>
          <p>{category.intro || category.description}</p>
        </div>
      </section>

      <section className="cat-hub-why" aria-labelledby="cat-hub-why-heading">
        <div className="wrap">
          <p className="cat-hub-kicker">The Seam & Crest way</p>
          <h2 id="cat-hub-why-heading">Why choose Seam & Crest</h2>
          <div className="cat-hub-why-grid">
            {WHY.map(([num, title, text]) => (
              <article className="glass" key={title}>
                <span>{num}</span>
                <h3>{title}</h3>
                <p>{text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {reviews.length ? (
        <section className="cat-hub-reviews" aria-labelledby="cat-hub-reviews-heading">
          <div className="wrap">
            <p className="cat-hub-kicker">From the store</p>
            <h2 id="cat-hub-reviews-heading">What our customers say</h2>
            <ReviewCards reviews={reviews} />
            <p className="cat-hub-more"><a href="/reviews">Read customer reviews</a></p>
          </div>
        </section>
      ) : null}

      <section className="cat-hub-faq" aria-labelledby="cat-hub-faq-heading">
        <div className="wrap">
          <p className="cat-hub-kicker">Before you order</p>
          <h2 id="cat-hub-faq-heading">{category.name} FAQs</h2>
          <div className="faq">
            {faqs.map(([q, a]) => (
              <details key={q}>
                <summary>{q}</summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="cat-hub-cta" aria-labelledby="cat-hub-cta-heading">
        <div className="wrap">
          <div className="cat-hub-cta-panel glass">
            <p className="cat-hub-kicker">Design lab</p>
            <h2 id="cat-hub-cta-heading">Ready to design yours?</h2>
            <p>Open the design lab, set colours and patches, then approve the proof before we make it.</p>
            <div className="cat-hub-cta-actions">
              <a className="btn acc" href={category.design || '/design-your-own/varsity-jackets'}>Design your jacket</a>
              <a href="/contact-us">Ask a question</a>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

export function hubFaqs(category) {
  return (category.faq || []).length ? category.faq : FALLBACK_FAQ;
}
