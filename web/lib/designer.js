// Varsity designer engine. Drives the markup in components/VarsityDesigner.jsx.
import { cname, HEX, lum, shade, SPOT, KNIT_COLLAR, TRIM_KEY, trimMaterial, trimColor, ALL, MAT, SHORT, SLEEVES_FOR, PR, KNITS, FONTS, FONT, SIZES, MEAS, PLACES, MODES, SYMTYPES, SYMS, PRESETS, FILTERS, clone, esc, R1, nearest, pick, money, svgURL, DEF, merge, active, FIELDS, fix, sleeveCost, price as priceOf, describe, VB, jacketSVG, symURL } from './designer-model';
import { store, go } from './store';
import { bridge, lowTier, texturePath, use3D } from './jacket3d/store';
import { SEED } from './seed';
import { LOOKS, lookDesign, teamColors } from './looks';
import { COL } from './jacket';

export function initDesigner(root) {
const ac = new AbortController(), { signal } = ac;
const STORE = 'sc-varsity-designer-v1';

const $ = (s) => root.querySelector(s);
const $$ = (s) => [...root.querySelectorAll(s)];
let S = DEF();
let HIST = [], hi = 0;
let camView = 'front', zoomed = false;
let tab = 'MATERIALS', sideItem = 'Collar', matCat = 'all', accOpen = 'mat', colOpen = 'body', selPlace = 'left_chest';
let LIB = [], FAVS = [], CART = [];

const price = (s = S) => priceOf(s);

/* ---------- icons ---------- */
const ic = (d, s = 22, sw = 1.6) => `<svg class="i" viewBox="0 0 24 24" style="width:${s}px;height:${s}px;stroke-width:${sw}"><path d="${d}"/></svg>`;
const I = {
  cart: ic('M3 4h2l2.4 11h10.2l2.4-8H6.4 M9.5 20h.01 M17 20h.01'),
  heart: ic('M12 20s-7-4.4-9.3-9A5 5 0 0 1 12 6a5 5 0 0 1 9.3 5C19 15.6 12 20 12 20z'),
  bag: ic('M5 8h14l-1 12H6L5 8z M9 8V6a3 3 0 0 1 6 0v2'),
  more: ic('M5 12h.01 M12 12h.01 M19 12h.01', 22, 3),
  pencil: ic('M4 20h4L19 9l-4-4L4 16v4z M14 6l4 4', 18),
  shuffle: ic('M3 7h4l10 10h4 M18 14l3 3-3 3 M3 17h4l2.5-2.5 M14.5 9.5L17 7h4 M18 4l3 3-3 3', 18),
  collar: ic('M7 4l5 4 5-4 M7 4L4 9l4 2.5 M17 4l3 5-4 2.5 M12 8v12'),
  pocket: ic('M5 5h14v9a5 5 0 0 1-5 5h-4a5 5 0 0 1-5-5z M5 9.5h14'),
  knit: ic('M3 8c3-3 6 3 9 0s6-3 9 0 M3 13c3-3 6 3 9 0s6-3 9 0 M3 18c3-3 6 3 9 0s6-3 9 0'),
  cuff: ic('M8 3L6 15h12L16 3 M6 15v5h12v-5 M6 17.5h12'),
  zip: ic('M12 3v18 M10 6h4 M10 9h4 M10 12h4 M10 15h4 M9 18h6'),
  lining: ic('M6 4h12v16H6z M6 4l12 16 M18 4L6 20'),
  shirt: ic('M8 4l-5 3 2 5 2-1v9h10v-9l2 1 2-5-5-3a4 4 0 0 1-8 0z', 24),
  drop: ic('M12 3a9 9 0 1 0 0 18c1.5 0 2-1 1.6-2.2-.5-1.6.6-2.8 2.2-2.8H18a3 3 0 0 0 3-3c0-5.500-4-10-9-10z M7.500 11h.01 M11 7.500h.01 M16 8.500h.01', 24),
  patch: ic('M12 3l7 2.500v5.500c0 4.500-3 8-7 10-4-2-7-5.500-7-10V5.500z M12 8l1.200 2.500 2.800.3-2 2 .5 2.700-2.500-1.300-2.500 1.300.5-2.700-2-2 2.800-.3z', 24),
  ruler: ic('M3 8h18v8H3z M7 8v3 M11 8v4 M15 8v3 M19 8v4', 24),
  shoulder: ic('M3 15l6-9h6l6 9 M8.5 7.5L11 12 M15.5 7.5L13 12'),
  sleeve: ic('M10 3L4 7l2 14h4l1-12 M5.4 15h4.6 M14 4h6 M14 8h6'),
  grid: ic('M4 4h6v6H4z M14 4h6v6h-6z M4 14h6v6H4z M14 14h6v6h-6z', 24),
  wool: ic('M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z M5 9c4 0 9 3 12 9 M8 4.5c3 2 6 7 6 15 M3.5 13c4-1 9 1 12 6', 24),
  leather: ic('M6 4c2 1 4 1 6 0s4-1 6 0c-1 3 1 5 3 6-2 1-3 3-2 6-2-1-4 0-5 3-1-2-3-2-4-2s-3 0-4 2c-1-3-3-4-5-3 1-3 0-5-2-6 2-1 4-3 3-6z', 24),
  cotton: ic('M12 5.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z M7.5 10a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z M16.5 10a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z M12 14.5v6', 24),
  synth: ic('M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z', 24),
  undo: ic('M9 14L4 9l5-5 M4 9h10a6 6 0 0 1 0 12h-3'),
  redo: ic('M15 14l5-5-5-5 M20 9H10a6 6 0 0 0 0 12h3'),
  view: ic('M12 4c4.4 0 7 3.6 7 8s-2.6 8-7 8-7-3.6-7-8 2.6-8 7-8z M12 4c-2 2-3 5-3 8s1 6 3 8 M5 12h14'),
  zoom: ic('M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14z M20 20l-4-4 M11 8v6 M8 11h6'),
  reset: ic('M4 12a8 8 0 1 0 2.3-5.7 M4 4v4h4'),
  rand: ic('M20 12a8 8 0 0 1-14 5.3 M4 12a8 8 0 0 1 14-5.3 M18 3v4h-4 M6 21v-4h4'),
  check: ic('M5 12l5 5L20 7', 18),
  chev: ic('M6 9l6 6 6-6', 18),
};

/* ---------- dom + stage ---------- */
const stage = $('#stage'), modelWrap = $('#modelWrap'), figs = $('#figs'), scan = $('#scan'), hot = $('#hotspots');
const gradeEl = $('#grade'), tintEl = $('#tint'), nameEl = $('#pName');
const V = { mat: $('#v-mat'), style: $('#v-style'), colors: $('#v-colors'), designs: $('#v-designs'), size: $('#v-size') };
// below 960px .m switches to the phone layout in designer.css: jacket on top, options in a sheet at the bottom
let phone = false;
function fit() {
  const nav = document.querySelector('.site-nav')?.offsetHeight || 0; // sticky, so the whole designer fits below it
  phone = root.clientWidth < 960;
  root.classList.toggle('m', phone);
  root.style.scrollMarginTop = nav + 'px';
  root.style.setProperty('--nav', nav + 'px');
}
fit();
addEventListener('resize', fit, { signal });
// the page's floating WhatsApp button would cover the cart button while the studio fills the screen
const seen = new IntersectionObserver(([e]) => document.body.classList.toggle('in-studio', e.intersectionRatio > 0.5), { threshold: [0, 0.5, 1] });
seen.observe(root);

const toastEl = $('#toast');
$('#toastIc').innerHTML = I.check;
let toastT;
function toast(m, ms = 2200) {
  $('#toastMsg').textContent = m;
  toastEl.classList.remove('show');
  void toastEl.offsetWidth;
  toastEl.classList.add('show');
  clearTimeout(toastT);
  toastT = setTimeout(() => toastEl.classList.remove('show'), ms);
}
function setP(el) { el.style.setProperty('--p', ((el.value - el.min) / (el.max - el.min) * 100) + '%'); }
function setRange(el, v) { el.value = v; setP(el); }
document.addEventListener('input', (e) => { if (e.target.type === 'range') setP(e.target); }, { signal });
const initRanges = (root) => root.querySelectorAll('input[type=range]').forEach(setP);

$('#icons').innerHTML = [['bag', I.grid, 'Ready designs and saved designs'], ['heart', I.heart, 'Favourite this design'], ['cart', I.cart, 'Cart'], ['more', I.more, 'More']]
  .map(([id, svg, l]) => `<button class="ib" id="b-${id}" aria-label="${l}" title="${l}">${svg}${id !== 'more' ? `<span class="badge" id="n-${id}">0</span>` : ''}</button>`).join('');
function setBadge(id, n, bump = true) {
  const b = $('#n-' + id);
  b.textContent = n;
  b.classList.toggle('has', n > 0);
  b.classList.remove('bump');
  void b.offsetWidth;
  if (n > 0 && bump) b.classList.add('bump');
}

/* render jacket on stage */
const FLAT = { left: 'front', right: 'front' }; // the drawing has no side views
let tok = 0;
function restartScan() { scan.classList.remove('go'); void scan.offsetWidth; scan.classList.add('go'); }
const in3D = () => use3D.getState().ready, flat = () => use3D.getState().failed;
function showJacket(anim = true) {
  use3D.setState({ s: clone(S) });
  if (!flat()) return; // the drawing is only for browsers that cannot show the 3D jacket
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) anim = false; // the store's CSS disables animations, so animationend would never fire
  ++tok;
  const f = document.createElement('div');
  f.className = 'fig' + (anim ? ' in' : '');
  f.innerHTML = jacketSVG(S, FLAT[camView] || camView);
  figs.appendChild(f);
  const dropOlder = () => { let q = f.previousElementSibling; while (q) { const prev = q.previousElementSibling; q.remove(); q = prev; } };
  if (anim) { restartScan(); f.addEventListener('animationend', () => { dropOlder(); f.classList.remove('in'); }, { once: true }); }
  else dropOlder();
  renderHot();
}
function toWrap(x, y) {
  const [vx, vy, vw, vh] = VB;
  const boxW = 560, boxH = 650, k = Math.min(boxW / vw, boxH / vh);
  const px = (boxW - vw * k) / 2 + (x - vx) * k;
  const py = (boxH - vh * k) + (y - vy) * k;
  return [R1(px / boxW * 100), R1(py / boxH * 100)];
}
function renderHot() {
  if (camView === 'inside') { hot.innerHTML = ''; return; }
  hot.innerHTML = Object.entries(PLACES).filter(([, P]) => P.v === (FLAT[camView] || camView)).map(([k, P]) => {
    const pl = S.d[k], on = active(pl), [lx, ly] = toWrap(P.g.x, P.g.y + (on ? 0 : 0));
    return `<button class="hs${on ? ' on' : ''}${P.g.x > 250 ? ' l' : ''}" data-pl="${k}" style="left:${lx}%;top:${ly}%" aria-label="${P.n}"><span class="tip"><b>${P.n}</b> · ${on ? esc(describe(pl)) + ' · ' + money(P.p) : 'Add a design · +' + money(P.p)}</span></button>`;
  }).join('');
}
hot.addEventListener('click', (e) => {
  const h = e.target.closest('.hs');
  if (!h) return;
  selPlace = h.dataset.pl;
  setTab('DESIGNS');
});

