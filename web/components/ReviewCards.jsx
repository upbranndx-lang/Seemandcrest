import ReviewPhoto from './ReviewPhoto';

function Stars({ rating }) {
  return (
    <p className="review-stars" aria-label={`${rating} out of 5 stars`}>
      {Array.from({ length: 5 }, (_, i) => (
        <span key={i} className={i < rating ? 'on' : ''} aria-hidden="true">★</span>
      ))}
    </p>
  );
}

export default function ReviewCards({ reviews, carousel = false, showProduct = true }) {
  return (
    <div className={carousel ? 'review-grid review-carousel' : 'review-grid'}>
      {reviews.map((review) => (
        <article className="review-card" key={review.id || review.slug || review.name}>
          <div className="review-who">
            <span className="review-avatar" aria-hidden="true">{review.initials}</span>
            <div>
              <strong>{review.name}</strong>
              {review.country ? <span className="review-country">{review.country}</span> : null}
              {showProduct && review.product_name && review.product_slug ? (
                <a className="review-product" href={`/products/${review.product_slug}`}>{review.product_name}</a>
              ) : null}
            </div>
          </div>
          <Stars rating={review.rating} />
          <p className="review-quote">{review.quote}</p>
          {review.image_url && <ReviewPhoto src={review.image_url} name={review.name} />}
        </article>
      ))}
    </div>
  );
}
