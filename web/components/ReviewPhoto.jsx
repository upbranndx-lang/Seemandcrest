'use client';
import { useRef } from 'react';
import './review-photo.css';

export default function ReviewPhoto({ src, name }) {
  const viewer = useRef(null);
  const description = `Review photo from ${name}`;

  return (
    <>
      <button
        type="button" className="review-photo" aria-haspopup="dialog"
        aria-label={`Enlarge review photo from ${name}`} onClick={() => viewer.current.showModal()}
      >
        <img src={src} alt="" width="96" height="96" loading="lazy" />
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5" />
        </svg>
      </button>
      <dialog
        className="review-viewer" ref={viewer} aria-label={description}
        onClick={(event) => { if (event.target === event.currentTarget) event.currentTarget.close(); }}
      >
        <button type="button" aria-label="Close review photo" onClick={() => viewer.current.close()}>
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round">
            <path d="m5 5 14 14M19 5 5 19" />
          </svg>
        </button>
        <img src={src} alt={description} loading="lazy" />
      </dialog>
    </>
  );
}