/* the small drawing beside the name */
/* Pictures of designs, taken from the 3D jacket. Kept per look on this device, so a design keeps its picture wherever it is listed. */
const SHOTS = 'sc-varsity-shots-v1';
let PICS = {}, job = null, lastPic = null;
try { PICS = JSON.parse(localStorage.getItem(SHOTS)) || {}; } catch (e) { /* none yet */ }
const isPic = (p) => /^data:image\/(webp|png);base64,[\w+/=]+$/.test(p || '');
function picKey(s) { // everything that shows on the jacket, as a short hash
  const { name, size, unit, custom, note, grade, detail, ...o } = s, t = JSON.stringify(o);
  let a = 5381, b = 52711;
  for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); a = Math.imul(a, 33) ^ c; b = Math.imul(b, 31) ^ c; }
  return (a >>> 0).toString(36) + (b >>> 0).toString(36);
}
const favDesigns = () => FAVS.map((k) => merge(JSON.parse(k)));
const picOf = (s) => { const p = s.pic || PICS[picKey(s)]; return p || (flat() ? svgURL(jacketSVG(s, 'front')) : ''); };
const picCSS = (s) => { const p = picOf(s); return p ? `background-image:url('${p}')` : ''; };
function keepPic(key, p) {
  if (!isPic(p)) return;
  PICS[key] = p;
  let hit = false;
  for (const it of CART) if (!it.img && picKey(it.s) === key) { it.img = p; hit = true; }
  if (hit) { store.set({ designs: [...CART] }); persist(); }
  savePics();
}
function savePics() {
  const used = new Set([...LIB, ...favDesigns()].map(picKey));
  for (const k in PICS) if (!used.has(k) && k !== lastPic) delete PICS[k];
  try { localStorage.setItem(SHOTS, JSON.stringify(PICS)); } catch (e) { /* storage is full: they are taken again next time */ }
}
// the jacket on show, as it is now
function shoot() {
  const k = picKey(S);
  if (in3D() && !PICS[k]) { lastPic = k; keepPic(k, bridge.viewer?.picture()); }
  return picOf(S);
}
// designs without a picture (saved before pictures existed, or opened from another tab) get one, one at a time
function fillPics() {
  if (job || !in3D()) return;
  if (bigs.length) { takeBig(bigs.shift()); return; }
  const s = [...CART.filter((it) => !it.img).map((it) => it.s), ...LIB, ...favDesigns()].find((x) => !PICS[picKey(x)] && !fillPics.bad.has(picKey(x)));
  if (!s) return;
  const key = picKey(s);
  job = { id: key, s: clone(s), done(take) { const p = take?.(); job = null; use3D.setState({ job: null }); if (isPic(p)) keepPic(key, p); else fillPics.bad.add(key); renderLib(); if (cartP.classList.contains('open')) renderCart(); fillPics(); } };
  use3D.setState({ job });
}
fillPics.bad = new Set();
// large front and back pictures for the order step: kept in memory only, they are too big for this browser's storage
const BIG = new Map(), bigs = [];
function photo(s) {
  if (flat()) return Promise.resolve(null);
  const key = picKey(s);
  if (!BIG.has(key)) { BIG.set(key, new Promise((ok) => { bigs.push({ key, s: clone(s), ok }); })); fillPics(); }
  return BIG.get(key);
}
function takeBig({ key, s, ok }) {
  const back = Object.keys(PLACES).some((k) => PLACES[k].v === 'back' && active(s.d[k]));
  job = { id: 'big' + key, s, done(take) { ok(take && { front: take({ w: 1040 }), back: back && take({ w: 1040, back: true }) }); job = null; use3D.setState({ job: null }); fillPics(); } };
  use3D.setState({ job });
}
// a jacket nobody named gets the next free number, so a cart never holds two called "Jacket #1"
const AUTO = /^Jacket #(\d+)$/;
function freeName(name, others) {
  if (!AUTO.test(name) || !others.includes(name)) return name;
  return 'Jacket #' + (Math.max(...others.map((o) => +(o.match(AUTO)?.[1] || 0))) + 1);
}
let miniT;
function updMinis() {
  clearTimeout(miniT);
  if (phone && !flat()) return; // no room for it there
  miniT = setTimeout(() => { if (root.querySelector('.v3:active')) { updMinis(); return; } /* not in the middle of a drag */ const p = shoot(); if (p) $('#ava').style.backgroundImage = `url("${p}")`; }, 900); // after the change itself is on screen
}
function refreshMeta() {
  const pr = price();
  $('#pMat').textContent = S.body === S.sleeves ? SHORT[S.body] : `${SHORT[S.body]} · ${SHORT[S.sleeves]}`;
  $('#pSize').textContent = S.size ? (S.size === 'Custom' ? 'Custom fit' : 'Size ' + S.size) : 'No size yet';
  $('#pPrice').textContent = money(pr.total);
  $('#addCart').textContent = S.size ? 'Add to cart' : 'Choose size';
  if (nameEl.textContent !== S.name && !nameEl.isContentEditable) nameEl.textContent = S.name;
  $('#b-heart').classList.toggle('fav', FAVS.includes(dKey()));
  if (!accEl.hidden) accEl.innerHTML = accHTML();
}

/* ---------- history + change pipeline ---------- */
const undoBtn = $('#undo'), redoBtn = $('#redo');
undoBtn.innerHTML = I.undo + 'Undo';
redoBtn.innerHTML = I.redo + 'Redo';
const accEl = $('#acc'), sumBtn = $('#sum');
$('#sumIc').innerHTML = I.chev;
sumBtn.onclick = () => { accEl.hidden = !accEl.hidden; sumBtn.setAttribute('aria-expanded', !accEl.hidden); refreshMeta(); };
$('#reset').innerHTML = I.reset + 'Reset';
function updUndo() { undoBtn.disabled = hi <= 0; redoBtn.disabled = hi >= HIST.length - 1; }
function commit() {
  HIST = HIST.slice(0, hi + 1);
  HIST.push(clone(S));
  if (HIST.length > 80) HIST.shift();
  hi = HIST.length - 1;
  updUndo();
  persist();
}
function refresh() { refreshMeta(); renderView(); updMinis(); }
function change(fn, { anim = true, quiet = false } = {}) {
  const before = JSON.stringify(S);
  fn(S);
  const notes = fix(S);
  if (JSON.stringify(S) === before) return false;
  showJacket(anim);
  commit();
  refresh();
  if (notes.length && !quiet) toast(notes[0], 3200);
  return true;
}
let liveT;
function live(fn) {
  fn(S);
  fix(S);
  showJacket(false);
  refreshMeta();
  updMinis();
  clearTimeout(liveT);
  liveT = setTimeout(commit, 600);
}
function applySnap(s) {
  S = clone(s);
  showJacket(true);
  applyGrade();
  applyReal();
  refresh();
  updUndo();
  persist();
}
function undo() { if (hi > 0) { hi--; applySnap(HIST[hi]); } }
function redo() { if (hi < HIST.length - 1) { hi++; applySnap(HIST[hi]); } }
undoBtn.onclick = undo;
redoBtn.onclick = redo;

