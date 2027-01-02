'use client';
import { useEffect, useMemo, useState } from 'react';
import { SIZE_CHART } from '../lib/support';
import { adviseSize, fitForSize } from '../lib/size-from-body';
import './size-advisor.css';
import WasPrice from './WasPrice';

const STORE = 'a7size';

const HEIGHT = { cm: [140, 210, 175], in: [55, 83, 69] };
const WEIGHT = { kg: [40, 140, 70], lb: [88, 310, 154] };

function Icon({ path }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={path} />
    </svg>
  );
}

function clamp(n, min, max) {
  return Math.min(max, Math.max(min, n));
}

function BodyMark({ heightCm = 175, weightKg = 70 }) {
  const tall = clamp((heightCm - 140) / 70, 0, 1);
  const heavy = clamp((weightKg - 40) / 100, 0, 1);
  const floor = 162;
  const figureH = 108 + tall * 50;
  const top = floor - figureH;
  const headR = 7.4 + tall * 1.4;
  const headCy = top + headR;
  const neckY = headCy + headR + 1.2;
  const shoulderY = neckY + 6.5;
  const chestY = shoulderY + 15 + tall * 4;
  const waistY = chestY + 13 + tall * 3;
  const hipY = waistY + 11 + tall * 2.5;
  const cx = 36;
  const shoulder = 11.5 + heavy * 8.5;
  const chest = 10.5 + heavy * 9.5;
  const waist = 8 + heavy * 12;
  const hip = 9.5 + heavy * 10;
  const armOut = 3.5 + heavy * 2.5;
  const leg = 4.2 + heavy * 2.4;
  const body = [
    `M ${cx - 3.4} ${neckY}`,
    `C ${cx - shoulder} ${shoulderY - 1.5}, ${cx - shoulder - 0.6} ${shoulderY + 5}, ${cx - chest} ${chestY}`,
    `C ${cx - waist - 0.8} ${waistY - 1}, ${cx - hip} ${hipY - 2}, ${cx - hip} ${hipY}`,
    `L ${cx - leg - 1.2} ${floor}`,
    `L ${cx - 1.1} ${floor}`,
    `L ${cx - 1.4} ${hipY + 8}`,
    `L ${cx + 1.4} ${hipY + 8}`,
    `L ${cx + 1.1} ${floor}`,
    `L ${cx + leg + 1.2} ${floor}`,
    `L ${cx + hip} ${hipY}`,
    `C ${cx + hip} ${hipY - 2}, ${cx + waist + 0.8} ${waistY - 1}, ${cx + chest} ${chestY}`,
    `C ${cx + shoulder + 0.6} ${shoulderY + 5}, ${cx + shoulder} ${shoulderY - 1.5}, ${cx + 3.4} ${neckY}`,
    'Z',
  ].join(' ');
  return (
    <svg viewBox="0 0 72 168" fill="none" stroke="#1b1916" strokeWidth="1.45" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx={cx} cy={headCy} r={headR} fill="#f7f4ef" />
      <path d={body} fill="#1b19160a" />
      <path d={`M ${cx - shoulder + 1} ${shoulderY + 3} L ${cx - shoulder - armOut} ${chestY + 16}`} />
      <path d={`M ${cx + shoulder - 1} ${shoulderY + 3} L ${cx + shoulder + armOut} ${chestY + 16}`} />
    </svg>
  );
}

function ShapeIcon({ group, kind }) {
  const chest = {
    slimmer: 'M17.5 8h5l1.8 24h-8.6z',
    average: 'M14.5 8h11l2.8 24H11.7z',
    broader: 'M11.5 8h17l3.6 24H7.9z',
  };
  const stomach = {
    flatter: 'M17 8v28M23 8v28',
    average: 'M17 8v28M23 8c2.4 7 2.4 14 0 28',
    rounder: 'M16.5 8v28M22.5 8c5.2 7.5 5.2 13.5 0 28',
  };
  const shoulders = {
    narrower: 'M15 16c2.2-4 7.8-4 10 0l-1.2 18h-7.6z',
    average: 'M12 16.5c3.2-5 12.8-5 16 0L26.6 34H13.4z',
    broader: 'M8.5 17c4.2-6.2 18.8-6.2 23 0L29.6 34H10.4z',
  };
  const fit = {
    close: 'M15 8h10l3 6v20H12V14z',
    designed: 'M13 8h14l4 7v19H9V15z',
    relaxed: 'M11 8h18l5 8v18H6V16z',
  };
  const paths = group === 'stomach' ? stomach : group === 'shoulders' ? shoulders : group === 'fit' ? fit : chest;
  return (
    <svg viewBox="0 0 40 44" fill="none" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={paths[kind] || paths.average || paths.designed} />
    </svg>
  );
}

