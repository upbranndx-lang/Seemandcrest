'use client';
import { useEffect, useRef, useState } from 'react';
import { MEAS, callouts, jacketSVG } from '../lib/designer-model';
import { use3D } from '../lib/jacket3d/store';
import { store } from '../lib/store';

const PIC = 46, EDGE = (100 - PIC) / 2; // the picture's width and its distance from the sides, in percent

// One side of the jacket with a line from every label to its part. Narrow screens get numbers on the picture and a list under it.
// `drawing`: for browsers without 3D; the points do not fit it, so it only gets the list.
function Side({ src, drawing, missing, alt, items, from = 0 }) {
  if (drawing) return <div className="lab-dia"><div className="lab-dia-pic" dangerouslySetInnerHTML={{ __html: drawing }} /><Labels items={items} /></div>;
  const over = Math.max(0, ...items.map((o) => Math.max(-o.ly + 5, o.ly - 95))); // labels that reach past the picture
  return (
    <div className="lab-dia wide" style={{ '--over': (over * PIC * 0.92) / 100 + '%' }}>
      <div className="lab-dia-pic">
        {src ? <img src={src} alt={alt} /> : <span role="status">{missing ? 'No picture available' : 'Taking the picture…'}</span>}
        {items.map((o, i) => <i key={o.t} aria-hidden="true" style={{ left: o.x + '%', top: o.y + '%' }}>{from + i + 1}</i>)}
      </div>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        {items.map((o) => { const l = o.side === 'l', x = EDGE + (o.x * PIC) / 100; return <polyline key={o.t} points={`${l ? 1 : 99},${o.ly} ${l ? EDGE - 1 : 101 - EDGE},${o.ly} ${x},${o.y}`} />; })}
      </svg>
      <Labels items={items} from={from} />
    </div>
  );
}

const Labels = ({ items, from = 0 }) => (
  <ol start={from + 1}>
    {items.map((o, i) => <li key={o.t} className={o.side} style={{ '--y': o.ly + '%' }}><em aria-hidden="true">{from + i + 1}</em><strong>{o.t}</strong><span>{o.v}</span></li>)}
  </ol>
);

export default function JacketCallouts({ item }) {
  const { s, img, price } = item, { front, back } = callouts(s), box = useRef(null);
  const [near, setNear] = useState(false), [big, setBig] = useState(null);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setNear(true); io.disconnect(); } }, { rootMargin: '500px' });
    io.observe(box.current);
    return () => io.disconnect();
  }, []);
  useEffect(() => { // the small cart picture stays until the large one is ready
    let live = true;
    if (near) store.api?.photo(s).then((p) => { if (live) setBig({ s, ...p }); });
    return () => { live = false; };
  }, [near, s]);
  const now = big?.s === s ? big : null, flat = use3D((o) => o.failed);
  const size = s.size === 'Custom' ? `Custom fit: ${MEAS.map(([k, l]) => `${l.split(' · ')[1].toLowerCase()} ${s.custom[k]} in`).join(', ')}` : `Size ${s.size}`;
  return (
    <article className="lab-jacket" ref={box} aria-label={s.name}>
      <div className="lab-front">  
        <Side src={now?.front || img} drawing={flat && !img && jacketSVG(s)} missing={now} alt={`${s.name}, front`} items={front} />
        <header>
          <h3>{s.name}</h3>
          <p>{size} <b>${price}</b></p>
          {s.note.trim() && <p>Note: {s.note.trim()}</p>}
        </header>
      </div>
      {!!back.length && <><h4>Back</h4><Side src={now?.back} drawing={flat && jacketSVG(s, 'back')} missing={now} alt={`${s.name}, back`} items={back} from={front.length} /></>}
    </article>
  );
}