/* ---------- persistence ---------- */
let persT;
// the order form and the menu's cart button read the cart from the store
function syncCart() {
  const old = store.get().designs;
  if (old.length !== CART.length || old.some((it, i) => it !== CART[i])) store.set({ designs: [...CART] });
}
function persist() {
  syncCart();
  clearTimeout(persT);
  persT = setTimeout(() => {
    try { localStorage.setItem(STORE, JSON.stringify({ S, lib: LIB, favs: FAVS, cart: CART })); }
    catch (e) { toast('Browser storage is full — remove some saved designs'); }
  }, 300);
}
const dKey = (s = S) => JSON.stringify({ ...s, name: '', grade: 0, detail: 0, note: '' });
function load() {
  try {
    const j = JSON.parse(localStorage.getItem(STORE) || 'null');
    if (j) {
      if (j.S) S = merge(j.S);
      LIB = (j.lib || []).map(merge);
      FAVS = Array.isArray(j.favs) ? j.favs : [];
      CART = (Array.isArray(j.cart) ? j.cart : []).map((it) => ({ s: merge(it.s), price: it.price, ...(isPic(it.img) && { img: it.img }) }));
      CART.forEach((it, i) => { it.s.name = freeName(it.s.name, CART.slice(0, i).map((o) => o.s.name)); });
    }
  } catch (e) { /* corrupt storage: start fresh */ }
  const m = location.hash.match(/#d=([^&]+)/);
  if (m) {
    try { S = merge(JSON.parse(decodeURIComponent(escape(atob(m[1]))))); setTimeout(() => toast('Shared design loaded'), 600); }
    catch (e) { setTimeout(() => toast('That share link is broken'), 600); }
  }
}

/* ---------- tabs + side ---------- */
const TABS = ['MATERIALS', 'STYLE', 'COLORS', 'DESIGNS', 'SIZE'];
const TABVIEW = { MATERIALS: 'mat', STYLE: 'style', COLORS: 'colors', DESIGNS: 'designs', SIZE: 'size' };
const TABICON = { MATERIALS: I.wool, STYLE: I.shirt, COLORS: I.drop, DESIGNS: I.patch, SIZE: I.ruler };
$('#tabs').innerHTML = TABS.map((t) => `<button type="button" data-t="${t}">${TABICON[t]}<span>${t[0] + t.slice(1).toLowerCase()}</span></button>`).join('');
$$('#tabs button').forEach((b) => { b.onclick = () => { if (phone && b.dataset.t === tab && !root.classList.contains('sheet-min')) setSheet('min'); else { if (root.classList.contains('sheet-min')) setSheet('half'); setTab(b.dataset.t); } }; });
function renderView() {
  const v = TABVIEW[tab], el = V[v], st = el.scrollTop;
  ({ mat: renderMat, style: renderStyle, colors: renderColors, designs: renderDesigns, size: renderSize })[v]();
  el.scrollTop = st;
  initRanges(el);
}
function setTab(t) {
  const changed = t !== tab;
  tab = t;
  root.dataset.tab = t;
  $$('#tabs button').forEach((b) => { b.classList.toggle('on', b.dataset.t === t); b.setAttribute('aria-pressed', b.dataset.t === t); });
  if (changed) V[TABVIEW[t]].scrollTop = 0;
  renderView();
  $$('.view').forEach((el) => el.classList.toggle('on', el.id === 'v-' + TABVIEW[t]));
  use3D.setState({ selected: t === 'DESIGNS' ? selPlace : null });
  if (t === 'DESIGNS') { if (!fromJacket) lookAt(selPlace); }
  else if (t === 'STYLE' && STYLE[sideItem].view && camView !== STYLE[sideItem].view) setView(STYLE[sideItem].view);
}
const STYLE = {
  Collar: { icon: I.collar, view: 'front', groups: [{ k: 'collar', label: 'Collar style', opts: Object.keys(PR.collar), price: (o) => PR.collar[o] }] },
  Pockets: { icon: I.pocket, view: 'front', groups: [{ k: 'pockets', label: 'Pockets style', opts: Object.keys(PR.pockets), price: (o) => PR.pockets[o] }, { k: 'chestPocket', label: 'Add chest pocket', bool: 1, price: () => PR.chestPocket }, { k: 'pocketPiping', label: 'Add pockets piping', bool: 1, price: () => PR.piping }] },
  Knit: { icon: I.knit, view: 'front', note: 'Applies to the knit collar, cuffs and waistband.', groups: [{ k: 'knit', label: 'Knit style', opts: KNITS, price: () => 0 }] },
  Cuffs: { icon: I.cuff, view: 'front', groups: [{ k: 'cuff', label: 'Cuff style', opts: Object.keys(PR.cuff), price: (o) => PR.cuff[o] }] },
  Closure: { icon: I.zip, view: 'front', groups: [{ k: 'closure', label: 'Front closure', opts: Object.keys(PR.closure), price: (o) => PR.closure[o] }, { k: 'flap', label: 'Add flap (zip + buttons)', bool: 1, price: () => PR.flap, off: (s) => s.body === 'Polyester Satin' && 'Not available on a Polyester Satin body' }] },
  Lining: { icon: I.lining, view: 'inside', groups: [{ k: 'lining', label: 'Inside lining', opts: Object.keys(PR.lining), price: (o) => PR.lining[o] }, { k: 'zipout', label: 'Add ½ zip-out lining', bool: 1, price: () => PR.zipout }] },
  Shoulders: { icon: I.shoulder, view: 'front', groups: [{ k: 'inserts', label: 'Shoulder inserts', opts: Object.keys(PR.inserts), price: (o) => PR.inserts[o] }, { k: 'shoulderPiping', label: 'Add shoulder piping', bool: 1, price: () => PR.shoulderPiping }] },
  Sleeves: { icon: I.sleeve, view: 'front', groups: [{ k: 'sleeveStyle', label: 'Sleeves style', opts: ['Set-In', 'Raglan'], price: (o) => sleeveCost(S, S.sleeves, o) - sleeveCost(S, S.sleeves, 'Set-In') }, { k: 'sleeveStripe', label: 'Add sleeves stripe', bool: 1, price: () => PR.sleeveStripe }] },
};
// which part of the drawing shows each choice
const CROP = { collar: [165, 40, 170, 119], pockets: [150, 330, 200, 140], knit: [140, 420, 220, 90], cuff: [70, 380, 120, 84], closure: [180, 120, 140, 98], lining: VB, inserts: [110, 70, 280, 130], sleeveStyle: [60, 70, 380, 200] };
const BOOLS = new Set(['split', 'flap', 'zipout', 'chestPocket', 'pocketPiping', 'shoulderPiping', 'sleeveStripe']);
$('#side').innerHTML = '<small>Jacket parts</small>' + Object.entries(STYLE).map(([n, d]) => `<button type="button" class="sb" data-s="${n}">${d.icon}${n}</button>`).join('');
$$('#side .sb').forEach((b) => {
  b.onclick = () => {
    setSide(b.dataset.s);
    if (tab !== 'STYLE') setTab('STYLE');
  };
});
function setSide(n) {
  sideItem = n;
  $$('#side .sb').forEach((b) => b.classList.toggle('on', b.dataset.s === n));
  if (phone) $(`#side .sb[data-s="${n}"]`).scrollIntoView({ block: 'nearest', inline: 'center' });
  if (tab === 'STYLE') { V.style.scrollTop = 0; renderView(); }
  const want = STYLE[n].view;
  if (want && camView !== want) setView(want);
}
// ---- the 3D jacket talks back
let fromJacket = false;
function choose(k) { selPlace = k; use3D.setState({ selected: k }); renderDesigns(); initRanges(V.designs); }
const lim = (v, a) => Math.min(a, Math.max(-a, v));
bridge.designer = {
  view: (v) => { if (camView !== v) setView(v); },
  select(k) {
    if (tab === 'DESIGNS' && selPlace === k) { use3D.setState({ selected: k }); return; }
    fromJacket = true;
    selPlace = k;
    if (tab === 'DESIGNS') choose(k); else setTab('DESIGNS');
    fromJacket = false;
  },
  move(k, to) {
    live((s) => {
      const pl = s.d[k], sp = SPOT[k];
      if ('x' in to) { pl.at.x = R1(lim(to.x, sp.dx * 100)); pl.at.y = R1(lim(to.y, sp.dy * 100)); }
      if ('r' in to) { let a = Math.round(to.r); a = ((((a + 180) % 360) + 360) % 360) - 180; pl.at.r = Math.abs(a) < 3 ? 0 : a; }
      if ('scale' in to) pl[pl.mode].scale = Math.round(Math.min(pl.mode === 'upload' ? 120 : 170, Math.max(40, to.scale)));
    });
  },
  moved: () => renderView(),
};
let was3D = false, wasFlat = false;
const off3D = use3D.subscribe((o) => {
  if (o.ready === was3D && o.failed === wasFlat) return;
  was3D = o.ready;
  wasFlat = o.failed;
  if (wasFlat) bigs.splice(0).forEach((b) => b.ok(null));
  root.classList.toggle('d3', was3D);
  root.classList.toggle('flat', wasFlat);
  if (was3D) { modelWrap.className = 'full'; updMinis(); setTimeout(fillPics, 1500); } else if (wasFlat) { if (!views().includes(camView)) setView('front'); showJacket(false); updMinis(); renderLib(); }
});
/* ---------- phone: the options sheet ---------- */
function setSheet(to) { for (const k of ['min', 'half', 'full']) root.classList.toggle('sheet-' + k, k === to); }
setSheet('half');
const grab = $('#grab');
grab.addEventListener('pointerdown', (e) => {
  const panel = $('#panel'), y0 = e.clientY, h0 = panel.offsetHeight, t0 = e.timeStamp;
  let y = y0;
  grab.setPointerCapture(e.pointerId);
  panel.style.transition = 'none';
  const move = (ev) => { y = ev.clientY; panel.style.height = Math.max(70, h0 + y0 - y) + 'px'; };
  const stop = (ev) => {
    grab.removeEventListener('pointermove', move);
    const now = root.classList.contains('sheet-full') ? 2 : root.classList.contains('sheet-min') ? 0 : 1, by = y0 - y, flick = Math.abs(by) / Math.max(1, ev.timeStamp - t0) > 0.4;
    const step = Math.abs(by) < 6 ? (now === 2 ? -1 : 1) : Math.abs(by) > 60 || flick ? Math.sign(by) : 0; // a tap opens it one step further
    panel.style.transition = panel.style.height = '';
    setSheet(['min', 'half', 'full'][lim(now + step - 1, 1) + 1]);
  };
  grab.addEventListener('pointermove', move);
  grab.addEventListener('pointerup', stop, { once: true });
  grab.addEventListener('pointercancel', stop, { once: true });
});
grab.onclick = (e) => { if (!e.detail) setSheet(root.classList.contains('sheet-half') ? 'full' : 'half'); }; // keyboard

/* ---------- views ---------- */
const opt = (k, v, label, on, pr, extra = '') => `<button class="opt${on ? ' on' : ''}" data-k="${k}" data-v="${esc(v)}"${extra}>${label}${pr ? `<i>+${money(pr)}</i>` : ''}</button>`;
const MCATS = [['all', 'All', I.grid], ['wool', 'Wool', I.wool], ['leather', 'Leather', I.leather], ['cotton', 'Cotton', I.cotton], ['synthetic', 'Synthetic', I.synth]];
// a square of the real cloth (3d/make-swatches.mjs) dyed in the jacket's colour
const SWATCH = { 'Melton Wool': 'melton', 'Cowhide Leather': 'cowhide', 'Sheep Leather': 'sheepskin', 'Faux Leather': 'faux', 'Cotton Fleece': 'fleece', 'Polyester Satin': 'satin', 'Cotton Twill': 'twill', Softshell: 'softshell', Nylon: 'nylon' };
const dyed = (c) => (lum(c) < 0.25 ? shade(c, 42) : c); // the weave would be lost in a very dark square
const matCard = (attr, m, color, on, cost) => `<button type="button" class="card${on ? ' on' : ''}" data-${attr}="${m}" title="${m}" aria-pressed="${on}"><span class="im" style="background-color:${dyed(nearest(color, MAT[m].colors))};background-image:url(/3d/tex/swatch-${SWATCH[m]}.webp)"></span><span class="nm">${SHORT[m]}<i>${cost}</i></span></button>`;
function renderMat() {
  const list = Object.keys(MAT).filter((m) => matCat === 'all' || MAT[m].cat === matCat);
  let h = `<h3>Body material<small>body price</small></h3>`;
  h += `<div class="cats">${MCATS.map(([id, n, svg]) => `<button class="cat${id === matCat ? ' on' : ''}" data-mc="${id}"><span class="t">${svg}</span>${n}</button>`).join('')}</div>`;
  h += `<div class="grid">${list.map((m) => matCard('mat', m, S.c.body, S.body === m, money(MAT[m].body))).join('')}</div>`;
  const sl = SLEEVES_FOR(S.body);
  h += `<div class="lbl">Left and right sleeve</div><div class="opts">${opt('split', '0', 'Same', !S.split)}${opt('split', '1', 'Different', S.split)}</div>`;
  h += `<div class="lbl">${S.split ? 'Left sleeve' : 'Sleeves'} material<b>${sl.length > 1 ? 'Melton Wool bodies can mix' : 'Matches the body'}</b></div>`;
  h += `<div class="grid four">${sl.map((m) => matCard('k="sleeves" data-v', m, S.c.sleeves, S.sleeves === m, money(sleeveCost(S, m, S.sleeveStyle, m) / (S.split ? 2 : 1)))).join('')}</div>`;
  if (S.split) h += `<div class="lbl">Right sleeve material</div><div class="grid four">${sl.map((m) => matCard('k="sleeveR" data-v', m, S.c.sleeveR, S.sleeveR === m, money(sleeveCost(S, m, S.sleeveStyle, m) / 2))).join('')}</div>`;
  h += `<div class="lbl">Sleeves style</div><div class="opts">${['Set-In', 'Raglan'].map((o) => opt('sleeveStyle', o, o, S.sleeveStyle === o).replace('</button>', `<i>${money(sleeveCost(S, S.sleeves, o))}</i></button>`)).join('')}</div>`;
  const trims = [['cuffs', 'Cuffs'], ['band', 'Waistband'], ['pockets', 'Pockets']];
  if (KNIT_COLLAR.test(S.collar)) trims.unshift(['collar', 'Collar']);
  for (const [k, l] of trims) {
    const L = k === 'pockets' ? ['sleeves', 'body'] : ['knit', 'body', 'sleeves'], seen = new Set();
    h += `<div class="lbl">${l} material</div><div class="opts">${L.map((v) => { const n = v === 'knit' ? 'Ribbed Knit' : S[v]; if (seen.has(n)) return ''; seen.add(n); return `<button class="opt${trimMaterial(S, k) === n || (k === 'pockets' && (S.trim.pockets === 'body' ? S.body : S.sleeves) === n) ? ' on' : ''}" data-trim="${k}" data-v="${v}">${n}</button>`; }).join('')}</div>`;
  }
  V.mat.innerHTML = h;
}
function accHTML() {
  const pr = price();
  const G2 = [['mat', 'Materials'], ['style', 'Style'], ['des', 'Designs'], ['size', 'Size']];
  return G2.map(([g, t]) => {
    const it = pr.items.filter((i) => i.g === g);
    const body = it.length ? it.map((i) => `<div class="it"><span class="pc">${esc(i.label)}</span><span class="pr">${i.amt ? money(i.amt) : 'Included'}</span></div>`).join('') : `<div class="empty">${g === 'des' ? 'No designs yet — add one in Designs' : 'Pick a size in the Size tab'}</div>`;
    return `<div class="row${accOpen === g ? ' open' : ''}" data-row="${g}"><button class="rh"><span>${t}<span class="cnt">· ${money(pr.sum(g))}</span></span>${I.chev}</button><div class="rbody"><div>${body}</div></div></div>`;
  }).join('');
}
function renderStyle() {
  const d = STYLE[sideItem];
  let h = `<h3>${sideItem}</h3>`;
  if (d.note) h += `<p class="note" style="margin-top:-6px">${d.note}</p>`;
  for (const g of d.groups) {
    const off = g.off && g.off(S);
    if (g.bool) {
      h += `<div class="lbl">${g.label}${g.price() ? `<b>+${money(g.price())}</b>` : ''}</div>`;
      h += off ? `<p class="note">${off}</p>` : `<div class="opts">${opt(g.k, '0', 'No', !S[g.k])}${opt(g.k, '1', 'Yes', S[g.k])}</div>`;
    } else {
      const box = CROP[g.k];
      h += `<div class="lbl">${g.label}</div><div class="grid two">${g.opts.map((o) => `<button type="button" class="card draw${S[g.k] === o ? ' on' : ''}" data-k="${g.k}" data-v="${esc(o)}" aria-pressed="${S[g.k] === o}"><span class="im" style="background-image:url('${svgURL(jacketSVG({ ...S, [g.k]: o }, g.k === 'lining' ? 'inside' : 'front', box))}')"></span><span class="nm">${o.replace(/ (Collar|Pockets|Knit)$/, '')}<i>${g.price(o) ? '+' + money(g.price(o)) : ''}</i></span></button>`).join('')}</div>`;
    }
  }
  V.style.innerHTML = h;
}
function renderColors() {
  const fields = FIELDS.filter((f) => !f[3] || f[3](S));
  if (!fields.some((f) => f[0] === colOpen)) colOpen = fields[0][0];
  let h = `<h3>Colors<small>${fields.length} parts</small></h3>`;
  h += `<div class="lbl" style="margin-top:0">Team colours<button type="button" class="lk" data-shuf="1">${I.shuffle}Shuffle</button></div><div class="teams">${PRESETS.map(([n, P], i) => `<button type="button" class="team" data-preset="${i}"><i style="background:linear-gradient(115deg,${P.body} 50%,${P.sleeves} 50%)"></i>${n}</button>`).join('')}</div>`;
  h += `<div class="acc">${fields.map(([k, label, list]) => {
    const L = list(S), part = Object.keys(TRIM_KEY).find((x) => TRIM_KEY[x] === k), cur = part ? trimColor(S, part) : S.c[k];
    return `<div class="row${colOpen === k ? ' open' : ''}" data-crow="${k}"><button class="rh"><span><span class="cdot" style="background:${cur}"></span>${k === 'sleeves' && S.split ? 'Left Sleeve' : label}</span><span class="cname">${part && !S.c[k] ? 'As knit base · ' : ''}${cname(cur)}</span>${I.chev}</button><div class="rbody"><div>${palette('ck', k, cur, L)}${part && S.c[k] ? `<button class="ob sm ghost flw" data-follow="${k}">Match the knit base</button>` : ''}</div></div></div>`;
  }).join('')}</div>`;
  V.colors.innerHTML = h;
}
const swRow = (path, cur, list = ALL) => palette('dk', path, cur, list);
// swatches, the last colours used, and a free HEX colour
function palette(attr, path, cur, list) {
  const sw = (c) => `<button class="sw${c === cur ? ' on' : ''}" data-${attr}="${path}" data-hex="${c}" title="${cname(c)}" aria-label="${cname(c)}" style="background:${c}"></button>`;
  return `<div class="sws wrap">${list.map(sw).join('')}</div>`
    + (RECENT.length ? `<div class="rec"><span>Recent</span><div class="sws wrap">${RECENT.map(sw).join('')}</div></div>` : '')
    + `<div class="hexr"><input type="color" value="${cur}" data-pick="${attr}" data-path="${path}" aria-label="Pick any colour"><input class="inp" value="${cur.toUpperCase()}" maxlength="7" spellcheck="false" data-pick="${attr}" data-path="${path}" aria-label="HEX colour"><span>${cname(cur)}</span></div>`;
}
let RECENT = [];
try { RECENT = JSON.parse(localStorage.getItem('sc-recent-colors') || '[]').filter((c) => HEX.test(c)).slice(0, 8); } catch (e) { /* private mode */ }
function used(c) {
  RECENT = [c, ...RECENT.filter((x) => x !== c)].slice(0, 8);
  try { localStorage.setItem('sc-recent-colors', JSON.stringify(RECENT)); } catch (e) { /* private mode */ }
}
function setColor(attr, path, c) {
  if (attr === 'ck') S.c[path] = c;
  else { const [obj, f] = getPath(path); obj[f] = c; }
}
const dopt = (path, v, label, on, extra = '') => `<button class="opt${on ? ' on' : ''}" data-dk="${path}" data-v="${esc(v)}"${extra}>${label}</button>`;
function renderDesigns() {
  const P = PLACES[selPlace], pl = S.d[selPlace], n = Object.keys(PLACES).filter((k) => active(S.d[k])).length;
  let h = `<h3>Designs<small>${n} of 10 placements used</small></h3>`;
  const chip = (k) => `<button class="opt${k === selPlace ? ' on' : ''}" data-pl="${k}">${active(S.d[k]) ? '<span class="dot"></span>' : ''}${PLACES[k].n}<i>${money(PLACES[k].p)}</i></button>`;
  h += `<div class="lbl" style="margin-top:0">Front &amp; sleeves</div><div class="opts plc">${Object.keys(PLACES).filter((k) => PLACES[k].v === 'front').map(chip).join('')}</div>`;
  h += `<div class="lbl">Back</div><div class="opts plc">${Object.keys(PLACES).filter((k) => PLACES[k].v === 'back').map(chip).join('')}</div>`;
  h += `<div class="hdr"><div class="lbl">${P.n} · ${active(pl) ? 'adds ' + money(P.p) : 'not used'}</div>${pl.mode ? '<button class="ob sm ghost" data-rm="1">Remove</button>' : ''}</div>`;
  h += `<div class="opts">${P.modes.map((m) => `<button class="opt${pl.mode === m ? ' on' : ''}" data-mode="${m}">${MODES[m]}</button>`).join('')}</div>`;
  h += libraryHTML(P);
  const base = selPlace;
  if (pl.mode === 'name') {
    const x = pl.name;
    h += `<input class="inp" data-din="${base}.name.text" maxlength="${Math.max(P.max, 14)}" placeholder="Type a name" value="${esc(x.text)}">`;
    h += `<div class="sl"><div class="sll"><span>Letter size</span><b>${x.scale || 100}%</b></div><input type="range" data-lsize="${base}.name" min="40" max="170" value="${x.scale || 100}"></div>`;
    if (P.g.arc) h += `<div class="lbl">Appearance</div><div class="opts">${['Straight', 'Arched'].map((o) => dopt(`${base}.name.appearance`, o, o, x.appearance === o)).join('')}</div>`;
    h += `<div class="lbl">Font</div><div class="opts fonts">${FONTS.map(([f, css]) => dopt(`${base}.name.font`, f, f, x.font === f, ` style="font-family:${css.replace(/"/g, '')}"`)).join('')}</div>`;
    h += `<div class="lbl">Fill colour<b>${cname(x.fill)}</b></div>${swRow(`${base}.name.fill`, x.fill)}`;
    h += `<div class="lbl">Stroke colour<b>${cname(x.stroke)}</b></div>${swRow(`${base}.name.stroke`, x.stroke)}`;
    h += `<div class="sl"><div class="sll"><span>Outline width</span><b>${x.outline ? x.outline + '%' : 'None'}</b></div><input type="range" data-outline="${base}" min="0" max="200" step="10" value="${x.outline}" aria-label="Outline width"></div>`;
  } else if (pl.mode === 'letters') {
    const x = pl.letters;
    h += `<input class="inp" data-din="${base}.letters.text" maxlength="${P.max}" placeholder="Up to ${P.max} letters or numbers" value="${esc(x.text)}">`;
    h += `<div class="sl"><div class="sll"><span>Letter size</span><b>${x.scale || 100}%</b></div><input type="range" data-lsize="${base}.letters" min="40" max="170" value="${x.scale || 100}"></div>`;
    h += `<div class="lbl">Treatment</div><div class="opts">${['Felt Patch', 'Embroidery'].map((o) => dopt(`${base}.letters.treatment`, o, o === 'Felt Patch' ? 'Felt patch (chenille)' : 'Embroidery', x.treatment === o)).join('')}</div>`;
    h += `<div class="lbl">Appearance</div><div class="opts">${['Straight', 'Staggered'].map((o) => dopt(`${base}.letters.appearance`, o, o, x.appearance === o)).join('')}</div>`;
    h += `<div class="lbl">Font</div><div class="opts fonts">${FONTS.map(([f, css]) => dopt(`${base}.letters.font`, f, f, x.font === f, ` style="font-family:${css.replace(/"/g, '')}"`)).join('')}</div>`;
    h += `<div class="lbl">Fill colour<b>${cname(x.fill)}</b></div>${swRow(`${base}.letters.fill`, x.fill)}`;
    h += `<div class="lbl">Inner border<b>${cname(x.border)}</b></div>${swRow(`${base}.letters.border`, x.border)}`;
    h += `<div class="lbl">Outer border<b>${cname(x.outer)}</b></div>${swRow(`${base}.letters.outer`, x.outer)}`;
  } else if (pl.mode === 'symbol') {
    const x = pl.symbol, types = SYMTYPES.filter(([t]) => !(t === 'editable' && /pocket/.test(base)));
    h += `<div class="lbl">Artwork type</div><div class="opts">${types.map(([t, l]) => dopt(`${base}.symbol.type`, t, l, x.type === t)).join('')}</div>`;
    h += `<div class="syms">${(SYMS[x.type] || []).map(([id, l]) => `<button class="sym${x.id === id ? ' on' : ''}" data-dk="${base}.symbol.id" data-v="${id}" title="${l}" style="background-image:url('${symURL({ ...x, id })}')"></button>`).join('')}</div>`;
    if (x.type === 'editable') {
      const two = x.id === 'crest' || x.id === 'shieldtext';
      h += `<input class="inp" data-din="${base}.symbol.t1" maxlength="14" placeholder="${two ? 'Top text' : 'Text'}" value="${esc(x.t1)}">`;
      if (two) h += `<input class="inp" data-din="${base}.symbol.t2" maxlength="4" placeholder="Centre text (e.g. 27)" value="${esc(x.t2)}">`;
    }
    if (x.type !== 'flags') {
      h += `<div class="lbl">First colour<b>${cname(x.c1)}</b></div>${swRow(`${base}.symbol.c1`, x.c1)}`;
      h += `<div class="lbl">Second colour<b>${cname(x.c2)}</b></div>${swRow(`${base}.symbol.c2`, x.c2)}`;
      h += `<div class="lbl">Third colour<b>${cname(x.c3)}</b></div>${swRow(`${base}.symbol.c3`, x.c3)}`;
    } else h += '<p class="note">Flags are stitched in their official colours.</p>';
  } else if (pl.mode === 'upload') {
    const x = pl.upload;
    h += `<div class="upl"><span class="pv" style="${x.img ? `background-image:url('${x.img}')` : ''}"></span><div style="display:flex;flex-direction:column;gap:8px;flex:1"><button class="ob sm" data-upl="1">${x.img ? 'Replace image' : 'Upload image'}</button><span class="note" style="margin:0">PNG, JPG, WEBP or SVG. We redraw it for embroidery and send a proof.</span></div></div>`;
    h += `<div class="lbl">Remove white background</div><div class="opts">${dopt(`${base}.upload.bg`, '0', 'Keep', !x.bg)}${dopt(`${base}.upload.bg`, '1', 'Remove', x.bg)}</div>`;
    h += `<div class="sl"><div class="sll"><span>Artwork size</span><b id="uplV">${x.scale}%</b></div><input type="range" data-urange="${base}" min="40" max="120" value="${x.scale}"></div>`;
  } else {
    h += `<p class="note">Choose ${P.modes.length > 1 ? 'Name, Letters, Symbol or Upload' : 'Name'} to add artwork here. Each placement is priced once: ${money(P.p)}.</p>`;
  }
  if (active(pl)) {
    const sp = SPOT[base], row = (k, l, a, u) => `<div class="sl"><div class="sll"><span>${l}</span><b>${pl.at[k]}${u}</b></div><input type="range" data-pose="${k}" min="${-a}" max="${a}" step="${k === 'r' ? 1 : 0.1}" value="${pl.at[k]}" aria-label="${l}"></div>`;
    if (pl.mode === 'symbol') h += `<div class="sl"><div class="sll"><span>Patch size</span><b>${pl.symbol.scale}%</b></div><input type="range" data-lsize="${base}.symbol" min="40" max="170" value="${pl.symbol.scale}" aria-label="Patch size"></div>`;
    h += `<div class="hdr"><div class="lbl">Position</div><button class="ob sm ghost" data-centre="1">Centre</button></div>`;
    h += row('x', 'Left / right', R1(sp.dx * 100), ' cm') + row('y', 'Down / up', R1(sp.dy * 100), ' cm') + row('r', 'Rotation', 180, '°');
    h += '<p class="note">Or drag it on the jacket. The blue dot turns and resizes it.</p>';
  }
  const on = layers();
  if (on.length > 1) h += `<div class="lbl">Layers<b>top first</b></div><div class="lay">${on.map((k, i) => `<div class="ly${k === selPlace ? ' on' : ''}"><button data-pl="${k}">${PLACES[k].n}<i>${esc(describe(S.d[k]))}</i></button><button data-up="${k}" aria-label="Bring ${PLACES[k].n} forward"${i ? '' : ' disabled'}>↑</button><button data-down="${k}" aria-label="Send ${PLACES[k].n} back"${i < on.length - 1 ? '' : ' disabled'}>↓</button><button data-off="${k}" aria-label="Remove ${PLACES[k].n}">×</button></div>`).join('')}</div>`;
  V.designs.innerHTML = h;
}
// top layer first
const layers = () => Object.keys(PLACES).filter((k) => active(S.d[k])).sort((a, b) => S.d[a].z - S.d[b].z).reverse();
function shift(k, by) {
  const L = layers().reverse(), i = L.indexOf(k);
  L.splice(i, 1);
  L.splice(i + by, 0, k);
  change((s) => { L.forEach((x, n) => { s.d[x].z = n; }); }, { anim: false });
}
// every ready-made patch in one searchable list
const PATCHES = [
  ...SYMTYPES.flatMap(([t, l]) => SYMS[t].map(([id, n]) => ({ cat: l, type: t, id, n }))),
  ...[...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map((c) => ({ cat: 'Chenille letters', text: c, n: 'Letter ' + c })),
  ...[...'0123456789'].map((c) => ({ cat: 'Numbers', text: c, n: 'Number ' + c })),
];
let patchQ = '', patchCat = '';
function patchHits(P) {
  const q = patchQ.trim().toLowerCase();
  if (!q && !patchCat) return [];
  return PATCHES.filter((x) => P.modes.includes(x.text ? 'letters' : 'symbol') && !(x.type === 'editable' && /pocket/.test(selPlace)) && (!patchCat || x.cat === patchCat) && `${x.n} ${x.cat} patch`.toLowerCase().includes(q));
}
const patchGrid = (P) => { const L = patchHits(P); return L.length ? L.map((x) => (x.text ? `<button class="sym ltr" data-patch="${PATCHES.indexOf(x)}" title="${x.n}">${x.text}</button>` : `<button class="sym" data-patch="${PATCHES.indexOf(x)}" title="${x.n}" aria-label="${x.n}" style="background-image:url('${symURL({ ...S.d[selPlace].symbol, id: x.id })}')"></button>`)).join('') : (patchQ || patchCat) ? '<p class="note">No patch matches. You can upload your own logo instead.</p>' : ''; };
function libraryHTML(P) {
  if (!P.modes.includes('symbol') && !P.modes.includes('letters')) return '';
  const cats = [...new Set(PATCHES.map((x) => x.cat))];
  return `<div class="lbl">Patch library<b>${PATCHES.length} patches</b></div><input class="inp" type="search" id="patchQ" placeholder="Search: star, wing, flag, 7…" value="${esc(patchQ)}" aria-label="Search patches"><div class="opts">${cats.map((c) => `<button class="opt${c === patchCat ? ' on' : ''}" data-pcat="${c}">${c}</button>`).join('')}</div><div class="syms lib" id="patchGrid">${patchGrid(P)}</div>`;
}
function renderSize() {
  const u = S.unit;
  let h = `<h3>Size<small>unisex · made to order</small></h3>`;
  h += `<div class="opts" style="margin-top:0">${SIZES.map((z) => opt('size', z.n, z.n, S.size === z.n, z.p)).join('')}${opt('size', 'Custom', 'Custom measurements', S.size === 'Custom')}</div>`;
  h += `<div class="lbl">Units</div><div class="opts">${opt('unit', 'in', 'Inches', u === 'in')}${opt('unit', 'cm', 'Centimetres', u === 'cm')}</div>`;
  if (S.size === 'Custom') {
    h += MEAS.map(([k, l, mn, mx], i) => {
      const f = u === 'cm' ? 2.54 : 1, v = R1(S.custom[k] * f);
      return `<div class="sl"><div class="sll"><span>${l}</span><b id="m-${k}">${v} ${u}</b></div><input type="range" data-meas="${k}" min="${R1(mn * f)}" max="${R1(mx * f)}" step="${u === 'cm' ? 0.5 : 0.25}" value="${v}"></div>`;
    }).join('');
    h += `<p class="note">Priced like the closest standard size that fits your chest and back length; past 6XL each extra ${u === 'cm' ? 'inch' : 'inch'} adds $1.</p>`;
  } else if (S.size) {
    const z = SIZES.find((x) => x.n === S.size), vals = u === 'cm' ? z.cm : z.in;
    h += `<div class="mt">${MEAS.map(([, l], i) => `<div class="dr"><span>${l}</span><b>${vals[i]} ${u}</b></div>`).join('')}</div>`;
  } else h += '<p class="note">Pick a size to see its garment measurements. Not sure? Lay your favourite jacket flat and compare, or use custom measurements.</p>';
  h += `<div class="lbl">Special instructions</div><textarea class="inp" id="noteIn" maxlength="600" placeholder="Anything we should know: team name spelling, deadline, patch placement…">${esc(S.note)}</textarea>`;
  h += '<p class="note">Production takes 10–12 days. We email a proof of your jacket and confirm before anything is cut. <a href="/size-guide">Size guide</a></p>';
  V.size.innerHTML = h;
}

/* ---------- panel interactions ---------- */
const getPath = (path) => { const [k, m, f] = path.split('.'); return [S.d[k][m], f]; };
$('#panel').addEventListener('click', (e) => {
  const t = e.target.closest('button');
  if (!t) return;
  const ds = t.dataset;
  if (ds.mc) { matCat = ds.mc; renderMat(); $$('#v-mat .card').forEach((c, i) => c.animate([{ opacity: 0, transform: 'translateY(14px) scale(.96)' }, { opacity: 1, transform: 'none' }], { duration: 500, delay: i * 45, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'backwards' })); return; }
  if (ds.trim) { change((s) => { s.trim[ds.trim] = ds.v; }); return; }
  if (ds.follow) { change((s) => { delete s.c[ds.follow]; }); return; }
  if (ds.mat) { change((s) => { s.body = ds.mat; }); return; }
  if (ds.k) {
    const k = ds.k, v = BOOLS.has(k) ? ds.v === '1' : ds.v;
    if (k === 'unit') { S.unit = v; renderSize(); initRanges(V.size); persist(); return; }
    if (k === 'size') { change((s) => { s.size = v; }, { anim: false }); return; }
    change((s) => { s[k] = v; });
    if (k === 'lining' || k === 'zipout') { if (camView !== 'inside') setView('inside'); }
    return;
  }
  if (ds.hex) used(ds.hex);
  if (ds.ck) { change((s) => { s.c[ds.ck] = ds.hex; }); return; }
  if (ds.shuf) { shuffleTeam(); return; }
  if (ds.preset) {
    const [n, P] = PRESETS[+ds.preset];
    change((s) => { teamColors(s, P); }, { quiet: true });
    toast(`${n} applied`);
    return;
  }
  if (t.classList.contains('rh')) {
    const row = t.parentElement;
    if (row.dataset.crow) { colOpen = colOpen === row.dataset.crow ? '' : row.dataset.crow; $$('#v-colors .row').forEach((r) => r.classList.toggle('open', r.dataset.crow === colOpen)); }
    return;
  }
  if (ds.pl) { choose(ds.pl); lookAt(selPlace); return; }
  if (ds.mode) {
    change((s) => {
      const pl = s.d[selPlace];
      pl.mode = ds.mode;
      if (ds.mode === 'name' && !pl.name.text) pl.name.text = /back/.test(selPlace) ? 'CREST' : 'Alex';
      if (ds.mode === 'letters' && !pl.letters.text) pl.letters.text = selPlace === 'back_middle' ? '27' : 'S';
    });
    if (ds.mode === 'upload' && !S.d[selPlace].upload.img) $('#file').click();
    return;
  }
  if (ds.pcat) { patchCat = patchCat === ds.pcat ? '' : ds.pcat; renderView(); return; }
  if (ds.patch) {
    const x = PATCHES[+ds.patch];
    change((s) => { const d = s.d[selPlace]; if (x.text) { d.mode = 'letters'; d.letters.text = x.text; } else { d.mode = 'symbol'; d.symbol.type = x.type; d.symbol.id = x.id; } });
    return;
  }
  if (ds.up) { shift(ds.up, 1); return; }
  if (ds.down) { shift(ds.down, -1); return; }
  if (ds.off) { change((s) => { s.d[ds.off].mode = ''; }); return; }
  if (ds.centre) { change((s) => { s.d[selPlace].at = { x: 0, y: 0, r: 0 }; }, { anim: false }); return; }
  if (ds.rm) { change((s) => { s.d[selPlace].mode = ''; }); return; }
  if (ds.upl) { $('#file').click(); return; }
  if (ds.dk) {
    const [obj, f] = getPath(ds.dk);
    if (f === 'bg') { setUploadBg(ds.v === '1'); return; }
    change(() => {
      if (ds.hex) obj[f] = ds.hex;
      else obj[f] = ds.v;
      if (f === 'type') obj.id = SYMS[ds.v][0][0];
    });
    return;
  }
});
$('#addCart').onclick = () => { if (S.size) addToCart(); else { setTab('SIZE'); if (phone) setSheet('full'); toast('Pick a size first'); } };
accEl.addEventListener('click', (e) => { const r = e.target.closest('.rh')?.parentElement; if (!r) return; accOpen = accOpen === r.dataset.row ? null : r.dataset.row; accEl.innerHTML = accHTML(); });
$('#panel').addEventListener('input', (e) => {
  const t = e.target, ds = t.dataset;
  if (t.id === 'patchQ') { patchQ = t.value; $('#patchGrid').innerHTML = patchGrid(PLACES[selPlace]); return; }
  if (ds.pick) { const c = t.value.trim().toLowerCase().replace(/^#?/, '#'); if (HEX.test(c)) live(() => setColor(ds.pick, ds.path, c)); return; }
  if (ds.pose || ds.outline) {
    const pl = S.d[selPlace], v = +t.value;
    t.parentElement.querySelector('b').textContent = ds.pose ? v + (ds.pose === 'r' ? '°' : ' cm') : v ? v + '%' : 'None';
    live(() => { if (ds.pose) pl.at[ds.pose] = v; else pl.name.outline = v; });
    return;
  }
  if (ds.din) { const [obj, f] = getPath(ds.din); live(() => { obj[f] = t.value; }); refreshChips(); return; }
  if (ds.meas) {
    const f = S.unit === 'cm' ? 2.54 : 1;
    S.custom[ds.meas] = R1(+t.value / f * 100) / 100;
    $('#m-' + ds.meas).textContent = `${t.value} ${S.unit}`;
    refreshMeta();
    clearTimeout(liveT);
    liveT = setTimeout(commit, 500);
    return;
  }
  if (ds.urange) { const v = +t.value; $('#uplV').textContent = v + '%'; live(() => { S.d[ds.urange].upload.scale = v; }); return; }
  if (ds.lsize) {
    const [k, m] = ds.lsize.split('.');
    const v = +t.value;
    const lab = t.parentElement.querySelector('b');
    if (lab) lab.textContent = v + '%';
    live(() => { S.d[k][m].scale = v; });
  }
  if (t.id === 'noteIn') { S.note = t.value; clearTimeout(liveT); liveT = setTimeout(commit, 800); }
});
$('#panel').addEventListener('change', (e) => { // a colour was settled on
  const t = e.target;
  if (!t.dataset.pick) return;
  const c = t.value.trim().toLowerCase().replace(/^#?/, '#');
  if (HEX.test(c)) used(c); else toast('Type a colour like #1A4096');
  renderView();
});
function refreshChips() {
  $$('#v-designs [data-pl]').forEach((b) => {
    const k = b.dataset.pl, on = active(S.d[k]), dot = b.querySelector('.dot');
    if (on && !dot) b.insertAdjacentHTML('afterbegin', '<span class="dot"></span>');
    if (!on && dot) dot.remove();
  });
  const n = Object.keys(PLACES).filter((k) => active(S.d[k])).length;
  const sm = $('#v-designs h3 small');
  if (sm) sm.textContent = `${n} of 10 placements used`;
  const l = $('#v-designs .hdr .lbl');
  if (l) l.textContent = `${PLACES[selPlace].n} · ${active(S.d[selPlace]) ? 'adds ' + money(PLACES[selPlace].p) : 'not used'}`;
}

/* uploads */
function readImage(file) {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => {
      const im = new Image();
      im.onload = () => {
        const k = Math.min(1, 480 / Math.max(im.width, im.height)), cv = document.createElement('canvas');
        cv.width = Math.max(1, Math.round(im.width * k));
        cv.height = Math.max(1, Math.round(im.height * k));
        cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
        res(cv.toDataURL('image/png'));
      };
      im.onerror = rej;
      im.src = r.result;
    };
    r.onerror = rej;
    r.readAsDataURL(file);
  });
}
function knockout(url) {
  return new Promise((res) => {
    const im = new Image();
    im.onload = () => {
      const cv = document.createElement('canvas');
      cv.width = im.width;
      cv.height = im.height;
      const g = cv.getContext('2d');
      g.drawImage(im, 0, 0);
      const d = g.getImageData(0, 0, cv.width, cv.height), a = d.data;
      for (let i = 0; i < a.length; i += 4) {
        const m = Math.min(a[i], a[i + 1], a[i + 2]);
        if (m > 238) a[i + 3] = 0;
        else if (m > 215) a[i + 3] = Math.round(a[i + 3] * (238 - m) / 23);
      }
      g.putImageData(d, 0, 0);
      res(cv.toDataURL('image/png'));
    };
    im.src = url;
  });
}
$('#file').addEventListener('change', async (e) => {
  const f = e.target.files[0];
  e.target.value = '';
  if (!f) return;
  if (f.size > 12 * 1024 * 1024) { toast('That image is over 12 MB'); return; }
  try {
    const raw = await readImage(f), pl = S.d[selPlace];
    const img = pl.upload.bg ? await knockout(raw) : raw;
    change((s) => { const u = s.d[selPlace].upload; u.raw = raw; u.img = img; s.d[selPlace].mode = 'upload'; });
    toast('Artwork added');
  } catch (err) { toast('Could not read that image'); }
});
async function setUploadBg(on) {
  const u = S.d[selPlace].upload;
  const img = u.raw ? (on ? await knockout(u.raw) : u.raw) : '';
  change((s) => { s.d[selPlace].upload.bg = on; s.d[selPlace].upload.img = img; });
}

/* ---------- view + zoom ---------- */
const VLABEL = { front: 'Front', left: 'Left', back: 'Back', right: 'Right', inside: 'Inside' };
const views = () => (in3D() ? ['front', 'left', 'back', 'right', 'inside'] : ['front', 'back', 'inside']);
const turn = (d) => { const L = views(), n = L.length; setView(L[(Math.max(0, L.indexOf(camView)) + d + n) % n]); };
const sideOf = (k) => (in3D() && SPOT[k].on === 'sleeve_L' ? 'left' : in3D() && SPOT[k].on === 'sleeve_R' ? 'right' : PLACES[k].v);
function lookAt(k) { const v = sideOf(k); if (camView !== v) setView(v); else bridge.viewer?.go(v); }
function setView(v) {
  camView = v;
  $('#view').innerHTML = I.view + VLABEL[v];
  use3D.setState({ view: v });
  showJacket(true);
}
$('#view').onclick = () => turn(1);
function setZoom(z) {
  zoomed = z;
  modelWrap.className = z && !in3D() ? 'mid' : 'full';
  if (in3D()) bridge.viewer?.zoom(z);
  $('#zoom').innerHTML = I.zoom + (z ? 'Fit' : 'Zoom');
  $('#zoom').classList.toggle('on', z);
}
$('#zoom').onclick = () => setZoom(!zoomed);
$('#figs').addEventListener('dblclick', () => setZoom(!zoomed));
$('#reset').onclick = () => {
  const keep = { name: S.name };
  S = { ...DEF(), ...keep };
  setZoom(false);
  setView('front');
  bridge.viewer?.reset();
  applyGrade();
  applyReal();
  commit();
  refresh();
  toast('Reset to the classic varsity');
};

/* ---------- profile ---------- */
$('#pEdit').innerHTML = I.pencil;
function startEdit() {
  nameEl.contentEditable = 'true';
  nameEl.classList.add('editing');
  nameEl.focus();
  const r = document.createRange();
  r.selectNodeContents(nameEl);
  const sel = getSelection();
  sel.removeAllRanges();
  sel.addRange(r);
}
function endEdit() {
  nameEl.contentEditable = 'false';
  nameEl.classList.remove('editing');
  getSelection().removeAllRanges();
  const v = nameEl.textContent.trim().slice(0, 40) || 'Jacket #1';
  nameEl.textContent = v;
  if (v !== S.name) { S.name = v; commit(); toast('Name updated'); }
}
$('#pEdit').onclick = () => (nameEl.isContentEditable ? endEdit() : startEdit());
nameEl.addEventListener('blur', () => { if (nameEl.isContentEditable) endEdit(); });
let lastPreset = -1;
function shuffleTeam() {
  let i;
  do { i = Math.random() * PRESETS.length | 0; } while (i === lastPreset);
  lastPreset = i;
  const [n, P] = PRESETS[i];
  change((s) => { teamColors(s, P); }, { quiet: true });
  toast(`Team colours: ${n}`);
}

/* ---------- realism -> material detail ---------- */
const realIn = $('#realIn');
function applyReal() {
  const v = S.detail;
  figs.style.setProperty('--tex', v / 100);
  $('#realVal').textContent = v + '%';
  setRange(realIn, v);
}
realIn.addEventListener('input', () => { S.detail = +realIn.value; applyReal(); });
realIn.addEventListener('change', commit);

/* ---------- filters ---------- */
$('#filt').innerHTML = FILTERS.map((F, j) => `<button type="button" data-f="${j}" title="${F.n}" aria-label="${F.n}"><i style="filter:${F.f}"></i><i style="background:${F.t}"></i></button>`).join('');
$('#filt').onclick = (e) => { const b = e.target.closest('button'); if (b) setGrade(+b.dataset.f); };
function setGrade(j) { if (j === S.grade) return; S.grade = j; applyGrade(); commit(); }
function applyGrade() {
  const F = FILTERS[S.grade];
  gradeEl.style.filter = F.f;
  tintEl.style.background = F.t;
  $$('#filt button').forEach((b) => { b.classList.toggle('on', +b.dataset.f === S.grade); b.setAttribute('aria-pressed', +b.dataset.f === S.grade); });
}

/* ---------- favourites ---------- */
$('#b-heart').onclick = () => {
  const k = dKey(), i = FAVS.indexOf(k);
  if (i >= 0) { FAVS.splice(i, 1); toast('Removed from favourites'); }
  else { shoot(); FAVS.push(k); if (FAVS.length > 40) FAVS.shift(); toast('Added to favourites'); }
  setBadge('heart', FAVS.length);
  refreshMeta();
  renderLib();
  persist();
};

/* ---------- library ---------- */
const libEl = $('#lib'), libRow = $('#libRow'), bagBtn = $('#b-bag'), saveBtn = $('#saveBtn');
let libTab = 'looks';
// a favourite is stored as the design itself, so it can be opened again
const LISTS = { looks: ['Ready designs', () => LOOKS.map((l, i) => ({ ...lookDesign(l), pic: `/3d/looks/${i + 1}.webp` }))], saved: ['Saved', () => LIB], favs: ['Favourites', () => FAVS.map((k) => { const s = merge(JSON.parse(k)); return { ...s, name: s.name || `${cname(s.c.body)} ${SHORT[s.body]}` }; })] };
function openLib(o) { libEl.classList.toggle('open', o); if (o) renderLib(); }
bagBtn.onclick = () => { fillPics(); openLib(!libEl.classList.contains('open')); };
$('#libX').onclick = () => openLib(false);
$('#libTabs').onclick = (e) => { const b = e.target.closest('button'); if (b) { libTab = b.dataset.l; renderLib(); libRow.scrollTop = 0; } };
const EMPTY = { saved: 'Save a design and it stays here, on this device.', favs: 'Tap the heart to keep a design here.' };
function renderLib() {
  setBadge('bag', LIB.length, false);
  if (!libEl.classList.contains('open')) return; // the drawings are made when someone looks
  const n = { looks: LOOKS.length, saved: LIB.length, favs: FAVS.length };
  $('#libTabs').innerHTML = Object.entries(LISTS).map(([k, [l]]) => `<button type="button" data-l="${k}" class="${k === libTab ? 'on' : ''}" aria-pressed="${k === libTab}">${l}<i>${n[k]}</i></button>`).join('');
  libRow.innerHTML = LISTS[libTab][1]().map((s, i) => `<div class="ls"><button type="button" data-i="${i}" title="${esc(s.name)}"><span style="${picCSS(s)}"></span><b>${esc(s.name)}</b><small>${money(price(s).total)}</small></button>${libTab === 'looks' ? '' : `<button type="button" class="x" data-del="${i}" aria-label="Remove ${esc(s.name)}">×</button>`}</div>`).join('') || `<div class="lempty">${EMPTY[libTab]}</div>`;
}
libRow.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  const i = +(b.dataset.del ?? b.dataset.i);
  if (b.dataset.del) {
    (libTab === 'saved' ? LIB : FAVS).splice(i, 1);
    setBadge('heart', FAVS.length, false);
    refreshMeta();
    renderLib();
    persist();
    toast(libTab === 'saved' ? 'Removed from saved designs' : 'Removed from favourites');
    return;
  }
  const { pic, ...pickd } = clone(LISTS[libTab][1]()[i]), keep = { size: S.size, unit: S.unit, custom: S.custom, note: S.note, grade: S.grade, detail: S.detail };
  applySnap(libTab === 'saved' ? pickd : { ...pickd, ...keep, name: pickd.name || S.name }); // a ready design keeps the size already chosen
  commit();
  if (phone) openLib(false);
  toast(`Loaded ${S.name}`);
});
function flyTo(x1, y1, w1, h1, done) {
  const sr = stage.getBoundingClientRect(), mr = modelWrap.getBoundingClientRect();
  const h0 = mr.height * 0.86, w0 = h0 * 0.8, x0 = mr.left - sr.left + (mr.width - w0) / 2, y0 = mr.top - sr.top;
  const fl = document.createElement('div');
  fl.className = 'flyer';
  fl.style.cssText = `left:${x0}px;top:${y0}px;width:${w0}px;height:${h0}px;background-image:url("${shoot()}")`;
  stage.appendChild(fl);
  void fl.offsetWidth;
  requestAnimationFrame(() => { Object.assign(fl.style, { left: x1 + 'px', top: y1 + 'px', width: w1 + 'px', height: h1 + 'px' }); });
  setTimeout(() => { fl.remove(); done(); }, 860);
}
function saveToLib(msg = 'Design saved') {
  const snap = clone(S), r = bagBtn.getBoundingClientRect(), sr = stage.getBoundingClientRect();
  LIB.push(snap);
  persist();
  flyTo(r.left - sr.left, r.top - sr.top, r.width, r.height, () => { libTab = 'saved'; renderLib(); setBadge('bag', LIB.length); toast(msg); });
}
saveBtn.onclick = () => saveToLib();

