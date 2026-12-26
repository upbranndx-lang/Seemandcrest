'use client';
import { useEffect, useRef, useState } from 'react';
import { postReview } from '../lib/api';
import ReviewCards from './ReviewCards';
import './product-reviews.css';

const EMPTY = { name: '', country: '', email: '', rating: 0, quote: '' };
const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MIB = 1024 * 1024;

async function preparePhoto(file) {
  if (!PHOTO_TYPES.includes(file.type)) throw new Error('Choose a JPG, PNG or WebP photo.');
  if (file.size > 12 * MIB) throw new Error('Choose a photo no larger than 12 MB.');

  // Re-encode even small photos so the public image doesn't carry GPS or other EXIF data.
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement('canvas');
  try {
    const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  } finally {
    bitmap.close();
  }
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.88));
  if (!blob || blob.size > 3 * MIB) throw new Error('Could not fit this photo into 3 MB. Try a smaller one.');
  return new File([blob], 'review.jpg', { type: blob.type });
}

function Star() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round">
      <path d="M12 2 15.1 8.45 22.2 9.45 17.05 14.45 18.3 21.5 12 18.15 5.7 21.5 6.95 14.45 1.8 9.45 8.9 8.45Z" />
    </svg>
  );
}

export default function ProductReviews({ slug, name, initialReviews: reviews = [] }) {
  const dialog = useRef(null);
  const trigger = useRef(null);
  const notice = useRef(null);
  const photoPreview = useRef(null);
  const [photo, setPhoto] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [preview, setPreview] = useState(0);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState('idle');
  const sending = status === 'sending';
  const preparing = status === 'preparing';

  useEffect(() => {
    if (status === 'done' && document.activeElement === trigger.current) {
      notice.current.scrollIntoView({ block: 'nearest' });
    }
  }, [status]);

  useEffect(() => {
    if (!photo) return;
    const url = URL.createObjectURL(photo);
    photoPreview.current.src = url;
    return () => URL.revokeObjectURL(url);
  }, [photo]);

  function open() {
    if (status === 'done') setStatus('idle');
    dialog.current.showModal();
    dialog.current.querySelector(`[name="rating"][value="${form.rating || 1}"]`).focus();
  }

  function update(event) {
    const { name: field, value } = event.target;
    setForm((old) => ({ ...old, [field]: field === 'rating' ? Number(value) : value }));
    setErrors((old) => ({ ...old, [field]: '', submit: '' }));
  }

  function removePhoto() {
    setPhoto(null);
    setErrors((old) => ({ ...old, image: '', submit: '' }));
  }

  async function choosePhoto(event) {
    const file = event.target.files[0];
    if (!file) return;
    event.target.value = '';
    removePhoto();
    setStatus('preparing');
    try {
      setPhoto(await preparePhoto(file));
    } catch (error) {
      const image = error.name === 'Error' ? error.message : 'Could not read this photo. Try another one.';
      setErrors((old) => ({ ...old, image }));
    } finally {
      setStatus('idle');
    }
  }

  const submit = async (e) => {
    e.preventDefault();
    if (sending || preparing) return;

    const review = {
      product_slug: slug,
      name: form.name.trim(),
      country: form.country.trim(),
      email: form.email.trim(),
      rating: form.rating,
      quote: form.quote.trim(),
    };
    if (photo) review.image = photo;
    const invalid = {};
    if (!review.rating) invalid.rating = 'Choose a star rating.';
    if (review.name.length < 2) invalid.name = 'Enter at least 2 characters.';
    if (review.email.length > 120 || !e.currentTarget.elements.email.validity.valid || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(review.email)) {
      invalid.email = 'Enter a valid email address.';
    }
    if (review.quote.length < 5) invalid.quote = 'Write at least 5 characters.';
    if (errors.image) invalid.image = errors.image;
    setErrors(invalid);
    const first = Object.keys(invalid)[0];
    if (first) {
      e.currentTarget.querySelector(`[name="${first}"]`).focus();
      return;
    }

    setStatus('sending');
    try {
      await postReview(review);
    } catch (error) {
      const message = error instanceof TypeError ? 'Check your connection and try again.' : error.message;
      setErrors({ submit: message || 'Could not save your review. Please try again.' });
      setStatus('idle');
      return;
    }
    setForm(EMPTY);
    setPhoto(null);
    setStatus('done');
    dialog.current?.close();
  };

  const count = reviews.length;
  const average = count ? (reviews.reduce((sum, review) => sum + review.rating, 0) / count) : 0;

  return (
    <section id="product-reviews" className="pp-reviews" aria-labelledby="pp-reviews-heading">
      <div className="pr-header">
        <div>
          <h2 id="pp-reviews-heading">Customer reviews</h2>
          {count ? (
            <p className="pr-summary">
              <Star />
              <strong>{average.toFixed(1)} out of 5</strong>
              <span>{count} {count === 1 ? 'review' : 'reviews'}</span>
            </p>
          ) : (
            <p className="pr-summary">No reviews yet. Be the first to share how it fits and feels.</p>
          )}
        </div>
        <button ref={trigger} className="pr-button" type="button" aria-haspopup="dialog" onClick={open}>
          <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
            <path d="m15 5 4 4M3 21l5-1L21 7a2.83 2.83 0 0 0-4-4L4 16Z" />
          </svg>
          Write a review
        </button>
      </div>

      <p className="pr-notice" role="status" ref={notice}>
        {sending && 'Submitting your review…'}
        {status === 'done' && 'Thank you! Your review is pending approval by our team.'}
        {errors.submit && 'Your review wasn’t saved. Open “Write a review” to try again.'}
      </p>
      {count ? <ReviewCards reviews={reviews} showProduct={false} /> : null}

      <dialog
        ref={dialog}
        className="pr-dialog"
        aria-labelledby="pr-title"
        aria-describedby="pr-product"
        onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}
        onClose={() => {
          setPreview(0);
          trigger.current?.focus({ preventScroll: true });
        }}
      >
        <form onSubmit={submit} noValidate>
          <div className="pr-header">
            <div>
              <h3 id="pr-title">Write a review</h3>
              <p id="pr-product">{name}</p>
            </div>
            <button type="button" className="pr-close" aria-label="Close review form" onClick={() => dialog.current.close()}>
              <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round">
                <path d="m5 5 14 14M19 5 5 19" />
              </svg>
            </button>
          </div>

          <fieldset disabled={sending}>
            <legend>Your rating</legend>
            <div className="pr-stars" onPointerLeave={() => setPreview(0)} onKeyDown={() => setPreview(0)}>
              {[1, 2, 3, 4, 5].map((n) => (
                <label
                  key={n}
                  className={n <= (preview || form.rating) ? 'pr-filled' : ''}
                  onPointerEnter={(e) => { if (!sending && e.pointerType === 'mouse') setPreview(n); }}
                >
                  <input
                    type="radio"
                    name="rating"
                    value={n}
                    required
                    checked={form.rating === n}
                    onChange={update}
                    aria-label={`${n} ${n === 1 ? 'star' : 'stars'}`}
                    aria-invalid={!!errors.rating}
                    aria-describedby={errors.rating ? 'pr-rating-error' : undefined}
                  />
                  <Star />
                </label>
              ))}
            </div>
            {errors.rating && <p className="pr-error" id="pr-rating-error">{errors.rating}</p>}
          </fieldset>

          <div className="pr-fields">
            <div>
              <label htmlFor="pr-name">Your name</label>
              <input
                id="pr-name" name="name" value={form.name} onChange={update}
                required disabled={sending} minLength={2} maxLength={60} autoComplete="name"
                aria-invalid={!!errors.name} aria-describedby={errors.name ? 'pr-name-error' : undefined}
              />
              {errors.name && <p className="pr-error" id="pr-name-error">{errors.name}</p>}
            </div>
            <div>
              <label htmlFor="pr-country">Country <span>(optional)</span></label>
              <input
                id="pr-country" name="country" value={form.country} onChange={update}
                disabled={sending} maxLength={60} autoComplete="country-name"
              />
            </div>
          </div>

          <div>
            <label htmlFor="pr-email">Email address</label>
            <input
              id="pr-email" name="email" type="email" value={form.email} onChange={update}
              required disabled={sending} maxLength={120} autoComplete="email"
              aria-invalid={!!errors.email} aria-describedby={errors.email ? 'pr-email-hint pr-email-error' : 'pr-email-hint'}
            />
            <p className="pr-hint" id="pr-email-hint">Your email stays private and won’t appear with your review.</p>
            {errors.email && <p className="pr-error" id="pr-email-error">{errors.email}</p>}
          </div>

          <div>
            <label htmlFor="pr-quote">Your review <span aria-hidden="true">{form.quote.length} / 600</span></label>
            <textarea
              id="pr-quote" name="quote" value={form.quote} onChange={update}
              required disabled={sending} minLength={5} maxLength={600} rows={4}
              placeholder="How was the fit, feel and finish?"
              aria-invalid={!!errors.quote} aria-describedby={errors.quote ? 'pr-quote-error' : undefined}
            />
            {errors.quote && <p className="pr-error" id="pr-quote-error">{errors.quote}</p>}
          </div>

          <div>
            <div className="pr-photo">
              {photo && <img ref={photoPreview} width="64" height="64" alt="Selected review photo" />}
              <label className="pr-picker">
                <svg aria-hidden="true" viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round">
                  <path d="M3 6.5h4L9 4h6l2 2.5h4a1 1 0 0 1 1 1V19a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V7.5a1 1 0 0 1 1-1Z" />
                  <circle cx="12" cy="13" r="4" />
                </svg>
                {preparing ? 'Preparing photo…' : photo ? 'Change photo' : 'Add photo (optional)'}
                <input
                  name="image" type="file" accept={PHOTO_TYPES.join(',')} onChange={choosePhoto}
                  disabled={sending || preparing} aria-invalid={!!errors.image}
                  aria-describedby={errors.image ? 'pr-photo-hint pr-photo-error' : 'pr-photo-hint'}
                />
              </label>
              {(photo || errors.image) && (
                <button type="button" className="pr-remove" disabled={sending} onClick={removePhoto} aria-label="Remove photo">
                  Remove
                </button>
              )}
            </div>
            <p className="pr-hint" id="pr-photo-hint">One JPG, PNG or WebP, up to 12 MB.</p>
            {errors.image && <p className="pr-error" role="alert" id="pr-photo-error">{errors.image}</p>}
          </div>

          {errors.submit && <p className="pr-error" role="alert">{errors.submit}</p>}
          <button className="pr-button" type="submit" disabled={sending || preparing}>
            <span role="status">{sending ? 'Submitting…' : preparing ? 'Preparing photo…' : 'Submit review'}</span>
          </button>
        </form>
      </dialog>
    </section>
  );
}
