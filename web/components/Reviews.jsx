import ReviewCards from './ReviewCards';
import { fetchReviews } from '../lib/api';

export default async function Reviews() {
  let reviews = [];
  try {
    reviews = await fetchReviews({ limit: 3 });
  } catch {
    reviews = [];
  }

  return (
    <section id="reviews" className="section reviews rv" aria-labelledby="reviews-heading">
      <div className="wrap">
        <div className="section-head">
          <h2 id="reviews-heading">What Our Customers Say</h2>
        </div>
        {reviews.length ? (
          <ReviewCards reviews={reviews} carousel />
        ) : (
          <p className="reviews-empty">Customer reviews will appear here soon.</p>
        )}
        <div className="reviews-more">
          <a className="btn acc" href="/reviews">Read Customer Reviews</a>
        </div>
      </div>
    </section>
  );
}