/* ---------- cart ---------- */
const cartP = $('#cartP');
function renderCart() {
  const tot = CART.reduce((a, i) => a + i.price, 0);
  $('#cartList').innerHTML = CART.length ? CART.map((it, i) => `<div class="ci"><span class="th2" style="${it.img ? `background-image:url('${it.img}')` : picCSS(it.s)}"></span><div class="tx">${esc(it.s.name)} · <b>${money(it.price)}</b><small>${esc(it.s.body)} · ${it.s.size === 'Custom' ? 'custom fit' : 'size ' + esc(it.s.size)}</small></div><button class="x" data-ci="${i}" aria-label="Remove">×</button></div>`).join('') : '<div class="lempty" style="padding:8px 0 4px">Your cart is empty. Pick a size in the Size tab, then add your jacket.</div>';
  $('#cartTot').textContent = money(tot);
  $('#cartNote').textContent = `${CART.length} jacket${CART.length === 1 ? '' : 's'}`;
  $('#checkout').disabled = !CART.length;
  $('#checkout').style.opacity = CART.length ? 1 : 0.4;
  setBadge('cart', CART.length, false);
}
$('#b-cart').onclick = (e) => { e.stopPropagation(); renderCart(); fillPics(); cartP.classList.toggle('open'); $('#more').classList.remove('open'); };
$('#cartList').addEventListener('click', (e) => { const b = e.target.closest('[data-ci]'); if (!b) return; CART.splice(+b.dataset.ci, 1); renderCart(); persist(); toast('Removed from cart'); });
$('#checkout').onclick = () => { cartP.classList.remove('open'); go('order'); };
store.api = {
  photo,
  openCart() {
    root.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setTimeout(() => { renderCart(); cartP.classList.add('open'); }); // after this click's own outside-click handler
  },
  removeDesigns(items) { CART = CART.filter((it) => !items.includes(it)); renderCart(); persist(); },
};
function addToCart() {
  const img = shoot(), it = { s: { ...clone(S), name: freeName(S.name, CART.map((o) => o.s.name)) }, price: price().total, ...(isPic(img) && { img }) };
  const cart = $('#b-cart'), sr = stage.getBoundingClientRect(), r = cart.getBoundingClientRect();
  flyTo(r.left - sr.left, r.top - sr.top, r.width, r.height, () => {
    CART.push(it);
    setBadge('cart', CART.length);
    persist();
    toast(`${it.s.name} added to cart · ${money(it.price)}`);
  });
}