function MeasureRow({ label, value, unit, units, range, onValue, onUnit }) {
  const [min, max] = range;
  const set = (next) => onValue(Math.min(max, Math.max(min, next)));
  return (
    <div className="sa-measure">
      <div className="sa-measure-top">
        <span>{label}</span>
        <div className="sa-units" role="group" aria-label={`${label} unit`}>
          {units.map((item) => (
            <button key={item} type="button" className={unit === item ? 'on' : undefined} aria-pressed={unit === item} onClick={() => onUnit(item)}>{item.toUpperCase()}</button>
          ))}
        </div>
      </div>
      <div className="sa-value"><strong>{value}</strong><small>{unit}</small></div>
      <div className="sa-slider">
        <button type="button" aria-label={`Decrease ${label}`} onClick={() => set(value - 1)}>−</button>
        <input type="range" min={min} max={max} step="1" value={value} aria-label={label} onChange={(e) => set(Number(e.target.value))} />
        <button type="button" aria-label={`Increase ${label}`} onClick={() => set(value + 1)}>+</button>
      </div>
    </div>
  );
}

export default function SizeAdvisor({ product, onSelect, onAdd }) {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState('find');
  const [step, setStep] = useState(1);
  const [heightUnit, setHeightUnit] = useState('cm');
  const [weightUnit, setWeightUnit] = useState('kg');
  const [height, setHeight] = useState(HEIGHT.cm[2]);
  const [weight, setWeight] = useState(WEIGHT.kg[2]);
  const [chest, setChest] = useState('average');
  const [stomach, setStomach] = useState('average');
  const [shoulders, setShoulders] = useState('average');
  const [fit, setFit] = useState('designed');
  const [preview, setPreview] = useState('');
  const [ready, setReady] = useState(false);
  const photo = product.views?.find((view) => view.src);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORE) || 'null');
      if (saved) {
        if (saved.heightUnit === 'cm' || saved.heightUnit === 'in') setHeightUnit(saved.heightUnit);
        if (saved.weightUnit === 'kg' || saved.weightUnit === 'lb') setWeightUnit(saved.weightUnit);
        if (Number(saved.height) > 0) setHeight(Number(saved.height));
        if (Number(saved.weight) > 0) setWeight(Number(saved.weight));
        if (saved.chest) setChest(saved.chest);
        if (saved.stomach) setStomach(saved.stomach);
        if (saved.shoulders) setShoulders(saved.shoulders);
        if (saved.fit) setFit(saved.fit);
      }
    } catch {}
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    localStorage.setItem(STORE, JSON.stringify({
      height, weight, heightUnit, weightUnit, chest, stomach, shoulders, fit,
    }));
  }, [ready, height, weight, heightUnit, weightUnit, chest, stomach, shoulders, fit]);

  const heightCm = heightUnit === 'in' ? height * 2.54 : height;
  const weightKg = weightUnit === 'lb' ? weight * 0.453592 : weight;
  const live = useMemo(() => adviseSize({ heightCm, weightKg, style: product.style }), [heightCm, weightKg, product.style]);
  const result = useMemo(() => adviseSize({
    heightCm, weightKg, chest, stomach, shoulders, fit, style: product.style,
  }), [heightCm, weightKg, chest, stomach, shoulders, fit, product.style]);
  const shown = preview || result.size;
  const shownFit = result.error ? null : fitForSize(shown, result.chest, fit);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('keydown', onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previous;
    };
  }, [open]);

  const switchHeight = (next) => {
    if (next === heightUnit) return;
    setHeight(next === 'in' ? Math.round(height / 2.54) : Math.round(height * 2.54));
    setHeightUnit(next);
  };
  const switchWeight = (next) => {
    if (next === weightUnit) return;
    setWeight(next === 'lb' ? Math.round(weight / 0.453592) : Math.round(weight * 0.453592));
    setWeightUnit(next);
  };

  const close = () => setOpen(false);
  const choose = (size) => {
    onSelect(size);
    close();
  };

  return (
    <>
      <button type="button" className="sa-open" onClick={() => { setOpen(true); setTab('find'); setStep(1); }}>
        <Icon path="M2 16 16 2l6 6L8 22zM6 12l2 2m1-5 3 3m0-6 2 2" />
        Find your size
      </button>
      {open ? (
        <div className="sa-overlay" onClick={close}>
          <div className="sa-modal" role="dialog" aria-modal="true" aria-labelledby="sa-title" onClick={(e) => e.stopPropagation()}>
            <div className="sa-head">
              <h2 id="sa-title">Size Advisor</h2>
              <button type="button" className="sa-close" aria-label="Close size advisor" onClick={close}>×</button>
            </div>
            <div className="sa-tabs" role="tablist" aria-label="Size advisor">
              <button type="button" role="tab" aria-selected={tab === 'find'} className={tab === 'find' ? 'on' : undefined} onClick={() => setTab('find')}>FIND MY SIZE</button>
              <button type="button" role="tab" aria-selected={tab === 'chart'} className={tab === 'chart' ? 'on' : undefined} onClick={() => setTab('chart')}>SIZE CHART</button>
            </div>
            <div className="sa-body">
            <div className="sa-product">
              <div className="sa-thumb">
                {photo ? <img src={photo.src} alt="" /> : <span dangerouslySetInnerHTML={{ __html: product.views?.[0]?.svg || '' }} />}
              </div>
              <div>
                <strong>{product.name}</strong>
                <small>${product.price} <WasPrice product={product} /></small>
              </div>
            </div>

            {tab === 'chart' ? (
              <table className="sa-chart">
                <thead><tr><th>Size</th><th>Chest</th><th>Shoulder</th><th>Sleeve</th><th>Length</th></tr></thead>
                <tbody>
                  {SIZE_CHART.map(([size, chestIn, shoulder, sleeve, length]) => (
                    <tr key={size}><th>{size}</th><td>{chestIn}″</td><td>{shoulder}″</td><td>{sleeve}″</td><td>{length}″</td></tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <>
                {step < 4 ? (
                  <>
                    <div className="sa-progress" aria-hidden="true">
                      {[1, 2, 3].map((item) => <span key={item} className={item <= step ? 'on' : undefined} />)}
                    </div>
                    <p className="sa-step">0{step} / 03</p>
                  </>
                ) : null}

                {step === 1 ? (
                  <>
                    <h3>Let’s find your fit</h3>
                    <p className="sa-lead">Two measurements are all it takes. Drag to adjust.</p>
                    <div className="sa-figure">
                      <BodyMark heightCm={heightCm} weightKg={weightKg} />
                      <div>
                        <MeasureRow label="HEIGHT" value={height} unit={heightUnit} units={['cm', 'in']} range={HEIGHT[heightUnit]} onValue={setHeight} onUnit={switchHeight} />
                        <MeasureRow label="WEIGHT" value={weight} unit={weightUnit} units={['kg', 'lb']} range={WEIGHT[weightUnit]} onValue={setWeight} onUnit={switchWeight} />
                      </div>
                    </div>
                    <div className="sa-live" aria-live="polite">
                      <div>
                        <small>LIVE ESTIMATE</small>
                        <p>{live.error || `Refined in the next steps`}</p>
                      </div>
                      {!live.error ? <strong>{live.size}</strong> : null}
                    </div>
                    <p className="sa-note">Saved privately on this device, so every piece shows your size.</p>
                  </>
                ) : null}

                {step === 2 ? (
                  <>
                    <h3>Your shape</h3>
                    <p className="sa-lead">Clothes fit bodies, not numbers. Not sure? Leave it at average.</p>
                    {[
                      ['CHEST', chest, setChest, [['slimmer', 'SLIMMER'], ['average', 'AVERAGE'], ['broader', 'BROADER']]],
                      ['STOMACH', stomach, setStomach, [['flatter', 'FLATTER'], ['average', 'AVERAGE'], ['rounder', 'ROUNDER']]],
                      ['SHOULDERS', shoulders, setShoulders, [['narrower', 'NARROWER'], ['average', 'AVERAGE'], ['broader', 'BROADER']]],
                    ].map(([label, value, setValue, options]) => (
                      <div className="sa-group" key={label}>
                        <span>{label}</span>
                        <div className="sa-shapes">
                          {options.map(([key, text]) => (
                            <button key={key} type="button" className={value === key ? 'on' : undefined} aria-pressed={value === key} onClick={() => setValue(key)}>
                              <ShapeIcon group={label.toLowerCase()} kind={key} />
                              <small>{text}</small>
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </>
                ) : null}

                {step === 3 ? (
                  <>
                    <h3>How do you like it to fit?</h3>
                    <p className="sa-lead">We will size around the way you wear it.</p>
                    <div className="sa-fit">
                      {[
                        ['close', 'CLOSE', 'Follows the body. Sharp and tailored.'],
                        ['designed', 'AS DESIGNED', 'The silhouette the designer intended.'],
                        ['relaxed', 'RELAXED', 'Room to move and layer underneath.'],
                      ].map(([key, title, text]) => (
                        <button key={key} type="button" className={fit === key ? 'on' : undefined} aria-pressed={fit === key} onClick={() => setFit(key)}>
                          <ShapeIcon group="fit" kind={key} />
                          <span><strong>{title}</strong>{text}</span>
                          <i />
                        </button>
                      ))}
                    </div>
                  </>
                ) : null}

                {step === 4 ? (
                  <div className="sa-result" aria-live="polite">
                    {result.error ? <p className="sa-error">{result.error}</p> : result.tooBig ? (
                      <p>Your measurements are above our largest standard size. <a href="/contact-us">Ask about custom sizing</a>.</p>
                    ) : (
                      <>
                        <div className="sa-circle">{shown}</div>
                        <p className="sa-match">{shown === result.size ? `${result.match}% FIT MATCH` : `PREVIEW ${shown}`}</p>
                        <p className="sa-between">
                          {shown !== result.size
                            ? `${shown} fits a chest up to ${shownFit.chartChest}″. Your recommended size is ${result.size}.`
                            : result.between
                              ? `Between ${result.size} and ${result.nextSize} — ${result.size} sits closer, ${result.nextSize} gives more ease.`
                              : `Chest about ${result.chest}″. This size fits a chest up to ${result.chartChest}″.`}
                        </p>
                        <div className="sa-scale">
                          {result.scale.filter((size) => {
                            const i = result.scale.indexOf(result.size);
                            const at = result.scale.indexOf(size);
                            return at >= Math.max(0, i - 2) && at <= Math.min(result.scale.length - 1, i + 2);
                          }).map((size) => (
                            <button key={size} type="button" className={size === shown ? 'you' : undefined} onClick={() => setPreview(size === result.size ? '' : size)}>
                              {size === result.size ? 'YOU' : size}
                            </button>
                          ))}
                        </div>
                        <p className="sa-note">Tap a size to see how it would fit.</p>
                        <div className="sa-bars">
                          {(shown === result.size ? result.bars : shownFit.bars).map(([label, word]) => (
                            <div className={`sa-bar ${word.toLowerCase()}`} key={label}>
                              <b>{label.toUpperCase()}</b>
                              <i />
                              <em>{word}</em>
                            </div>
                          ))}
                        </div>
                        <div className="sa-stylist">
                          <small>STYLIST’S NOTE</small>
                          <p>{result.note}</p>
                        </div>
                        <p className="sa-note">A guide based on your measurements. Fit can vary by style and fabric.</p>
                      </>
                    )}
                  </div>
                ) : null}
              </>
            )}
            </div>
            {tab === 'find' ? (
              <>
                <div className="sa-foot">
                  {step > 1 ? <button type="button" className="sa-back" aria-label="Back" onClick={() => setStep(step - 1)}>‹</button> : null}
                  {step < 3 ? <button type="button" className="sa-cta" onClick={() => setStep(step + 1)}>CONTINUE →</button> : null}
                  {step === 3 ? <button type="button" className="sa-cta" onClick={() => { setPreview(''); setStep(4); }}>SEE MY SIZE →</button> : null}
                  {step === 4 && !result.error && !result.tooBig ? (
                    <button type="button" className="sa-cta" onClick={() => onAdd(result.size).then(close)}>ADD {result.size} TO CART</button>
                  ) : null}
                </div>
                {step === 4 && !result.error && !result.tooBig ? (
                  <div className="sa-links">
                    <button type="button" onClick={() => choose(result.size)}>SELECT {result.size} ONLY</button>
                    <button type="button" onClick={() => setStep(1)}>EDIT DETAILS</button>
                  </div>
                ) : null}
              </>
            ) : null}
          </div>
        </div>
      ) : null}
    </>
  );
}