/* ---------- more menu: share, export, duplicate ---------- */
$('#b-more').onclick = (e) => { e.stopPropagation(); $('#more').classList.toggle('open'); cartP.classList.remove('open'); };
async function share() {
  const lite = clone(S);
  let dropped = false;
  for (const k in lite.d) {
    const pl = lite.d[k];
    if (pl.upload.img) dropped = true;
    if (!active(pl) || pl.mode === 'upload') { delete lite.d[k]; continue; }
    for (const m of ['name', 'letters', 'symbol', 'upload']) if (m !== pl.mode) delete pl[m];
  }
  const url = location.origin + location.pathname + '#d=' + btoa(unescape(encodeURIComponent(JSON.stringify(lite))));
  history.replaceState(null, '', url);
  try { await navigator.clipboard.writeText(url); toast(dropped ? 'Link copied — uploaded images stay on this device' : 'Share link copied'); }
  catch (e) { toast('Link is in the address bar — copy it from there'); }
}
async function fontCSS(fams) {
  if (!fams.length) return '';
  try {
    const css = await (await fetch('https://fonts.googleapis.com/css2?' + fams.map((f) => 'family=' + f.replace(/ /g, '+')).join('&') + '&display=block')).text();
    const blocks = css.split('/*').filter((b) => b.startsWith(' latin */')).map((b) => b.slice(b.indexOf('@font-face')));
    const out = await Promise.all(blocks.map(async (b) => {
      const m = b.match(/url\((https:[^)]+)\)/);
      if (!m) return '';
      const blob = await (await fetch(m[1])).blob();
      const data = await new Promise((r) => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(blob); });
      return b.replace(m[1], data);
    }));
    return out.join('\n');
  } catch (e) { return ''; }
}
async function exportPNG() {
  if (!in3D() && !flat()) { toast('The 3D jacket is still loading. Try again in a moment.'); return; }
  toast('Preparing your image…', 4000);
  if (in3D()) { savePicture(bridge.viewer.snapshot(1200, 1500), camView); return; }
  const v = camView === 'inside' ? 'inside' : camView;
  const used = new Set(['Graduate']);
  for (const k in PLACES) { const pl = S.d[k]; if (!active(pl)) continue; if (pl.mode === 'name') used.add(FONT[pl.name.font].g); if (pl.mode === 'letters') used.add(FONT[pl.letters.font].g); }
  const css = await fontCSS([...used].filter(Boolean));
  let svg = jacketSVG(S, v, VB, ` width="1200" height="1500" style="--tex:${S.detail / 100}"`);
  if (css) svg = svg.replace(/(<svg[^>]*>)/, `$1<style>${css}</style>`);
  savePicture(svgURL(svg), v);
}
function savePicture(src, v) {
  const img = new Image();
  img.onload = () => {
    const cv = document.createElement('canvas');
    cv.width = 1200;
    cv.height = 1500;
    const g = cv.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 0, 1500);
    gr.addColorStop(0, '#eceef0');
    gr.addColorStop(1, '#cfd2d4');
    g.fillStyle = gr;
    g.fillRect(0, 0, 1200, 1500);
    g.drawImage(img, 0, 0, 1200, 1500);
    g.fillStyle = 'rgba(20,20,24,.55)';
    g.font = '600 28px Figtree, Arial, sans-serif';
    g.fillText(`${S.name} · ${money(price().total)} · Seam & Crest`, 48, 1460);
    cv.toBlob((b) => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(b);
      a.download = (S.name || 'varsity-jacket').replace(/[^\w-]+/g, '-').toLowerCase() + '-' + v + '.png';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      toast('Image downloaded');
    }, 'image/png');
  };
  img.onerror = () => toast('Export failed — try again');
  img.src = src;
}
$$('#more button').forEach((b) => {
  b.onclick = () => {
    $('#more').classList.remove('open');
    const m = b.dataset.m;
    if (m === 'share') share();
    if (m === 'export') exportPNG();
    if (m === 'rand') randomize();
    if (m === 'dup') saveToLib('Duplicated to library');
    if (m === 'guide') window.open('/size-guide', '_blank');
  };
});
const libGone = (e) => !e.target.isConnected; // the click itself redrew the list it was in
document.addEventListener('click', (e) => {
  if (!$('#more').contains(e.target)) $('#more').classList.remove('open');
  if (!cartP.contains(e.target) && !$('#b-cart').contains(e.target)) cartP.classList.remove('open');
  if (libEl.classList.contains('open') && !libEl.contains(e.target) && !bagBtn.contains(e.target) && !saveBtn.contains(e.target) && !libGone(e) && !$('#more').contains(e.target)) openLib(false);
}, { signal });

/* ---------- randomize ---------- */
function randomize() {
    change((s) => {
      s.body = Math.random() < 0.55 ? 'Melton Wool' : pick(Object.keys(MAT));
      s.sleeves = pick(SLEEVES_FOR(s.body));
      s.sleeveStyle = Math.random() < 0.75 ? 'Set-In' : 'Raglan';
      s.collar = Math.random() < 0.6 ? pick(['Classic Standup Collar', 'Overlap Standup Collar']) : pick(Object.keys(PR.collar));
      s.pockets = pick(Object.keys(PR.pockets));
      s.knit = pick(KNITS);
      s.cuff = Math.random() < 0.8 ? 'Classic Knit Cuff' : 'Pro Cuff';
      s.closure = Math.random() < 0.7 ? 'Button' : 'Zipper';
      s.flap = false;
      s.inserts = Math.random() < 0.75 ? 'None' : pick(['Single', 'Double']);
      s.sleeveStripe = Math.random() < 0.25;
      s.pocketPiping = Math.random() < 0.2;
      s.shoulderPiping = false;
      const [, P] = pick(PRESETS);
      teamColors(s, P);
      s.c.piping = P.knitLines;
      s.split = false;
      s.grade = Math.random() * 4 | 0;
    }, { quiet: true });
    applyGrade();
    toast('Fresh jacket rolled. Undo brings the last one back');
}

/* ---------- keyboard ---------- */
addEventListener('keydown', (e) => {
  const t = e.target;
  if (t.isContentEditable) { if (t === nameEl && e.key === 'Enter') { e.preventDefault(); endEdit(); } return; }
  if (/INPUT|TEXTAREA|SELECT/.test(t.tagName)) return;
  const mod = e.metaKey || e.ctrlKey;
  if (mod && e.key.toLowerCase() === 'z') { e.preventDefault(); if (e.shiftKey) redo(); else undo(); return; }
  if (mod && e.key.toLowerCase() === 'y') { e.preventDefault(); redo(); return; }
  if (e.key === 'ArrowRight') turn(1);
  if (e.key === 'ArrowLeft') turn(-1);
  if (e.key === 'Escape') { cartP.classList.remove('open'); $('#more').classList.remove('open'); openLib(false); }
}, { signal });

/* ---------- init ---------- */
load();
// this jacket's fabrics start loading now, not after three.js and the model have arrived
for (const t of new Set(['rib', SWATCH[S.body], SWATCH[S.sleeves]])) for (const k of ['c', 'n', 'orm']) { const i = new Image(); i.crossOrigin = 'anonymous'; i.src = texturePath(t, k, lowTier()); }
syncCart();
HIST = [clone(S)];
hi = 0;
nameEl.textContent = S.name;
$('#view').innerHTML = I.view + 'Front';
setZoom(false);
showJacket(false);
applyGrade();
applyReal();
updUndo();
renderLib();
setBadge('heart', FAVS.length, false);
setBadge('cart', CART.length, false);
setSide('Collar');
setTab('MATERIALS');
refreshMeta();
updMinis();
/* links from the store's product and category pages preload a build; undo brings the saved design back */
const q = new URLSearchParams(location.search), product = SEED.find((p) => p.slug === q.get('start'));
const wool = ['Melton Wool', 'Cowhide Leather'], full = ['Cowhide Leather', 'Cowhide Leather'];
const build = product
  ? (/^Full/.test(product.leather_label) ? full : ['Melton Wool', { lamb: 'Sheep Leather', pu: 'Faux Leather' }[product.leather] || 'Cowhide Leather'])
  : { 'wool-leather': wool, retro: wool, 'all-leather': full, 'all-wool': ['Melton Wool', 'Melton Wool'] }[q.get('type')];
if (build && !location.hash.startsWith('#d=')) {
  change((s) => {
    [s.body, s.sleeves] = build;
    if (product) s.c.body = s.c.knitBase = nearest(COL[product.color_name], ALL);
  }, { anim: false, quiet: true });
  history.replaceState(null, '', location.pathname); // a reload keeps the customer's edits
}
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => showJacket(false));
return () => { ac.abort(); seen.disconnect(); document.body.classList.remove('in-studio'); clearTimeout(miniT); off3D(); use3D.setState({ job: null }); store.api = null; bridge.designer = null; };
}
