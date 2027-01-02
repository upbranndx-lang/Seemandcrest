// Varsity designer: options, prices, jacket drawing and order spec. No DOM, so /admin can use it too.
// Prices are mirrored in server/src/designer-price.js (npm run check in server/ compares them).
/* ---------- catalogue: options, rules and prices mirror clothoo.com/design-your-own/varsity-jackets ---------- */
const CN = {
  '#ffffff': 'White', '#fffed0': 'Cream', '#d1c4a4': 'Beige', '#eaa794': 'Salmon', '#000000': 'Black', '#565656': 'Dark Grey',
  '#99999a': 'Light Grey', '#174633': 'Forest Green', '#44883e': 'Kelly Green', '#a9ab94': 'Grey Green', '#44d62c': 'Fluorescent Green',
  '#4f583d': 'Olive', '#152347': 'Navy Blue', '#1a4096': 'Royal Blue', '#83c2e7': 'Sky Blue', '#005355': 'Teal Blue',
  '#3aa9b2': 'Light Aqua', '#3b275b': 'Dark Purple', '#c1a7e2': 'Lavender', '#dd1d58': 'Hot Pink', '#fed0e4': 'Baby Pink',
  '#601f2a': 'Dark Maroon', '#a01526': 'Light Maroon', '#e00000': 'Red', '#e95926': 'Orange', '#ffb81c': 'Athletic Gold',
  '#b7923e': 'Old Gold', '#eadc32': 'Yellow', '#c5b783': 'Vegas Gold', '#72290f': 'Dark Tan', '#9b7f6f': 'Light Brown',
  '#a0522d': 'Tan', '#a45248': 'Rust Tan', '#81533f': 'Dark Brown', '#9f885e': 'Camel Brown', '#c4c6c6': 'Silver',
};
const ALL = Object.keys(CN);
const HEX = /^#[0-9a-f]{6}$/;
const cname = (h) => CN[h] || `Custom ${String(h).toUpperCase()}`; // colours typed in by the customer have no stock name
const hx = (s) => s.split(' ').map((c) => '#' + c);
const MAT = {
  'Melton Wool': { cat: 'wool', body: 70, sleeve: 50, raglan: 60, fx: 'felt', colors: hx('ffffff fffed0 d1c4a4 000000 565656 99999a 174633 44883e 4f583d 152347 1a4096 83c2e7 005355 3b275b dd1d58 fed0e4 601f2a a01526 e00000 e95926 ffb81c b7923e eadc32 81533f 9f885e') },
  'Cowhide Leather': { cat: 'leather', body: 240, sleeve: 100, raglan: 130, fx: 'grain', colors: hx('ffffff fffed0 d1c4a4 eaa794 000000 565656 99999a 174633 44883e 4f583d 152347 1a4096 83c2e7 005355 3aa9b2 3b275b c1a7e2 dd1d58 fed0e4 601f2a a01526 e00000 e95926 ffb81c b7923e eadc32 c5b783 9b7f6f a0522d 81533f 9f885e') },
  'Sheep Leather': { cat: 'leather', body: 280, sleeve: 240, raglan: 260, fx: 'lamb', colors: hx('ffffff d1c4a4 000000 565656 99999a 174633 4f583d 152347 1a4096 3aa9b2 dd1d58 fed0e4 601f2a e00000 e95926 ffb81c b7923e eadc32 9b7f6f a0522d 81533f') },
  'Faux Leather': { cat: 'leather', body: 180, sleeve: 80, raglan: 100, fx: 'faux', colors: hx('ffffff fffed0 d1c4a4 000000 565656 99999a 174633 44883e 152347 1a4096 83c2e7 dd1d58 fed0e4 601f2a e00000 e95926 ffb81c') },
  'Cotton Fleece': { cat: 'cotton', body: 50, sleeve: 50, raglan: 60, fx: 'fleece', colors: hx('ffffff fffed0 d1c4a4 000000 565656 99999a 174633 44883e 4f583d 152347 1a4096 83c2e7 005355 3aa9b2 3b275b dd1d58 fed0e4 601f2a a01526 e00000 e95926 ffb81c b7923e eadc32 81533f') },
  'Polyester Satin': { cat: 'synthetic', body: 50, sleeve: 50, raglan: 60, fx: 'satin', colors: hx('ffffff fffed0 000000 565656 99999a 174633 44883e a9ab94 44d62c 4f583d 152347 1a4096 83c2e7 005355 3aa9b2 3b275b c1a7e2 dd1d58 fed0e4 601f2a a01526 e00000 e95926 ffb81c b7923e eadc32 9b7f6f a45248 81533f') },
  'Cotton Twill': { cat: 'cotton', body: 50, sleeve: 50, raglan: 60, fx: 'twill', colors: hx('ffffff d1c4a4 000000 565656 99999a 174633 44883e 4f583d 152347 1a4096 83c2e7 005355 3aa9b2 3b275b dd1d58 fed0e4 601f2a a01526 e00000 e95926 ffb81c b7923e eadc32 81533f 9f885e') },
  'Softshell': { cat: 'synthetic', body: 60, sleeve: 60, raglan: 60, fx: 'soft', colors: hx('ffffff 000000 565656 99999a 174633 44883e 4f583d 152347 1a4096 83c2e7 3aa9b2 3b275b dd1d58 fed0e4 601f2a e00000 e95926 ffb81c b7923e eadc32 81533f') },
  'Nylon': { cat: 'synthetic', body: 60, sleeve: 60, raglan: 60, fx: 'nylon', colors: hx('ffffff 000000 99999a 4f583d 152347 1a4096 3aa9b2 601f2a e00000 e95926 ffb81c eadc32 81533f') },
};
const SHORT = { 'Melton Wool': 'Wool', 'Cowhide Leather': 'Cowhide', 'Sheep Leather': 'Sheepskin', 'Faux Leather': 'Faux leather', 'Cotton Fleece': 'Fleece', 'Polyester Satin': 'Satin', 'Cotton Twill': 'Twill', Softshell: 'Softshell', Nylon: 'Nylon' };
const SLEEVES_FOR = (b) => (b === 'Melton Wool' ? ['Melton Wool', 'Faux Leather', 'Cowhide Leather', 'Sheep Leather'] : [b]);
const BASE = 30;
const PR = {
  closure: { Button: 0, Zipper: 20 }, flap: 50,
  collar: { 'Classic Standup Collar': 0, 'Overlap Standup Collar': 0, 'Pro (Shirt) Collar': 40, Hood: 70, 'Zippered Hood': 90, 'Classic Band Collar': 15, 'Band Collar': 40, 'Band Collar with Stripe': 50 },
  cuff: { 'Classic Knit Cuff': 0, 'Pro Cuff': 40 },
  pockets: { 'Slash Pockets': 0, 'Flap Pockets': 20, 'Snap Pockets': 20, 'Straight Pockets': 20, 'Welt Pockets': 20, 'Zipper Pockets': 20 },
  lining: { Quilted: 0, 'Polyester Satin': 60, Cotton: 0 },
  inserts: { None: 0, Single: 30, Double: 30 },
  sleeveStripe: 60, piping: 40, shoulderPiping: 30, chestPocket: 40, zipout: 0,
};
const KNITS = ['Plain Knit', 'Single Line Knit', 'Single Line with Border Knit', 'Two Lines Knit', 'Two Lines with Border Knit'];
const LINING_COLORS = {
  Quilted: hx('ffffff 000000 1a4096 fed0e4 e00000 e95926 ffb81c eadc32'),
  Cotton: hx('ffffff 000000'),
  'Polyester Satin': hx('ffffff fffed0 000000 565656 99999a 174633 44883e 4f583d 152347 1a4096 83c2e7 005355 3aa9b2 3b275b c1a7e2 dd1d58 fed0e4 601f2a a01526 e00000 e95926 ffb81c b7923e eadc32'),
};
const FONTS = [
  ['Arial', 'Arial, Helvetica, sans-serif', 0.56, ''], ['Ballpark', "'Yellowtail', cursive", 0.48, 'Yellowtail'],
  ['Baseball', "'Kaushan Script', cursive", 0.55, 'Kaushan Script'], ['Courgette', "'Courgette', cursive", 0.55, 'Courgette'],
  ['Graduate', "'Graduate', serif", 0.7, 'Graduate'], ['Merienda One', "'Merienda One', cursive", 0.62, 'Merienda One'],
  ['Satisfy', "'Satisfy', cursive", 0.46, 'Satisfy'], ['Superstar', "'Bungee', sans-serif", 0.74, 'Bungee'],
  ['Metroscript', "'Pacifico', cursive", 0.6, 'Pacifico'], ['Dense', "'Oswald', sans-serif", 0.46, 'Oswald:wght@600'],
  ['Decorative', "'Rye', serif", 0.72, 'Rye'], ['Varsity', "'Alfa Slab One', serif", 0.7, 'Alfa Slab One'],
  ['Lobster Two', "'Lobster Two', cursive", 0.5, 'Lobster Two:wght@700'], ['Pinyon Script', "'Pinyon Script', cursive", 0.5, 'Pinyon Script'],
  ['Times New Roman', "'Times New Roman', Times, serif", 0.52, ''],
];
const FONT = Object.fromEntries(FONTS.map(([n, f, w, g]) => [n, { f, w, g }]));
const SIZES = [
  ['XXS', [18, 24, 16, 6, 23], [46, 61, 41, 15, 58.5], 0], ['XS', [20, 24.5, 17, 6.25, 24], [51, 62, 43, 16, 61], 0],
  ['S', [22, 25, 18, 6.5, 25], [56, 63.5, 46, 16.5, 63.5], 0], ['M', [24, 25.5, 19, 6.75, 26.5], [61, 65, 48, 17, 67], 0],
  ['M/Tall', [24, 27, 19, 6.75, 28], [61, 68.5, 48, 17, 71], 20], ['L', [26, 26, 20, 7, 27.5], [66, 66, 51, 18, 70], 30],
  ['L/Tall', [26, 27.5, 20, 7, 29], [66, 70, 51, 18, 74], 40], ['XL', [28, 26.5, 21, 7.25, 28.5], [71, 67.5, 53, 18.5, 72.5], 50],
  ['XL/Tall', [28, 28, 21, 7.25, 30], [71, 71, 53.5, 18.5, 76], 60], ['2XL', [30, 27, 22, 7.5, 29.5], [76, 68.5, 56, 19, 75], 70],
  ['2XL/Tall', [30, 28.5, 22, 7.5, 31], [76, 72.5, 56, 19, 79], 80], ['3XL', [32, 27.5, 23, 7.75, 30.5], [81.5, 70, 58.5, 19.5, 77.5], 120],
  ['4XL', [34, 28, 24, 8, 31.5], [86.5, 71, 61, 20.5, 80], 140], ['5XL', [36, 28.5, 25, 8.25, 32.5], [91.5, 72.5, 63.5, 21, 82.5], 160],
  ['6XL', [38, 29, 26, 8.5, 33.5], [96.5, 73.5, 66, 21.5, 85], 180],
].map(([n, i, c, p]) => ({ n, in: i, cm: c, p }));
const MEAS = [['chest', 'A · Chest (laid flat)', 16, 46], ['sleeve', 'B · Sleeve length', 20, 36], ['across', 'C · Across shoulder', 14, 32], ['half', 'D · Half shoulder', 5, 10], ['back', 'E · Back length', 20, 40]];
const PLACES = {
  front_center: { n: 'Front Center', p: 90, v: 'front', modes: ['name'], max: 14, g: { x: 250, y: 152, w: 120, h: 28, arc: 1 } },
  left_chest: { n: 'Left Chest', p: 50, v: 'front', modes: ['name', 'letters', 'symbol', 'upload'], max: 3, g: { x: 302, y: 206, w: 80, h: 88 } },
  right_chest: { n: 'Right Chest', p: 50, v: 'front', modes: ['name', 'letters', 'symbol', 'upload'], max: 3, g: { x: 198, y: 206, w: 80, h: 88 } },
  left_pocket: { n: 'Left Pocket', p: 40, v: 'front', modes: ['letters', 'symbol', 'upload'], max: 2, g: { x: 300, y: 424, w: 56, h: 44 } },
  right_pocket: { n: 'Right Pocket', p: 40, v: 'front', modes: ['letters', 'symbol', 'upload'], max: 2, g: { x: 200, y: 424, w: 56, h: 44 } },
  left_sleeve: { n: 'Left Sleeve', p: 40, v: 'front', modes: ['name', 'letters', 'symbol', 'upload'], max: 3, g: { x: 374, y: 238, w: 54, h: 74, rot: -6 } },
  right_sleeve: { n: 'Right Sleeve', p: 40, v: 'front', modes: ['name', 'letters', 'symbol', 'upload'], max: 3, g: { x: 126, y: 238, w: 54, h: 74, rot: 6 } },
  back_top: { n: 'Back Top', p: 50, v: 'back', modes: ['name'], max: 22, g: { x: 250, y: 150, w: 230, h: 40, arc: 1 } },
  back_middle: { n: 'Back Middle', p: 90, v: 'back', modes: ['name', 'letters', 'symbol', 'upload'], max: 10, g: { x: 250, y: 282, w: 170, h: 150 } },
  back_bottom: { n: 'Back Bottom', p: 50, v: 'back', modes: ['name'], max: 22, g: { x: 250, y: 420, w: 200, h: 34, arc: -1 } },
};
// 3D position of each placement: chart, centre and box in metres on the flat panel, and how far its centre may be dragged.
// The limits keep a design inside the area its price is for.
const SPOT = {
  front_center: { on: 'front', x: 0, y: -0.163, w: 0.25, h: 0.05, dx: 0.03, dy: 0.025 },
  left_chest: { on: 'front', x: 0.135, y: -0.21, w: 0.105, h: 0.115, dx: 0.05, dy: 0.09 },
  right_chest: { on: 'front', x: -0.135, y: -0.21, w: 0.105, h: 0.115, dx: 0.05, dy: 0.09 },
  left_pocket: { on: 'front', x: 0.105, y: -0.455, w: 0.07, h: 0.07, dx: 0.05, dy: 0.07 },
  right_pocket: { on: 'front', x: -0.105, y: -0.455, w: 0.07, h: 0.07, dx: 0.05, dy: 0.07 },
  left_sleeve: { on: 'sleeve_L', x: -0.03, y: -0.26, w: 0.095, h: 0.11, dx: 0.05, dy: 0.11 },
  right_sleeve: { on: 'sleeve_R', x: 0.03, y: -0.26, w: 0.095, h: 0.11, dx: 0.05, dy: 0.11 },
  back_top: { on: 'back', x: 0, y: -0.095, w: 0.34, h: 0.055, dx: 0.05, dy: 0.03 },
  back_middle: { on: 'back', x: 0, y: -0.30, w: 0.29, h: 0.25, dx: 0.10, dy: 0.08 },
  back_bottom: { on: 'back', x: 0, y: -0.52, w: 0.34, h: 0.055, dx: 0.08, dy: 0.04 },
};
const MODES = { name: 'Name', letters: 'Letters', symbol: 'Symbol', upload: 'Upload' };
const SYMTYPES = [['badges', 'Badges'], ['editable', 'Editable Badges'], ['flags', 'Flags'], ['mascots', 'Mascots']];
const SYMS = {
  badges: [['shield', 'Shield'], ['circle', 'Circle'], ['star', 'Star'], ['diamond', 'Diamond'], ['chevron', 'Chevron'], ['hex', 'Hexagon']],
  editable: [['crest', 'Crest'], ['banner', 'Banner'], ['shieldtext', 'Team shield'], ['pennant', 'Pennant']],
  flags: [['usa', 'USA'], ['canada', 'Canada'], ['uk', 'UK'], ['pakistan', 'Pakistan'], ['germany', 'Germany'], ['france', 'France'], ['italy', 'Italy'], ['japan', 'Japan']],
  mascots: [['paw', 'Paw'], ['bolt', 'Bolt'], ['crown', 'Crown'], ['wing', 'Wing'], ['flame', 'Flame'], ['anchor', 'Anchor']],
};
const PRESETS = [
  ['Classic Black', { body: '#000000', sleeves: '#ffffff', knitBase: '#000000', knitLines: '#ffffff', knitBorder: '#ffffff', pockets: '#ffffff', buttons: '#ffffff' }],
  ['Navy & Gold', { body: '#152347', sleeves: '#ffb81c', knitBase: '#152347', knitLines: '#ffb81c', knitBorder: '#ffffff', pockets: '#ffb81c', buttons: '#ffb81c' }],
  ['Maroon & Cream', { body: '#601f2a', sleeves: '#fffed0', knitBase: '#601f2a', knitLines: '#fffed0', knitBorder: '#b7923e', pockets: '#fffed0', buttons: '#fffed0' }],
  ['Royal & White', { body: '#1a4096', sleeves: '#ffffff', knitBase: '#1a4096', knitLines: '#ffffff', knitBorder: '#e00000', pockets: '#ffffff', buttons: '#ffffff' }],
  ['Forest & Gold', { body: '#174633', sleeves: '#b7923e', knitBase: '#174633', knitLines: '#b7923e', knitBorder: '#ffffff', pockets: '#b7923e', buttons: '#b7923e' }],
  ['Red & Black', { body: '#e00000', sleeves: '#000000', knitBase: '#000000', knitLines: '#e00000', knitBorder: '#ffffff', pockets: '#000000', buttons: '#000000' }],
  ['Grey & Navy', { body: '#99999a', sleeves: '#152347', knitBase: '#152347', knitLines: '#99999a', knitBorder: '#ffffff', pockets: '#152347', buttons: '#152347' }],
  ['Purple & Gold', { body: '#3b275b', sleeves: '#ffb81c', knitBase: '#3b275b', knitLines: '#ffb81c', knitBorder: '#ffffff', pockets: '#ffb81c', buttons: '#ffb81c' }],
];
const FILTERS = [
  { n: 'Daylight', f: 'none', t: 'transparent' },
  { n: 'Soft Film', f: 'contrast(.92) saturate(.85) brightness(1.06)', t: 'linear-gradient(180deg, rgba(255,226,214,.35), rgba(180,200,220,.35))' },
  { n: 'Cool Studio', f: 'saturate(.9) brightness(1.06) contrast(1.04)', t: 'linear-gradient(180deg, rgba(150,190,255,.55), rgba(200,220,255,.3))' },
  { n: 'Blue Hour', f: 'brightness(.82) contrast(1.1) saturate(1.1)', t: 'linear-gradient(180deg, rgba(70,60,170,.75), rgba(150,90,170,.55))' },
  { n: 'Mono', f: 'grayscale(1) contrast(1.12) brightness(1.03)', t: 'transparent' },
  { n: 'Golden Hour', f: 'saturate(1.1) brightness(1.02)', t: 'linear-gradient(180deg, rgba(255,180,90,.6), rgba(255,140,80,.4))' },
];

/* ---------- helpers ---------- */
// shares strings, so 80 undo steps do not hold 80 copies of an uploaded picture
const clone = (o) => (Array.isArray(o) ? o.map(clone) : o && typeof o === 'object' ? Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined).map(([k, v]) => [k, clone(v)])) : o);
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const R1 = (n) => Math.round(n * 10) / 10;
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const toHex = (a) => '#' + a.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const shade = (h, a) => toHex(rgb(h).map((v) => v + a));
const lum = (h) => { const [r, g, b] = rgb(h); return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255; };
const nearest = (h, list) => {
  if (list.includes(h) || !CN[h]) return h; // a custom colour is dyed to order, so no material's stock list applies
  const a = rgb(h);
  let best = list[0], bd = Infinity;
  for (const c of list) { const b = rgb(c), d = (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2; if (d < bd) { bd = d; best = c; } }
  return best;
};
const pick = (a) => a[Math.random() * a.length | 0];
const money = (n) => '$' + n.toLocaleString('en-US');
const svgURL = (s) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s).replace(/'/g, '%27').replace(/\(/g, '%28').replace(/\)/g, '%29');

/* ---------- state ---------- */
function pd() {
  return {
    mode: '',
    name: { text: '', font: 'Baseball', fill: '#ffffff', stroke: '#000000', appearance: 'Straight', scale: 100, outline: 100 },
    letters: { text: '', font: 'Varsity', treatment: 'Felt Patch', appearance: 'Straight', fill: '#ffffff', border: '#000000', outer: '#ffffff', scale: 100 },
    symbol: { type: 'badges', id: 'shield', c1: '#ffb81c', c2: '#152347', c3: '#ffffff', t1: 'EST', t2: '27', scale: 100 },
    upload: { img: '', raw: '', bg: false, scale: 100 },
    at: { x: 0, y: 0, r: 0 }, // moved from the placement's centre: cm right, cm up, degrees clockwise
    z: 0, // layer: higher lies on top
  };
}
function DEF() {
  const d = {};
  for (const k in PLACES) d[k] = pd();
  d.left_chest.mode = 'letters';
  Object.assign(d.left_chest.letters, { text: 'S', border: '#152347' });
  return {
    name: 'Jacket #1', body: 'Melton Wool', sleeves: 'Cowhide Leather', sleeveStyle: 'Set-In',
    collar: 'Classic Standup Collar', pockets: 'Slash Pockets', knit: 'Two Lines Knit', cuff: 'Classic Knit Cuff',
    closure: 'Button', flap: false, lining: 'Quilted', zipout: false, chestPocket: false, inserts: 'None',
    sleeveStripe: false, pocketPiping: false, shoulderPiping: false,
    split: false, sleeveR: 'Cowhide Leather', // split: the right sleeve has its own material and colour
    trim: { collar: 'knit', cuffs: 'knit', band: 'knit', pockets: 'sleeves' },
    c: {
      body: '#152347', sleeves: '#ffffff', buttons: '#ffffff', zip: '#c4c6c6', pockets: '#ffffff', lining: '#000000',
      knitBase: '#152347', knitLines: '#ffffff', knitBorder: '#ffb81c', collarOut: '#ffffff', collarIn: '#152347',
      hoodOut: '#152347', hoodIn: '#ffffff', bandBase: '#152347', bandStripe: '#ffffff', inserts: '#ffffff', stripe: '#ffffff', piping: '#ffffff', sleeveR: '#ffffff',
    },
    d, size: '', unit: 'in', custom: { chest: 24, sleeve: 25.5, across: 19, half: 6.75, back: 26.5 }, note: '', grade: 0, detail: 80,
  };
}
// share links and orders come from strangers and end up in innerHTML: anything unexpected falls back to the default
function clean(s) {
  const b = DEF(), num = (v, d, lo, hi) => (Number.isFinite(+v) ? Math.min(hi, Math.max(lo, +v)) : d);
  const one = (o, k, list, d) => { if (!list.includes(o[k])) o[k] = d; };
  one(s, 'sleeveStyle', ['Set-In', 'Raglan'], b.sleeveStyle);
  one(s, 'knit', KNITS, b.knit);
  for (const k of ['collar', 'pockets', 'cuff', 'closure', 'lining', 'inserts']) one(s, k, Object.keys(PR[k]), b[k]);
  one(s, 'size', ['Custom', ...SIZES.map((z) => z.n)], '');
  one(s, 'unit', ['in', 'cm'], 'in');
  for (const k in s.c) if (!(k in b.c) && !OWN.includes(k)) delete s.c[k];
  for (const k in b.c) if (!HEX.test(s.c[k])) s.c[k] = b.c[k];
  for (const k of OWN) if (!HEX.test(s.c[k])) delete s.c[k]; // absent: follows the knit base
  for (const k in s.trim) if (!(k in b.trim)) delete s.trim[k];
  for (const k in b.trim) one(s.trim, k, k === 'pockets' ? ['sleeves', 'body'] : ['knit', 'body', 'sleeves'], b.trim[k]);
  s.split = s.split === true;
  for (const [k, , lo, hi] of MEAS) s.custom[k] = num(s.custom[k], b.custom[k], lo, hi);
  s.name = String(s.name);
  s.note = String(s.note);
  s.grade = Math.round(num(s.grade, 0, 0, FILTERS.length - 1));
  s.detail = num(s.detail, 80, 0, 100);
  for (const p in s.d) {
    const pl = s.d[p], z = pd();
    one(pl, 'mode', PLACES[p].modes, '');
    for (const m of ['name', 'letters', 'symbol']) for (const k in z[m]) if (/^#/.test(z[m][k]) && !HEX.test(pl[m][k])) pl[m][k] = z[m][k];
    for (const m of ['name', 'letters']) { pl[m].text = String(pl[m].text); one(pl[m], 'font', Object.keys(FONT), z[m].font); pl[m].scale = num(pl[m].scale, 100, 40, 170); }
    one(pl.symbol, 'type', Object.keys(SYMS), z.symbol.type);
    one(pl.symbol, 'id', SYMS[pl.symbol.type].map((x) => x[0]), SYMS[pl.symbol.type][0][0]);
    pl.symbol.t1 = String(pl.symbol.t1);
    pl.symbol.t2 = String(pl.symbol.t2);
    for (const k of ['img', 'raw']) if (!/^data:image\/png;base64,[\w+/=]+$/.test(pl.upload[k])) pl.upload[k] = '';
    pl.upload.scale = num(pl.upload.scale, 100, 40, 120);
    pl.symbol.scale = num(pl.symbol.scale, 100, 40, 170);
    pl.name.outline = num(pl.name.outline, 100, 0, 200);
    pl.at = { x: num(pl.at.x, 0, -SPOT[p].dx * 100, SPOT[p].dx * 100), y: num(pl.at.y, 0, -SPOT[p].dy * 100, SPOT[p].dy * 100), r: num(pl.at.r, 0, -180, 180) };
    pl.z = Math.round(num(pl.z, 0, 0, 99));
  }
}
const OWN = ['collarKnit', 'cuffs', 'band']; // parts that can leave the shared knit base colour
function merge(src) {
  const s = DEF();
  if (!src || typeof src !== 'object') return s;
  for (const k in s) {
    if (!(k in src)) continue;
    if (k === 'c' || k === 'custom' || k === 'trim') Object.assign(s[k], src[k]);
    else if (k === 'd') for (const p in s.d) { const x = src.d && src.d[p]; if (src.d && !x) s.d[p].mode = ''; if (x) { s.d[p].mode = x.mode || ''; for (const m of ['name', 'letters', 'symbol', 'upload', 'at']) Object.assign(s.d[p][m], x[m] || {}); if ('z' in x) s.d[p].z = x.z; } }
    else s[k] = src[k];
  }
  clean(s);
  if (!MAT[s.body]) s.body = 'Melton Wool';
  if (!MAT[s.sleeves]) s.sleeves = s.body;
  if (!MAT[s.sleeveR]) s.sleeveR = s.sleeves;
  fix(s);
  return s;
}
const active = (pl) => !!pl && (
  pl.mode === 'name' ? !!pl.name.text.trim()
    : pl.mode === 'letters' ? !!pl.letters.text.trim()
      : pl.mode === 'symbol' ? !!pl.symbol.id
        : pl.mode === 'upload' ? !!(pl.upload.img || pl.upload.art) : false);
const pocketColors = (s) => { const a = MAT[s.body].colors, b = MAT[s.sleeves].colors; return ALL.filter((c) => a.includes(c) || b.includes(c)); };
// trim parts: ribbed knit unless the customer picks one of the jacket's own two materials
const KNIT_COLLAR = /Standup|^Classic Band/;
const TRIM_KEY = { collar: 'collarKnit', cuffs: 'cuffs', band: 'band' };
const trimMaterial = (s, part) => (s.trim[part] === 'body' ? s.body : s.trim[part] === 'sleeves' ? s.sleeves : 'Ribbed Knit');
const trimColor = (s, part) => s.c[TRIM_KEY[part]] || s.c.knitBase;
const trimList = (s, part) => (s.trim[part] === 'knit' ? ALL : MAT[trimMaterial(s, part)].colors);
const sleeveOf = (s, side) => (side === 'R' && s.split ? { mat: s.sleeveR, color: s.c.sleeveR } : { mat: s.sleeves, color: s.c.sleeves });
const FIELDS = [
  ['body', 'Body', (s) => MAT[s.body].colors],
  ['sleeves', 'Sleeves', (s) => MAT[s.sleeves].colors],
  ['sleeveR', 'Right Sleeve', (s) => MAT[s.sleeveR].colors, (s) => s.split],
  ['buttons', 'Buttons', () => ALL, (s) => s.closure === 'Button' || s.flap || s.pockets === 'Flap Pockets' || s.pockets === 'Snap Pockets'],
  ['zip', 'Zipper', () => ALL, (s) => s.closure === 'Zipper' || s.flap || s.collar === 'Zippered Hood' || s.pockets === 'Zipper Pockets' || s.zipout],
  ['pockets', 'Pockets', pocketColors],
  ['lining', 'Inside Lining', (s) => LINING_COLORS[s.lining]],
  ['knitBase', 'Knit Base', () => ALL],
  ['collarKnit', 'Collar', (s) => trimList(s, 'collar'), (s) => KNIT_COLLAR.test(s.collar)],
  ['cuffs', 'Cuffs', (s) => trimList(s, 'cuffs')],
  ['band', 'Waistband', (s) => trimList(s, 'band')],
  ['knitLines', 'Knit Lines', () => ALL, (s) => s.knit !== 'Plain Knit'],
  ['knitBorder', 'Knit Border', () => ALL, (s) => /Border/.test(s.knit)],
  ['collarOut', 'Collar Outside', (s) => MAT[s.sleeves].colors, (s) => s.collar === 'Pro (Shirt) Collar'],
  ['collarIn', 'Collar Inside', () => ALL, (s) => s.collar === 'Pro (Shirt) Collar'],
  ['hoodOut', 'Hood Outside', (s) => MAT[s.body].colors, (s) => /Hood/.test(s.collar)],
  ['hoodIn', 'Hood Inside', () => ALL, (s) => /Hood/.test(s.collar)],
  ['bandBase', 'Band Collar Base', (s) => MAT[s.body].colors, (s) => /^Band Collar/.test(s.collar)],
  ['bandStripe', 'Band Collar Stripe', () => ALL, (s) => s.collar === 'Band Collar with Stripe'],
  ['inserts', 'Shoulder Inserts', (s) => MAT[s.sleeves].colors, (s) => s.inserts !== 'None'],
  ['stripe', 'Sleeves Stripe', () => ALL, (s) => s.sleeveStripe],
  ['piping', 'Piping', () => ALL, (s) => s.pocketPiping || s.shoulderPiping],
];
function fix(s) {
  const notes = [];
  const allowed = SLEEVES_FOR(s.body);
  if (!allowed.includes(s.sleeves)) { s.sleeves = allowed[0]; notes.push(`Sleeves set to ${s.sleeves}: only Melton Wool bodies take a different sleeve`); }
  if (!s.split) { s.sleeveR = s.sleeves; s.c.sleeveR = s.c.sleeves; }
  if (!allowed.includes(s.sleeveR)) s.sleeveR = allowed[0];
  if (s.body === 'Polyester Satin' && s.flap) { s.flap = false; notes.push('Flap is not available on Polyester Satin'); }
  for (const [k, label, list, show] of FIELDS) {
    const L = list(s), n = s.c[k] && nearest(s.c[k], L); // no colour: the part follows the knit base
    if (n !== s.c[k]) {
      if (!show || show(s)) notes.push(`${label} colour changed to ${cname(n)}: ${cname(s.c[k])} isn't made in that material`);
      s.c[k] = n;
    }
  }
  return notes;
}
function sizeCost(s) {
  if (!s.size) return 0;
  if (s.size !== 'Custom') return (SIZES.find((z) => z.n === s.size) || { p: 0 }).p;
  const m = s.custom;
  for (const z of SIZES) if (z.in[0] >= m.chest && z.in[4] >= m.back) return z.p;
  const big = SIZES[SIZES.length - 1];
  return big.p + Math.ceil(Math.max(m.chest - big.in[0], m.back - big.in[4]));
}
const pairCost = (mat, style) => (style === 'Raglan' ? MAT[mat].raglan : MAT[mat].sleeve);
const sleeveCost = (s, mat = s.sleeves, style = s.sleeveStyle, right = s.split ? s.sleeveR : mat) => (pairCost(mat, style) + pairCost(right, style)) / 2; // two different sleeves: half of each pair
function price(s) {
  const items = [];
  const add = (g, label, amt) => items.push({ g, label, amt });
  add('mat', 'Varsity base', BASE);
  add('mat', `Body · ${s.body}`, MAT[s.body].body);
  add('mat', `Sleeves · ${s.sleeves}${s.split && s.sleeveR !== s.sleeves ? ' + ' + s.sleeveR : ''} (${s.sleeveStyle})`, sleeveCost(s));
  add('style', `Collar · ${s.collar}`, PR.collar[s.collar]);
  add('style', `Pockets · ${s.pockets}`, PR.pockets[s.pockets]);
  add('style', `Knit · ${s.knit}`, 0);
  add('style', `Cuffs · ${s.cuff}`, PR.cuff[s.cuff]);
  add('style', `Closure · ${s.closure}`, PR.closure[s.closure]);
  if (s.flap) add('style', 'Flap (zip + buttons)', PR.flap);
  add('style', `Lining · ${s.lining}`, PR.lining[s.lining]);
  if (s.zipout) add('style', '½ zip-out lining', PR.zipout);
  if (s.chestPocket) add('style', 'Chest pocket', PR.chestPocket);
  if (s.pocketPiping) add('style', 'Pockets piping', PR.piping);
  if (s.inserts !== 'None') add('style', `Shoulder inserts · ${s.inserts}`, PR.inserts[s.inserts]);
  if (s.shoulderPiping) add('style', 'Shoulder piping', PR.shoulderPiping);
  if (s.sleeveStripe) add('style', 'Sleeves stripe', PR.sleeveStripe);
  for (const k in PLACES) if (active(s.d[k])) add('des', `${PLACES[k].n} · ${MODES[s.d[k].mode]}`, PLACES[k].p);
  if (s.size) add('size', `Size · ${s.size === 'Custom' ? 'Custom measurements' : s.size}`, sizeCost(s));
  const sum = (g) => items.filter((i) => !g || i.g === g).reduce((a, i) => a + i.amt, 0);
  return { items, total: sum(), sum };
}
function describe(pl) {
  if (pl.mode === 'name') return `“${pl.name.text}”`;
  if (pl.mode === 'letters') return `Letters “${pl.letters.text}”`;
  if (pl.mode === 'symbol') { const f = (SYMS[pl.symbol.type] || []).find((x) => x[0] === pl.symbol.id); return f ? f[1] : 'Symbol'; }
  if (pl.mode === 'upload') return 'Your artwork';
  return '';
}

/* ---------- jacket renderer ---------- */
const VB = [40, 0, 420, 525];
const FX = {
  felt: { f: 'felt', op: 0.78 }, grain: { f: 'grain', op: 0.9, sheen: 0.62 }, lamb: { f: 'lamb', op: 0.72, sheen: 0.5 },
  faux: { f: 'lamb', op: 0.42, sheen: 0.72 }, fleece: { f: 'fleece', op: 0.82 }, satin: { sheen: 1, satin: 1 },
  twill: { pat: 'twill', op: 0.9 }, soft: { f: 'fine', op: 0.55, sheen: 0.24 }, nylon: { pat: 'rip', op: 0.7, sheen: 0.58 },
};
const KNIT_BANDS = {
  'Plain Knit': [],
  'Single Line Knit': [[0.42, 0.58, 'l']],
  'Single Line with Border Knit': [[0.33, 0.42, 'b'], [0.42, 0.58, 'l'], [0.58, 0.67, 'b']],
  'Two Lines Knit': [[0.24, 0.38, 'l'], [0.56, 0.7, 'l']],
  'Two Lines with Border Knit': [[0.17, 0.24, 'b'], [0.24, 0.38, 'l'], [0.38, 0.45, 'b'], [0.49, 0.56, 'b'], [0.56, 0.7, 'l'], [0.7, 0.77, 'b']],
};
let uid = 0;
const R3 = (n) => Math.round(n * 1000) / 1000;
const mir = (d) => { let x = true; return d.replace(/[A-Za-z]|-?\d*\.?\d+/g, (t) => { if (/[A-Za-z]/.test(t)) { x = true; return t; } const v = x ? R1(500 - parseFloat(t)) : t; x = !x; return String(v); }); };
const MX = (pts) => pts.map(([x, y]) => [500 - x, y]);
const f2 = (q) => R1(q[0]) + ' ' + R1(q[1]);
const opn = (pts) => 'M' + pts.map(f2).join(' L');
const poly = (pts) => opn(pts) + ' Z';
const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const band = (top, bot, t1 = 0, t2 = 1) => poly([...top.map((q, i) => lerp(q, bot[i], t1)), ...top.map((q, i) => lerp(q, bot[i], t2)).reverse()]);
const line = (d, c, w, extra = '', cap = 'round') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="${cap}"${extra}/>`;
const stitchCol = (c) => (lum(c) > 0.55 ? shade(c, -70) : shade(c, 80));
const stitch = (d, c) => line(d, stitchCol(c), 1.05, ' stroke-dasharray="2.4 2.1" stroke-opacity=".72"');

/* geometry: left half as cubic segments [c1, c2, end] (null controls = straight), mirrored for the right */
const bez = (a, b, c, d, t) => { const u = 1 - t, k = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t]; return [0, 1].map((i) => k[0] * a[i] + k[1] * b[i] + k[2] * c[i] + k[3] * d[i]); };
const arc3 = (a, m, b, n = 12) => { const q = [2 * m[0] - (a[0] + b[0]) / 2, 2 * m[1] - (a[1] + b[1]) / 2]; return Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = 1 - t; return [u * u * a[0] + 2 * u * t * q[0] + t * t * b[0], u * u * a[1] + 2 * u * t * q[1] + t * t * b[1]]; }); };
const segD = (segs) => segs.map(([a, b, q]) => (a ? ` C${f2(a)} ${f2(b)} ${f2(q)}` : ` L${f2(q)}`)).join('');
const flip = (q) => q && [500 - q[0], q[1]];
const revS = (start, segs) => { const pts = [start, ...segs.map((x) => x[2])]; return segs.map((x, i) => [x[1], x[0], pts[i]]).reverse(); };
const symD = (start, segs) => `M${f2(start)}${segD(segs)}${segD(revS(start, segs).map((x) => x.map(flip)))} Z`;
const samp = (start, segs, n = 12) => { const out = [start]; let a = start; for (const [b, c, d] of segs) { for (let i = 1; i <= n; i++) out.push(b ? bez(a, b, c, d, i / n) : lerp(a, d, i / n)); a = d; } return out; };
const xAt = (pts, y) => { for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i]; if (y0 !== y1 && (y - y0) * (y - y1) <= 0) return x0 + (x1 - x0) * (y - y0) / (y1 - y0); } return pts[pts.length - 1][0]; };
const plen = (pts) => pts.reduce((L, q, i) => L + (i ? Math.hypot(q[0] - pts[i - 1][0], q[1] - pts[i - 1][1]) : 0), 0);
const atL = (pts, u) => { const T = plen(pts) * Math.max(0, Math.min(1, u)); let L = 0; for (let i = 1; i < pts.length; i++) { const s = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); if (L + s >= T) return lerp(pts[i - 1], pts[i], s ? (T - L) / s : 0); L += s; } return pts[pts.length - 1]; };
const offs = (pts, o) => pts.map((q, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1; return [q[0] - dy / L * o, q[1] + dx / L * o]; });

const GEO = {
  nF: [[[240, 100], [228, 96], [220, 86]], [[215, 80], [212, 76], [210, 72]]],
  nB: [[[238, 66], [227, 67], [220, 68]], [[215, 69], [212, 69.6], [210, 70]]],
  shF: [[[180, 79], [161, 88], [146, 98]]], shB: [[[180, 77], [161, 87], [146, 98]]],
  arm: [[[150, 130], [158, 178], [168, 206]]],
  rgF: [[[200, 112], [178, 160], [168, 206]]], rgB: [[[198, 98], [178, 158], [168, 206]]],
  side: [[[162, 280], [154, 372], [156, 416]], [[158, 440], [166, 450], [178, 454]], [null, null, [250, 461]]],
  out: [[[124, 101], [106, 126], [102, 174]], [[98, 238], [90, 330], [88, 392]], [[87, 416], [90, 430], [98, 438]]],
  inn: [[[144, 436], [147, 422], [147, 402]], [[148, 346], [152, 292], [157, 262]], [[161, 240], [165, 222], [168, 206]]],
};
const SP = [146, 98], RF = [220, 86], RB = [220, 68];
const ARMD = segD(GEO.out) + ' L136 444' + segD(GEO.inn);
const BODY = {
  f: [symD([250, 100], [...GEO.nF, ...GEO.shF, ...GEO.arm, ...GEO.side]), symD([250, 100], [GEO.nF[0], ...GEO.rgF, ...GEO.side])],
  b: [symD([250, 66], [...GEO.nB, ...GEO.shB, ...GEO.arm, ...GEO.side]), symD([250, 66], [GEO.nB[0], ...GEO.rgB, ...GEO.side])],
};
const SLV = {
  f: [`M146 98${ARMD}${segD(revS(SP, GEO.arm))} Z`, `M220 86${segD([GEO.nF[1], ...GEO.shF])}${ARMD}${segD(revS(RF, GEO.rgF))} Z`],
  b: [`M146 98${ARMD}${segD(revS(SP, GEO.arm))} Z`, `M220 68${segD([GEO.nB[1], ...GEO.shB])}${ARMD}${segD(revS(RB, GEO.rgB))} Z`],
};
const SEAM = { arm: `M146 98${segD(GEO.arm)}`, shF: `M210 72${segD(GEO.shF)}`, shB: `M210 70${segD(GEO.shB)}`, rgF: `M220 86${segD(GEO.rgF)}`, rgB: `M220 68${segD(GEO.rgB)}` };
const OUTP = samp(SP, GEO.out), INNP = samp([136, 444], GEO.inn);
const CUFF = { t: arc3([98, 438], [117, 443.5], [136, 444], 8), b: arc3([100, 487], [117, 492], [134, 490], 8) };
const WAIST = { t: arc3([176, 452], [250, 459], [324, 452], 30), b: arc3([180, 501], [250, 507], [320, 501], 30) };
const FOLD = {
  f: ['M170 214 C182 228 192 240 204 254', 'M167 236 C176 254 184 270 190 292', 'M160 366 C167 388 172 406 176 426', 'M188 451 C189 440 191 428 195 414', 'M208 456 C208 445 209 434 212 422', 'M228 458 C228 449 229 440 231 431'],
  b: ['M172 214 C186 232 196 250 202 272', 'M178 132 C196 152 208 178 212 208', 'M160 366 C167 388 172 406 176 426', 'M186 451 C187 440 189 428 193 414', 'M206 456 C206 445 207 434 210 422', 'M230 458 C230 448 231 438 233 428'],
  s: ['M116 128 C126 134 136 139 146 142', 'M151 282 C142 290 132 295 120 297', 'M151 303 C143 310 134 314 123 316', 'M93 400 C100 405 108 407 117 406', 'M119 413 C128 416 137 414 146 409', 'M92 422 C101 427 110 428 120 426', 'M124 431 C130 433 136 433 142 430', 'M106 214 C102 250 100 280 99 300'],
};
const HL = { b: 'M206 116 C199 220 197 320 199 424', b2: 'M228 128 C226 230 226 330 228 432', s: 'M124 120 C112 200 104 300 101 424', s2: 'M140 170 C136 250 132 330 130 410' };
const AO = {
  arm: 'M168 206 C165 222 161 240 157 262 C152 292 148 346 147 402 C147 422 144 436 136 444',
  f: 'M210 72 C212 76 215 80 220 86 C228 96 240 100 250 100', b: 'M210 70 C220 68 236 66 250 66',
};

function defs(p) {
  const nf = (id, f, o, k, seed) => {
    const ic = R1(0.5 - k * 0.5);
    return `<filter id="${p}-${id}" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="${f}" numOctaves="${o}" seed="${seed}"/><feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncR type="linear" slope="${k}" intercept="${ic}"/><feFuncG type="linear" slope="${k}" intercept="${ic}"/><feFuncB type="linear" slope="${k}" intercept="${ic}"/><feFuncA type="linear" slope="0" intercept="1"/></feComponentTransfer><feComposite in2="SourceAlpha" operator="in"/></filter>`;
  };
  const lf = (id, f, ss) => `<filter id="${p}-${id}" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="${f}" numOctaves="3" seed="4"/><feDiffuseLighting surfaceScale="${ss}" lighting-color="#fff" diffuseConstant="1"><feDistantLight azimuth="225" elevation="50"/></feDiffuseLighting><feComponentTransfer><feFuncR type="linear" slope="1.4" intercept="-.58"/><feFuncG type="linear" slope="1.4" intercept="-.58"/><feFuncB type="linear" slope="1.4" intercept="-.58"/><feFuncA type="linear" slope="0" intercept="1"/></feComponentTransfer><feComposite in2="SourceAlpha" operator="in"/></filter>`;
  const lg = (id, stops, v) => `<linearGradient id="${p}-${id}" x1="0" y1="0" x2="${v ? 0 : 1}" y2="${v ? 1 : 0}">${stops.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</linearGradient>`;
  const rg = (id, cx, cy, r, stops) => `<radialGradient id="${p}-${id}" cx="${cx}" cy="${cy}" r="${r}">${stops.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</radialGradient>`;
  const bl = (id, sd) => `<filter id="${p}-${id}" filterUnits="userSpaceOnUse" x="-40" y="-60" width="580" height="660"><feGaussianBlur stdDeviation="${sd}"/></filter>`;
  const W = '#fff', K = '#000';
  return `<defs>${nf('felt', 0.95, 3, 2.4, 7)}${nf('fleece', 0.42, 2, 1.7, 3)}${nf('fine', 1.8, 1, 1.4, 5)}${lf('grain', 0.6, 2.2)}${lf('lamb', 1.1, 1.2)}
<filter id="${p}-chen" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="1.3" numOctaves="2" seed="9" result="t"/><feDisplacementMap in="SourceGraphic" in2="t" scale="2.2" xChannelSelector="R" yChannelSelector="G"/></filter>
<filter id="${p}-ds" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="1.2" stdDeviation="1.1" flood-color="#000" flood-opacity=".45"/></filter>
${bl('b1', 1)}${bl('b3', 3)}${bl('b6', 6)}${bl('b10', 10)}
<pattern id="${p}-twill" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(-35)"><rect width="5" height="5" fill="#808080"/><rect width="2" height="5" fill="#ababab"/><rect x="2.8" width=".8" height="5" fill="#555"/></pattern>
<pattern id="${p}-rip" width="12" height="12" patternUnits="userSpaceOnUse"><rect width="12" height="12" fill="#808080"/><path d="M0 .5H12M.5 0V12" stroke="#b0b0b0" stroke-width="1"/></pattern>
<pattern id="${p}-quilt" width="22" height="22" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0H22M0 0V22" stroke="rgba(0,0,0,.32)" stroke-width="1.8"/><path d="M1.6 1.6H22M1.6 1.6V22" stroke="rgba(255,255,255,.14)" stroke-width="1"/></pattern>
<pattern id="${p}-emb" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(40)"><rect width="1.4" height="3" fill="rgba(0,0,0,.22)"/></pattern>
${lg('shp', [[0, K, 0.1], [0.4, K, 0.02], [1, K, 0.24]])}${lg('shw', [[0, W, 0.16], [0.45, K, 0.02], [1, K, 0.22]])}
${lg('hl', [[0, W, 0.2], [0.34, W, 0]], 1)}${lg('form', [[0, W, 0.14], [0.42, K, 0], [1, K, 0.22]], 1)}${lg('knitsh', [[0, W, 0.08], [0.18, K, 0], [0.6, K, 0.06], [1, K, 0.34]], 1)}
${lg('vg', [[0, W, 0.1], [0.22, W, 0], [0.7, K, 0], [1, K, 0.18]], 1)}${lg('inner', [[0, K, 0.12], [0.55, K, 0.34], [1, K, 0.6]], 1)}
${lg('sheenb', [[0, W, 0], [0.22, W, 0.5], [0.34, W, 0], [0.62, W, 0], [0.74, W, 0.3], [0.86, W, 0]])}${lg('sheens', [[0, W, 0], [0.3, W, 0.55], [0.46, W, 0]])}
${lg('satinb', [[0, W, 0], [0.14, W, 0.7], [0.24, W, 0], [0.42, W, 0.25], [0.5, W, 0], [0.68, W, 0.55], [0.8, W, 0], [1, W, 0.2]])}${lg('satins', [[0, W, 0], [0.25, W, 0.75], [0.4, W, 0], [0.7, W, 0.35], [0.85, W, 0]])}
${lg('metal', [[0, W, 0.9], [0.45, W, 0.1], [0.55, K, 0.2], [1, W, 0.5]], 1)}
${rg('dome', 0.38, 0.32, 0.75, [[0, W, 0.65], [0.45, W, 0.06], [0.8, K, 0.12], [1, K, 0.42]])}${rg('cav', 0.5, 0.32, 0.72, [[0, K, 0.52], [0.55, K, 0.24], [1, K, 0.04]])}</defs>`;
}
function fab(d, col, mat, p, kind = 'b') {
  const fx = FX[MAT[mat].fx];
  let h = `<path d="${d}" fill="${col}"/>`;
  if (fx.f) h += `<path d="${d}" fill="#000" filter="url(#${p}-${fx.f})" style="mix-blend-mode:overlay;opacity:calc(var(--tex,1)*${fx.op})"/>`;
  if (fx.pat) h += `<path d="${d}" fill="url(#${p}-${fx.pat})" style="mix-blend-mode:overlay;opacity:calc(var(--tex,1)*${fx.op})"/>`;
  if (lum(col) < 0.12 && (fx.f || fx.pat)) h += `<path d="${d}" fill="#000" filter="url(#${p}-${fx.f || 'fine'})" style="mix-blend-mode:screen;opacity:calc(var(--tex,1)*.12)"/>`;
  if (kind === 'p' || kind === 'w') {
    const w = kind === 'w';
    if (fx.sheen) h += `<path d="${d}" fill="url(#${p}-${fx.satin ? (w ? 'satinb' : 'satins') : (w ? 'sheenb' : 'sheens')})" style="opacity:calc(var(--tex,1)*${fx.sheen})"/>`;
    h += `<path d="${d}" fill="url(#${p}-${w ? 'shw' : 'shp'})"/><path d="${d}" fill="url(#${p}-form)"/>`;
    if (w) h += `<path d="${d}" fill="url(#${p}-hl)"/>`;
  }
  return h;
}
/* soft volume: edge falloff, contact shadows, folds and highlights, all clipped to the part */
function vol(d, p, o) {
  const id = `${p}v${++arcN}`, M2 = (list) => (list || []).flatMap((x) => (o.sym ? [x, mir(x)] : [x])), k = o.fo || 1;
  const st = (x, c, w, a, extra = '') => `<path d="${x}" fill="none" stroke="${c}" stroke-width="${w}" stroke-opacity="${R3(a)}" stroke-linecap="round"${extra}/>`;
  const folds = M2(o.folds), g = (f, inner) => (inner ? `<g filter="url(#${p}-${f})">${inner}</g>` : '');
  let h = `<clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})"><path d="${d}" fill="url(#${p}-vg)"/>`;
  h += g('b6', st(d, '#000', o.edge || 20, o.eo ?? 0.36) + M2(o.ao).map((x) => st(x, '#000', o.aw || 14, o.ae ?? 0.38)).join(''));
  h += g('b3', folds.map((x) => st(x, '#000', 9, 0.1 * k) + st(x, '#fff', 4, 0.1 * k, ' transform="translate(2.2 2.4)"')).join(''));
  h += g('b1', folds.map((x) => st(x, '#000', 1.6, 0.2 * k)).join(''));
  h += g('b10', M2(o.hl).map((x) => st(x, '#fff', o.hw || 24, o.ho ?? 0.08)).join(''));
  if (o.so) h += `<g filter="url(#${p}-b3)" style="opacity:calc(var(--tex,1)*${R3(o.so)})">${M2(o.spec).map((x) => st(x, '#fff', o.sw || 5, 1)).join('')}</g>`;
  return h + '</g>';
}
const fxOf = (mat) => FX[MAT[mat].fx];
function bodyVol(s, p, d, back) {
  const fx = fxOf(s.body), sh = fx.sheen || 0;
  return vol(d, p, { sym: 1, edge: 26, eo: 0.4, ao: [AO.arm, AO[back ? 'b' : 'f']], folds: FOLD[back ? 'b' : 'f'], fo: 1 + sh * 0.5, hl: [HL.b], hw: 30, ho: 0.08, spec: fx.satin ? [HL.b, HL.b2] : [HL.b], so: sh * (fx.satin ? 0.6 : 0.4), sw: fx.satin ? 9 : 5 });
}
function sleeveVol(s, p, d, m) {
  const M = (x) => (m ? mir(x) : x), fx = fxOf(s.sleeves), sh = fx.sheen || 0;
  return vol(d, p, { edge: 18, eo: 0.34, folds: FOLD.s.map(M), fo: 1 + sh * 0.5, hl: [M(HL.s)], hw: 14, ho: 0.14, spec: fx.satin ? [M(HL.s), M(HL.s2)] : [M(HL.s)], so: sh * (fx.satin ? 0.7 : 0.5), sw: fx.satin ? 7 : 4 });
}
function knit(top, bot, s, p, dk = 0, o = {}) {
  const c = o.part ? { ...s.c, knitBase: trimColor(s, o.part) } : s.c, d = poly([...top, ...bot.slice().reverse()]);
  if (o.part && trimMaterial(s, o.part) !== 'Ribbed Knit') return fab(d, shade(c.knitBase, dk), trimMaterial(s, o.part), p, 'p') + `<path d="${d}" fill="url(#${p}-${o.sh || 'knitsh'})"/>`;
  let h = `<path d="${d}" fill="${shade(c.knitBase, dk)}"/>`;
  for (const [a, b, t] of KNIT_BANDS[o.plain ? 'Plain Knit' : s.knit]) h += `<path d="${band(top, bot, a, b)}" fill="${shade(t === 'l' ? c.knitLines : c.knitBorder, dk)}"/>`;
  const n = Math.max(6, Math.round(Math.max(plen(top), plen(bot)) / 2.7));
  let a = '', b = '';
  for (let i = 0; i <= n; i++) { const u = i / n, v = (i + 0.45) / n; a += `M${f2(atL(top, u))}L${f2(atL(bot, u))}`; if (i < n) b += `M${f2(atL(top, v))}L${f2(atL(bot, v))}`; }
  h += `<g style="opacity:calc(.35 + var(--tex,1)*.65)"><path d="${a}" stroke="#000" stroke-opacity=".3" stroke-width="1.05" fill="none"/><path d="${b}" stroke="#fff" stroke-opacity=".17" stroke-width=".7" fill="none"/></g>`;
  h += `<path d="${d}" fill="url(#${p}-${o.sh || 'knitsh'})"/>`;
  if (o.top) { const id = `${p}k${++arcN}`; h += `<clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})"><path d="${opn(top)}" fill="none" stroke="#000" stroke-width="7" stroke-opacity=".42" filter="url(#${p}-b3)"/></g>`; }
  return h + `<path d="${d}" fill="none" stroke="#000" stroke-opacity=".2" stroke-width=".8"/>`;
}
const stripeD = (y1, y2, MP) => { const t = (y) => { const a = [xAt(OUTP, y), y], b = [xAt(INNP, y + 5), y + 5]; return arc3(a, [(a[0] + b[0]) / 2, y + 4.6], b, 6); }; return poly(MP([...t(y1), ...t(y2).reverse()])); };
function sleeve(s, p, d, m) {
  const c = s.c, MP = (x) => (m ? MX(x) : x);
  let h = fab(d, c.sleeves, s.sleeves, p, 's');
  if (s.sleeveStripe) h += [[344, 355], [364, 375]].map(([a, b]) => `<path d="${stripeD(a, b, MP)}" fill="${c.stripe}"/>`).join('');
  h += sleeveVol(s, p, d, m);
  const T = MP(CUFF.t), B = MP(CUFF.b);
  if (s.cuff === 'Pro Cuff') {
    const mt = T.map((q, i) => lerp(q, B[i], 0.5));
    h += fab(band(T, mt), c.sleeves, s.sleeves, p, 'p') + stitch(opn(T.map((q, i) => lerp(q, B[i], 0.1))), c.sleeves) + knit(mt, B, s, p, 0, { plain: 1, top: 1, part: 'cuffs' });
  } else h += knit(T, B, s, p, 0, { top: 1, part: 'cuffs' });
  return h;
}
function seams(s, back) {
  const c = s.c, rag = s.sleeveStyle === 'Raglan';
  const seam = rag ? SEAM[back ? 'rgB' : 'rgF'] : SEAM.arm, sh = SEAM[back ? 'shB' : 'shF'], dx = rag ? -2.2 : 2.2;
  const one = (d, m) => line(d, '#000', 1.3, ' stroke-opacity=".32"') + line(d, '#fff', 0.9, ` stroke-opacity=".12" transform="translate(${m ? -1.2 : 1.2} 0)"`) + `<g transform="translate(${m ? -dx : dx} 0)">${stitch(d, rag ? c.sleeves : c.body)}</g>`;
  let h = one(seam, false) + one(mir(seam), true);
  if (!rag) h += line(sh, '#000', 1, ' stroke-opacity=".16"') + line(mir(sh), '#000', 1, ' stroke-opacity=".16"');
  h += stitch(opn(WAIST.t.map(([x, y]) => [x, y - 3.5])), c.body);
  if (s.shoulderPiping) { const d = rag ? seam : sh; h += line(d, c.piping, 2.6) + line(mir(d), c.piping, 2.6); }
  return h;
}
function inserts(s, p, back) {
  if (s.inserts === 'None') return '';
  const rag = s.sleeveStyle === 'Raglan', sg = rag ? 1 : -1;
  const base = rag ? samp(back ? RB : RF, GEO[back ? 'rgB' : 'rgF'], 16) : samp(back ? [210, 70] : [210, 72], GEO[back ? 'shB' : 'shF'], 16);
  const bands = s.inserts === 'Single' ? [[2, 12]] : [[1.5, 6], [9.5, 14]];
  return bands.map(([a, b]) => { const q = [...offs(base, a * sg), ...offs(base, b * sg).reverse()]; return [q, MX(q)].map((x) => fab(poly(x), s.c.inserts, s.sleeves, p, 'p') + line(poly(x), '#000', 0.8, ' stroke-opacity=".22"')).join(''); }).join('');
}
function snap(x, y, col, p, r = 6) {
  const hx = R1(x - r * 0.32), hy = R1(y - r * 0.36);
  return `<circle cx="${R1(x + 0.6)}" cy="${R1(y + 1.8)}" r="${R1(r + 0.6)}" fill="#000" opacity=".38" filter="url(#${p}-b1)"/><circle cx="${x}" cy="${y}" r="${r}" fill="${col}"/><circle cx="${x}" cy="${y}" r="${r}" fill="url(#${p}-dome)"/><circle cx="${x}" cy="${y}" r="${R1(r - 0.7)}" fill="none" stroke="${shade(col, -60)}" stroke-opacity=".5" stroke-width=".9"/><circle cx="${x}" cy="${y}" r="${R1(r * 0.42)}" fill="none" stroke="${shade(col, -50)}" stroke-opacity=".32" stroke-width=".8"/><ellipse cx="${hx}" cy="${hy}" rx="${R1(r * 0.3)}" ry="${R1(r * 0.2)}" fill="#fff" opacity=".75" transform="rotate(-30 ${hx} ${hy})"/>`;
}
const SNAPS = [130, 186, 242, 298, 354, 410];
function zipper(d, s, p, w = 7) { return line(d, '#000', w + 2, ` stroke-opacity=".22" filter="url(#${p}-b1)"`) + line(d, shade(s.c.body, -38), w) + line(d, s.c.zip, w * 0.56, ' stroke-dasharray="1.5 1.3"', 'butt') + line(d, '#fff', w * 0.18, ' stroke-opacity=".35" stroke-dasharray="1.5 1.3"', 'butt'); }
function pull(x, y, rot, s, p) { return `<g transform="translate(${x} ${y}) rotate(${rot})"><rect x="-3" y="1.5" width="6.4" height="15" rx="2.4" fill="#000" opacity=".3" filter="url(#${p}-b1)"/><rect x="-3.2" y="0" width="6.4" height="15" rx="2.4" fill="${s.c.zip}"/><rect x="-3.2" y="0" width="6.4" height="15" rx="2.4" fill="url(#${p}-metal)" opacity=".55"/><rect x="-1.2" y="9" width="2.4" height="4" rx="1" fill="rgba(0,0,0,.35)"/></g>`; }
function closure(s, p) {
  const c = s.c;
  if (s.flap) {
    const f = 'M246 101 L263 103 L263 458 L246 458 Z';
    return zipper('M250 101 L250 505', s, p, 6) + `<path d="${f}" fill="#000" opacity=".4" transform="translate(2.5 0)" filter="url(#${p}-b1)"/>` + fab(f, c.body, s.body, p, 'p') + line('M246 102 L246 458', 'rgba(0,0,0,.35)', 1.3) + stitch('M259 106 L259 454', c.body) + SNAPS.map((y) => snap(254.5, y, c.buttons, p)).join('');
  }
  if (s.closure === 'Zipper') return zipper('M250 101 L250 505', s, p) + pull(250, 103, 0, s, p);
  return line('M251.5 101 L251.5 505', '#000', 4, ` stroke-opacity=".2" filter="url(#${p}-b1)"`) + line('M250 101 L250 505', 'rgba(0,0,0,.38)', 1.2) + stitch('M244 104 L244 454', c.body) + SNAPS.map((y) => snap(250, y, c.buttons, p)).join('') + snap(250, 481, c.buttons, p, 5.4);
}
function pocket(s, p, m) {
  const c = s.c, M = (d) => (m ? mir(d) : d), pc = c.pockets, pip = s.pocketPiping ? c.piping : '';
  const welt = (d) => `<path d="${M(d)}" fill="#000" opacity=".35" transform="translate(${m ? -1.2 : 1.2} 2)" filter="url(#${p}-b1)"/>` + fab(M(d), pc, s.sleeves, p, 'p') + stitch(M(d).replace(' Z', ''), pc);
  const open = (d) => line(M(d), 'rgba(0,0,0,.5)', 1.8) + line(M(d), '#fff', 0.8, ' stroke-opacity=".14" transform="translate(0 1.4)"');
  const pp = (d) => (pip ? line(M(d), pip, 2.6) : '');
  switch (s.pockets) {
    case 'Flap Pockets': return open('M170 330 L218 330') + welt('M168 326 L220 326 L220 350 Q194 360 168 350 Z') + pp('M168 350 Q194 360 220 350') + snap(m ? 306 : 194, 349, c.buttons, p, 4.6);
    case 'Snap Pockets': return open('M170 330 L218 330') + welt('M168 326 L220 326 L216 350 L194 358 L172 350 Z') + pp('M172 350 L194 358 L216 350') + snap(m ? 306 : 194, 350, c.buttons, p, 4.2);
    case 'Straight Pockets': return welt('M186 302 L200 302 L200 394 L186 394 Z') + open('M200 303 L200 393') + pp('M186 302 L186 394') + pp('M200 302 L200 394');
    case 'Welt Pockets': return welt('M166 344 L222 344 L222 356 L166 356 Z') + open('M167 344 L221 344') + pp('M166 344 L222 344') + pp('M166 356 L222 356');
    case 'Zipper Pockets': return zipper(M('M178 302 L202 394'), s, p, 6) + pull(m ? 322 : 178, 302, m ? 14.6 : -14.6, s, p);
    default: return welt('M172 300 L186 296 L210 392 L196 396 Z') + open('M186 297 L210 392') + pp('M172 301 L196 395') + pp('M186 296 L210 391');
  }
}
function chestPocket(s, p) {
  if (!s.chestPocket) return '';
  const d = 'M180 168 L222 162 L223 173 L181 179 Z';
  return `<path d="${d}" fill="#000" opacity=".35" transform="translate(1 2)" filter="url(#${p}-b1)"/>` + fab(d, s.c.pockets, s.sleeves, p, 'p') + line('M181 168 L222 162', 'rgba(0,0,0,.45)', 1.4) + (s.pocketPiping ? line('M180 179 L223 173', s.c.piping, 2.4) : '') + stitch('M180 168 L222 162 L223 173 L181 179', s.c.pockets);
}
/* collars */
const CB = { t: arc3([204, 46], [250, 36], [296, 46], 20), b: arc3([210, 72], [250, 71], [290, 72], 20), bt: arc3([207, 58], [250, 50], [293, 58], 20), pt: arc3([204, 56], [250, 44], [296, 56], 20) };
const CF = {
  t: arc3([204, 47], [228, 66], [247, 79], 12), b: arc3([209, 74], [232, 94], [250, 103], 12), bt: arc3([207, 59], [229, 77], [248, 89], 12),
  ot: arc3([296, 47], [270, 67], [238, 83], 12), ob: arc3([291, 74], [266, 95], [238, 107], 12),
};
const CBV = { t: arc3([204, 46], [250, 38], [296, 46], 20), b: arc3([208, 72], [250, 66], [292, 72], 20), bt: arc3([206, 58], [250, 51], [294, 58], 20) };
const castSh = (T, B, p) => `<path d="${poly([...T, ...B.slice().reverse()])}" fill="#000" opacity=".42" transform="translate(0 3.5)" filter="url(#${p}-b3)"/>`;
const roll = (T) => line(opn(T), '#fff', 1.6, ' stroke-opacity=".24"');
const bandCollar = (t, b, s, p) => { const c = s.c, d = band(t, b); return fab(d, c.bandBase, s.body, p, 'p') + (s.collar === 'Band Collar with Stripe' ? `<path d="${band(t, b, 0.4, 0.6)}" fill="${c.bandStripe}"/>` : '') + stitch(opn(t.map((q, i) => lerp(q, b[i], 0.15))), c.bandBase) + stitch(opn(t.map((q, i) => lerp(q, b[i], 0.86))), c.bandBase) + `<path d="${d}" fill="url(#${p}-knitsh)"/>` + `<path d="${d}" fill="none" stroke="#000" stroke-opacity=".2" stroke-width=".8"/>`; };
function collarBack(s, p) {
  const c = s.c, T = /Band/.test(s.collar) ? CB.bt : s.collar === 'Pro (Shirt) Collar' ? CB.pt : CB.t, hole = `${opn(T)} L290 72 L250 108 L210 72 Z`;
  return `<path d="${hole}" fill="${shade(c.lining, -12)}"/><path d="${hole}" fill="url(#${p}-inner)"/>` + collarInner(s, p);
}
function collarInner(s, p) {
  const c = s.c;
  switch (s.collar) {
    case 'Classic Standup Collar': case 'Overlap Standup Collar': return knit(CB.t, CB.b, s, p, -26, { sh: 'inner', part: 'collar' });
    case 'Classic Band Collar': return knit(CB.bt, CB.b, s, p, -26, { sh: 'inner', part: 'collar' });
    case 'Band Collar': case 'Band Collar with Stripe': { const d = band(CB.bt, CB.b); return fab(d, shade(c.bandBase, -22), s.body, p, 'p') + `<path d="${d}" fill="url(#${p}-inner)"/>`; }
    case 'Pro (Shirt) Collar': { const d = band(CB.pt, CB.b); return `<path d="${d}" fill="${shade(c.collarIn, -12)}"/><path d="${d}" fill="url(#${p}-inner)"/>`; }
    default: return '';
  }
}
function collarFront(s, p) {
  const c = s.c;
  const halves = (T, B, fn) => [false, true].map((m) => { const t = m ? MX(T) : T, b = m ? MX(B) : B; return castSh(t, b, p) + fn(t, b) + roll(t); }).join('');
  switch (s.collar) {
    case 'Classic Standup Collar': return halves(CF.t, CF.b, (t, b) => knit(t, b, s, p, 0, { part: 'collar' }));
    case 'Overlap Standup Collar': return castSh(CF.t, CF.b, p) + knit(CF.t, CF.b, s, p, 0, { part: 'collar' }) + roll(CF.t) + castSh(CF.ot, CF.ob, p) + knit(CF.ot, CF.ob, s, p, 0, { part: 'collar' }) + roll(CF.ot) + snap(245, 94, c.buttons, p, 3.6);
    case 'Classic Band Collar': return halves(CF.bt, CF.b, (t, b) => knit(t, b, s, p, 0, { part: 'collar' }));
    case 'Band Collar': case 'Band Collar with Stripe': return halves(CF.bt, CF.b, (t, b) => bandCollar(t, b, s, p));
    case 'Pro (Shirt) Collar': {
      const fold = 'M212 62 C222 74 236 89 248 102', w = `${fold} L217 142 C206 120 196 98 190 82 C192 72 200 64 212 62 Z`;
      const sd = 'M214 70 C224 82 236 94 242 102 L217 134 C208 116 199 98 195 85', v = 'M212 64 Q250 50 288 64 L252 103 L248 103 Z';
      return `<path d="${v}" fill="${shade(c.collarIn, -6)}"/><path d="${v}" fill="url(#${p}-inner)"/>` + [false, true].map((m) => { const x = m ? mir(w) : w; return `<path d="${x}" fill="#000" opacity=".45" transform="translate(${m ? -2 : 2} 4)" filter="url(#${p}-b3)"/>` + fab(x, c.collarOut, s.sleeves, p, 'p') + stitch(m ? mir(sd) : sd, c.collarOut) + line(m ? mir(fold) : fold, '#fff', 1.4, ' stroke-opacity=".22"'); }).join('');
    }
    default: return '';
  }
}
function collarBackView(s, p) {
  const c = s.c;
  switch (s.collar) {
    case 'Classic Standup Collar': case 'Overlap Standup Collar': return castSh(CBV.t, CBV.b, p) + knit(CBV.t, CBV.b, s, p, 0, { part: 'collar' }) + roll(CBV.t);
    case 'Classic Band Collar': return castSh(CBV.bt, CBV.b, p) + knit(CBV.bt, CBV.b, s, p, 0, { part: 'collar' }) + roll(CBV.bt);
    case 'Band Collar': case 'Band Collar with Stripe': return castSh(CBV.bt, CBV.b, p) + bandCollar(CBV.bt, CBV.b, s, p) + roll(CBV.bt);
    case 'Pro (Shirt) Collar': { const d = 'M198 56 Q250 42 302 56 C306 68 310 80 314 94 Q250 82 186 94 C190 80 194 68 198 56 Z'; return `<path d="${d}" fill="#000" opacity=".45" transform="translate(0 4)" filter="url(#${p}-b3)"/>` + fab(d, c.collarOut, s.sleeves, p, 'p') + stitch('M190 88 Q250 76 310 88', c.collarOut) + line('M198 57 Q250 43 302 57', '#fff', 1.4, ' stroke-opacity=".22"'); }
    default: return '';
  }
}
/* hood */
const HOOD = {
  out: 'M194 98 C176 72 176 36 210 21 C232 12 268 12 290 21 C324 36 324 72 306 98 L292 112 L208 112 Z',
  rim: 'M250 106 C234 98 214 86 209 64 C205 44 224 33 250 33 C276 33 295 44 291 64 C286 86 266 98 250 106',
  back: 'M204 72 C188 98 182 140 192 170 C204 198 230 210 250 211 C270 210 296 198 308 170 C318 140 312 98 296 72 Q250 62 204 72 Z',
};
function hoodBehind(s, p) {
  const c = s.c, inn = HOOD.rim + ' Z';
  let h = fab(HOOD.out, c.hoodOut, s.body, p, 'h') + vol(HOOD.out, p, { edge: 16, eo: 0.45, hl: ['M212 30 C232 22 268 22 288 30'], hw: 10, ho: 0.16, folds: ['M200 62 C203 48 211 37 222 30', 'M300 62 C297 48 289 37 278 30'] });
  h += `<path d="${inn}" fill="${c.hoodIn}"/><path d="${inn}" fill="#000" filter="url(#${p}-fleece)" style="mix-blend-mode:overlay;opacity:calc(var(--tex,1)*.5)"/><path d="${inn}" fill="url(#${p}-cav)"/>`;
  h += line('M250 36 C251 60 251 84 250 104', '#000', 1, ' stroke-opacity=".22"');
  h += line(HOOD.rim, shade(c.hoodOut, -24), 7.4) + line(HOOD.rim, c.hoodOut, 5.4) + line(HOOD.rim, '#fff', 1.2, ' stroke-opacity=".26" transform="translate(0 -1.3)"');
  return h + (s.collar === 'Zippered Hood' ? zipper(HOOD.rim, s, p, 4.6) : stitch(HOOD.rim, c.hoodOut));
}
function hoodCords(s, p) {
  if (s.collar === 'Zippered Hood') return '';
  const c = s.c, cc = shade(c.hoodIn, -8);
  const cord = (d, x, y) => line(d, '#000', 3.6, ` stroke-opacity=".3" transform="translate(1.5 2)" filter="url(#${p}-b1)"`) + line(d, cc, 2.6) + line(d, '#fff', 0.8, ' stroke-opacity=".3"') + `<rect x="${x - 2.2}" y="${y}" width="4.4" height="11" rx="1.6" fill="${c.zip}"/><rect x="${x - 2.2}" y="${y}" width="4.4" height="11" rx="1.6" fill="url(#${p}-metal)" opacity=".6"/>`;
  const eye = (x, y) => `<circle cx="${x}" cy="${y}" r="3.4" fill="${c.zip}"/><circle cx="${x}" cy="${y}" r="3.4" fill="url(#${p}-dome)"/><circle cx="${x}" cy="${y}" r="1.6" fill="#111"/>`;
  return eye(240, 104) + eye(260, 104) + cord('M240 104 C238 128 236 150 237 172', 237, 170) + cord('M260 104 C263 130 264 152 263 176', 263, 174);
}
function hoodBack(s, p) {
  const c = s.c, d = HOOD.back;
  return `<path d="${d}" fill="#000" opacity=".45" transform="translate(0 6)" filter="url(#${p}-b6)"/>` + fab(d, c.hoodOut, s.body, p, 'h') + vol(d, p, { edge: 18, eo: 0.42, hl: ['M232 92 C228 130 232 170 244 200'], hw: 16, ho: 0.12, folds: ['M222 82 C216 110 216 140 226 172', 'M278 82 C284 110 284 140 274 172', 'M206 150 C214 172 228 190 244 200'], fo: 0.9 }) + line('M250 66 C251 120 251 170 250 210', '#000', 1.2, ' stroke-opacity=".3"') + stitch('M246 68 C247 120 247 170 246 208', c.hoodOut) + stitch('M254 68 C255 120 255 170 254 208', c.hoodOut) + line('M204 72 Q250 62 296 72', shade(c.hoodOut, -30), 3) + line('M206 74.5 Q250 64.5 294 74.5', '#fff', 1.2, ' stroke-opacity=".2"');
}
function insideBody(s, p, bodyD) {
  const c = s.c, L = c.lining;
  let h = `<path d="${bodyD}" fill="${L}"/>`;
  if (s.lining === 'Quilted') h += `<path d="${bodyD}" fill="url(#${p}-quilt)"/>`;
  else if (s.lining === 'Polyester Satin') h += `<path d="${bodyD}" fill="url(#${p}-satinb)" style="opacity:calc(var(--tex,1)*.8)"/>`;
  else h += `<path d="${bodyD}" fill="#000" filter="url(#${p}-fine)" style="mix-blend-mode:overlay;opacity:calc(var(--tex,1)*.45)"/>`;
  h += vol(bodyD, p, { sym: 1, edge: 26, eo: 0.4, ao: [AO.arm], folds: FOLD.f.slice(0, 3), fo: 0.8, hl: [HL.b], hw: 30, ho: 0.08 });
  if (s.zipout) { const d = 'M186 130 Q250 120 314 130 L316 300 Q250 308 184 300 Z'; h += line(d, shade(L, -40), 6) + line(d, c.zip, 3, ' stroke-dasharray="1.6 1.4"', 'butt') + pull(314, 132, -8, s, p); }
  h += `<rect x="234" y="106" width="32" height="17" rx="2" fill="#f4efe6"/><text x="250" y="117.6" font-size="6.4" text-anchor="middle" font-family="Syne, Arial, sans-serif" font-weight="800" fill="#1d1b1a">S&amp;C</text>`;
  const panel = 'M210 72 C216 80 220 90 222 102 L216 458 L178 455 C166 450 158 440 156 416 C154 372 162 280 168 206 C158 178 150 130 146 98 C161 88 180 79 210 72 Z', facing = 'M222 102 L216 458 L203 458 L209 100 Z';
  return h + [panel, mir(panel)].map((d, i) => `<path d="${d}" fill="#000" opacity=".4" transform="translate(${i ? -4 : 4} 0)" filter="url(#${p}-b3)"/>` + fab(d, c.body, s.body, p, 'b') + vol(d, p, { edge: 14, eo: 0.35 })).join('') + [facing, mir(facing)].map((d) => `<path d="${d}" fill="${shade(c.body, -14)}"/>` + stitch(d.replace(' Z', ''), c.body)).join('');
}
let arcN = 0;
function nameSVG(p, n, g) {
  const t = n.text.trim();
  if (!t) return '';
  const F = FONT[n.font] || FONT.Baseball, arc = g.arc && n.appearance === 'Arched';
  const k = Math.max(0.4, Math.min(1.7, (n.scale || 100) / 100));
  const fs = R1(Math.min(g.h * (arc ? 1.15 : 1), (arc ? g.w * 1.15 : g.w) / Math.max(1, t.length * F.w)) * k);
  const st = `font-family="${F.f}" font-size="${fs}" fill="${n.fill}" stroke="${n.stroke}" stroke-width="${R1(fs * 0.12 * n.outline / 100)}" stroke-linejoin="round" paint-order="stroke" text-anchor="middle" filter="url(#${p}-ds)"`;
  if (arc) {
    const id = `${p}a${++arcN}`, hw = g.w / 2;
    const d = g.arc > 0 ? `M${g.x - hw} ${R1(g.y + fs * 0.5)} Q${g.x} ${R1(g.y - g.h * 1.1)} ${g.x + hw} ${R1(g.y + fs * 0.5)}` : `M${g.x - hw} ${R1(g.y - fs * 0.3)} Q${g.x} ${R1(g.y + g.h * 1.2)} ${g.x + hw} ${R1(g.y - fs * 0.3)}`;
    return `<defs><path id="${id}" d="${d}"/></defs><text ${st}><textPath href="#${id}" startOffset="50%">${esc(t)}</textPath></text>`;
  }
  return `<text x="${g.x}" y="${R1(g.y + fs * 0.34)}" ${st}>${esc(t)}</text>`;
}
function lettersSVG(p, L, g) {
  const t = L.text.trim();
  if (!t) return '';
  const F = FONT[L.font] || FONT.Varsity, ch = [...t], stag = L.appearance === 'Staggered' && ch.length > 1;
  const k = Math.max(0.4, Math.min(1.7, (L.scale || 100) / 100));
  const fs = R1(Math.min(g.h * (stag ? 0.8 : 0.98), g.w / Math.max(1, ch.length * F.w * 1.1)) * k);
  const a = stag ? fs * 0.12 : 0;
  let prev = 0;
  const spans = ch.map((c, i) => { const o = stag ? (i % 2 ? a : -a) : 0, dy = R1(o - prev); prev = o; return `<tspan dy="${dy}">${esc(c)}</tspan>`; }).join('');
  const base = `x="${g.x}" y="${R1(g.y + fs * 0.36)}" font-family="${F.f}" font-size="${fs}" text-anchor="middle" stroke-linejoin="round"`;
  const felt = L.treatment === 'Felt Patch';
  let h = `<g filter="url(#${p}-ds)"><text ${base} fill="${L.outer}" stroke="${L.outer}" stroke-width="${R1(fs * 0.4)}">${spans}</text><text ${base} fill="${L.border}" stroke="${L.border}" stroke-width="${R1(fs * 0.2)}">${spans}</text></g>`;
  h += `<text ${base} fill="${L.fill}"${felt ? ` filter="url(#${p}-chen)"` : ''}>${spans}</text>`;
  h += felt ? `<text ${base} fill="#000" filter="url(#${p}-felt)" style="mix-blend-mode:overlay;opacity:.7">${spans}</text>` : `<text ${base} fill="url(#${p}-emb)">${spans}</text><text ${base} fill="none" stroke="${stitchCol(L.fill)}" stroke-opacity=".5" stroke-width=".7" stroke-dasharray="1.6 1.2">${spans}</text>`;
  return h;
}
const starD = (cx, cy, R, r, n = 5) => 'M' + Array.from({ length: n * 2 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / n, q = i % 2 ? r : R; return R1(cx + Math.cos(a) * q) + ' ' + R1(cy + Math.sin(a) * q); }).join(' L') + ' Z';
const SHIELD = 'M50 4 L90 16 L90 46 C90 72 72 88 50 96 C28 88 10 72 10 46 L10 16 Z';
function symSVG(y, p) {
  const { c1, c2, c3 } = y;
  const sh = (d) => `<path d="${d}" fill="${c1}" stroke="${c3}" stroke-width="9" stroke-linejoin="round" paint-order="stroke"/><path d="${d}" fill="none" stroke="${c2}" stroke-width="3.6" stroke-linejoin="round"/>`;
  const tf = (t, w, max) => R1(Math.min(max, w / Math.max(1, [...t].length * 0.68)));
  const txt = (t, x, yy, fs, col) => (t ? `<text x="${x}" y="${R1(yy + fs * 0.36)}" font-family="'Graduate', serif" font-size="${fs}" text-anchor="middle" fill="${col}">${esc(t)}</text>` : '');
  const t1 = y.t1 || '', t2 = y.t2 || '';
  const clip = (inner) => { const id = `${p}f${++arcN}`; return `<clipPath id="${id}"><rect x="4" y="20" width="92" height="60" rx="3"/></clipPath><rect x="2" y="18" width="96" height="64" rx="5" fill="#fff"/><g clip-path="url(#${id})">${inner}</g><rect x="4" y="20" width="92" height="60" rx="3" fill="none" stroke="rgba(0,0,0,.18)"/>`; };
  switch (y.id) {
    case 'shield': return sh(SHIELD) + `<path d="M28 40 L50 56 L72 40" fill="none" stroke="${c2}" stroke-width="6" stroke-linejoin="round"/>`;
    case 'circle': return `<circle cx="50" cy="50" r="46" fill="${c3}"/><circle cx="50" cy="50" r="40" fill="${c2}"/><circle cx="50" cy="50" r="32" fill="${c1}"/><path d="${starD(50, 50, 18, 7.5)}" fill="${c2}"/>`;
    case 'star': return sh(starD(50, 53, 47, 20));
    case 'diamond': return sh('M50 4 L94 50 L50 96 L6 50 Z') + `<path d="M50 24 L74 50 L50 76 L26 50 Z" fill="none" stroke="${c2}" stroke-width="3"/>`;
    case 'chevron': return [0, 1, 2].map((i) => sh(`M10 ${18 + i * 24} L50 ${42 + i * 24} L90 ${18 + i * 24} L90 ${32 + i * 24} L50 ${56 + i * 24} L10 ${32 + i * 24} Z`)).join('');
    case 'hex': return sh('M50 4 L90 27 L90 73 L50 96 L10 73 L10 27 Z') + `<path d="${starD(50, 51, 22, 9)}" fill="${c2}"/>`;
    case 'crest': { const id = `${p}c${++arcN}`; return `<defs><path id="${id}" d="M19 52 A31 31 0 0 1 81 52"/></defs><circle cx="50" cy="50" r="47" fill="${c3}"/><circle cx="50" cy="50" r="42" fill="${c2}"/><circle cx="50" cy="50" r="27" fill="${c1}"/><text font-family="'Graduate', serif" font-size="${tf(t1, 64, 10.5)}" fill="${c3}" text-anchor="middle"><textPath href="#${id}" startOffset="50%">${esc(t1)}</textPath></text>${txt(t2, 50, 52, tf(t2, 42, 24), c2)}`; }
    case 'banner': return `<path d="M4 40 L20 36 L20 66 L4 70 L11 55 Z" fill="${shade(c1, -40)}" stroke="${c3}" stroke-width="3"/><path d="M96 40 L80 36 L80 66 L96 70 L89 55 Z" fill="${shade(c1, -40)}" stroke="${c3}" stroke-width="3"/>` + sh('M16 30 Q50 22 84 30 L84 62 Q50 54 16 62 Z') + txt(t1, 50, 44, tf(t1, 60, 16), c3);
    case 'shieldtext': return sh(SHIELD) + txt(t1, 50, 30, tf(t1, 56, 11), c3) + txt(t2, 50, 60, tf(t2, 50, 30), c2);
    case 'pennant': return `<path d="M8 14 L8 92" stroke="${c3}" stroke-width="5" stroke-linecap="round"/>` + sh('M12 22 L94 50 L12 78 Z') + (t1 ? `<text x="42" y="${R1(50 + tf(t1, 52, 15) * 0.36)}" font-family="'Graduate', serif" font-size="${tf(t1, 52, 15)}" text-anchor="middle" fill="${c3}">${esc(t1)}</text>` : '');
    case 'usa': return clip(Array.from({ length: 13 }, (_, i) => `<rect x="0" y="${R1(20 + i * 60 / 13)}" width="100" height="${R1(60 / 13 + 0.2)}" fill="${i % 2 ? '#fff' : '#b22234'}"/>`).join('') + '<rect x="0" y="20" width="44" height="32.3" fill="#3c3b6e"/>' + Array.from({ length: 20 }, (_, i) => `<circle cx="${7 + (i % 5) * 8}" cy="${25 + (i / 5 | 0) * 7}" r="1.4" fill="#fff"/>`).join(''));
    case 'canada': return clip('<rect x="0" y="20" width="100" height="60" fill="#fff"/><rect x="0" y="20" width="25" height="60" fill="#d52b1e"/><rect x="75" y="20" width="25" height="60" fill="#d52b1e"/><path d="M50 30 L54 40 L60 37 L58 48 L66 44 L64 52 L70 54 L60 60 L62 66 L52 64 L52 72 L48 72 L48 64 L38 66 L40 60 L30 54 L36 52 L34 44 L42 48 L40 37 L46 40 Z" fill="#d52b1e"/>');
    case 'uk': return clip('<rect x="0" y="20" width="100" height="60" fill="#012169"/><path d="M0 20 L100 80 M100 20 L0 80" stroke="#fff" stroke-width="12"/><path d="M0 20 L100 80 M100 20 L0 80" stroke="#c8102e" stroke-width="4"/><rect x="42" y="20" width="16" height="60" fill="#fff"/><rect x="0" y="42" width="100" height="16" fill="#fff"/><rect x="45" y="20" width="10" height="60" fill="#c8102e"/><rect x="0" y="45" width="100" height="10" fill="#c8102e"/>');
    case 'pakistan': return clip(`<rect x="0" y="20" width="25" height="60" fill="#fff"/><rect x="25" y="20" width="75" height="60" fill="#01411c"/><circle cx="62" cy="50" r="17" fill="#fff"/><circle cx="67" cy="45.5" r="15" fill="#01411c"/><path d="${starD(72, 42, 6, 2.5)}" fill="#fff" transform="rotate(20 72 42)"/>`);
    case 'germany': return clip('<rect x="0" y="20" width="100" height="20" fill="#000"/><rect x="0" y="40" width="100" height="20" fill="#dd0000"/><rect x="0" y="60" width="100" height="20" fill="#ffce00"/>');
    case 'france': return clip('<rect x="0" y="20" width="34" height="60" fill="#0055a4"/><rect x="33" y="20" width="34" height="60" fill="#fff"/><rect x="66" y="20" width="34" height="60" fill="#ef4135"/>');
    case 'italy': return clip('<rect x="0" y="20" width="34" height="60" fill="#009246"/><rect x="33" y="20" width="34" height="60" fill="#fff"/><rect x="66" y="20" width="34" height="60" fill="#ce2b37"/>');
    case 'japan': return clip('<rect x="0" y="20" width="100" height="60" fill="#fff"/><circle cx="50" cy="50" r="17" fill="#bc002d"/>');
    case 'paw': return sh('M50 52 C66 52 80 66 78 80 C76 92 62 90 50 88 C38 90 24 92 22 80 C20 66 34 52 50 52 Z') + [[22, 42], [39, 24], [61, 24], [78, 42]].map(([x, yy]) => sh(`M${x} ${yy - 12} C${x + 9} ${yy - 12} ${x + 9} ${yy + 12} ${x} ${yy + 12} C${x - 9} ${yy + 12} ${x - 9} ${yy - 12} ${x} ${yy - 12} Z`)).join('');
    case 'bolt': return sh('M58 4 L22 54 L46 54 L38 96 L80 40 L55 40 Z');
    case 'crown': return sh('M10 74 L16 28 L36 50 L50 16 L64 50 L84 28 L90 74 Z') + sh('M12 80 L88 80 L88 92 L12 92 Z') + [[16, 26], [50, 14], [84, 26]].map(([x, yy]) => `<circle cx="${x}" cy="${yy}" r="5" fill="${c2}" stroke="${c3}" stroke-width="2"/>`).join('');
    case 'wing': return sh('M8 72 C30 30 60 16 94 14 C84 24 80 30 70 34 C80 34 86 36 92 38 C80 46 72 48 62 48 C70 50 76 54 82 58 C66 64 54 64 44 62 C36 70 24 74 8 72 Z');
    case 'flame': return sh('M50 96 C26 96 16 78 20 60 C24 44 36 38 34 18 C48 26 58 40 56 54 C62 48 64 40 62 32 C76 44 84 60 80 74 C76 88 66 96 50 96 Z') + `<path d="M50 90 C40 90 36 82 38 74 C40 66 46 64 46 56 C54 62 58 70 56 78 C60 76 62 72 62 68 C68 74 68 90 50 90 Z" fill="${c2}"/>`;
    case 'anchor': return sh('M46 26 L54 26 L54 40 L70 40 L70 48 L54 48 L54 82 C66 80 76 72 80 60 L72 60 L84 46 L94 60 L88 60 C84 78 68 92 50 92 C32 92 16 78 12 60 L6 60 L16 46 L28 60 L20 60 C24 72 34 80 46 82 L46 48 L30 48 L30 40 L46 40 Z') + `<circle cx="50" cy="16" r="9" fill="none" stroke="${c3}" stroke-width="9"/><circle cx="50" cy="16" r="9" fill="none" stroke="${c1}" stroke-width="4"/>`;
    default: return '';
  }
}
function des(p, pl, g) {
  const { x, y, w, h } = g;
  let out = '';
  if (pl.mode === 'name') out = nameSVG(p, pl.name, g);
  else if (pl.mode === 'letters') out = lettersSVG(p, pl.letters, g);
  else if (pl.mode === 'symbol') { const z = Math.min(w, h); out = `<g transform="translate(${R1(x - z / 2)} ${R1(y - z / 2)}) scale(${R1(z) / 100})" filter="url(#${p}-ds)">${symSVG(pl.symbol, p)}</g>`; }
  else if (pl.mode === 'upload' && pl.upload.img) { const k = pl.upload.scale / 100, ww = w * k, hh = h * k; out = `<image href="${pl.upload.img}" x="${R1(x - ww / 2)}" y="${R1(y - hh / 2)}" width="${R1(ww)}" height="${R1(hh)}" preserveAspectRatio="xMidYMid meet" filter="url(#${p}-ds)"/>`; }
  return g.rot && out ? `<g transform="rotate(${g.rot} ${x} ${y})">${out}</g>` : out;
}
function jacket(s, view, p) {
  const c = s.c, rag = s.sleeveStyle === 'Raglan', hood = /Hood/.test(s.collar);
  const back = view === 'back', inside = view === 'inside', k = back ? 'b' : 'f';
  const bodyD = BODY[k][rag ? 1 : 0], slD = SLV[k][rag ? 1 : 0];
  let h = '';
  if (!back) h += hood ? hoodBehind(s, p) : collarBack(s, p);
  h += inside ? insideBody(s, p, bodyD) : fab(bodyD, c.body, s.body, p, 'b') + bodyVol(s, p, bodyD, back);
  const side = (m) => { const z = sleeveOf(s, m); return { ...s, sleeves: z.mat, c: { ...s.c, sleeves: z.color } }; };
  h += sleeve(side(back ? 'L' : 'R'), p, slD, false) + sleeve(side(back ? 'R' : 'L'), p, mir(slD), true);
  if (inside) {
    const T = arc3([176, 452], [197, 456.5], [218, 458], 8), B = arc3([180, 501], [199, 505], [218, 506], 8);
    h += knit(T, B, s, p, 0, { top: 1, part: 'band' }) + knit(MX(T), MX(B), s, p, 0, { top: 1, part: 'band' });
  } else h += knit(WAIST.t, WAIST.b, s, p, 0, { top: 1, part: 'band' }) + inserts(s, p, back) + seams(s, back);
  if (!back && !inside) h += pocket(s, p, false) + pocket(s, p, true) + chestPocket(s, p) + closure(s, p);
  if (back) h += hood ? hoodBack(s, p) : collarBackView(s, p);
  else h += hood ? hoodCords(s, p) : collarFront(s, p);
  if (!inside) for (const k in PLACES) if (PLACES[k].v === view && active(s.d[k])) h += des(p, s.d[k], PLACES[k].g);
  return h;
}
function jacketSVG(s, view = 'front', vb = VB, extra = '') {
  const p = 'j' + (++uid).toString(36);
  const ratio = extra.includes('preserveAspectRatio') ? '' : ' preserveAspectRatio="xMidYMax meet"';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb.join(' ')}"${ratio}${extra}>${defs(p)}${jacket(s, view, p)}</svg>`;
}
function swatchSVG(mat, col) {
  const p = 'w' + (++uid).toString(36), d = 'M0 0 L150 0 L150 112 L0 112 Z';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 150 112" preserveAspectRatio="xMidYMid slice">${defs(p)}${fab(d, col, mat, p, 'w')}<path d="M0 70 Q70 52 150 78" fill="none" stroke="rgba(0,0,0,.2)" stroke-width="7"/><path d="M0 72 Q70 54 150 80" fill="none" stroke="rgba(255,255,255,.08)" stroke-width="3" transform="translate(0 6)"/></svg>`;
}
const symURL = (y) => svgURL(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-6 -6 112 112">${symSVG(y, 's' + (++uid).toString(36))}</svg>`);

function spec(s) {
  const c = s.c, L = [];
  L.push(`${s.name}`);
  L.push(`Body: ${s.body}, ${cname(c.body)} | ${s.split ? 'Left sleeve' : 'Sleeves'}: ${s.sleeves} ${s.sleeveStyle}, ${cname(c.sleeves)}${s.split ? ` | Right sleeve: ${s.sleeveR}, ${cname(c.sleeveR)}` : ''}`);
  L.push(`Collar: ${s.collar} | Pockets: ${s.pockets} (${cname(c.pockets)})${s.chestPocket ? ' + chest pocket' : ''}${s.pocketPiping ? ' + piping' : ''}`);
  L.push(`Knit: ${s.knit} (base ${cname(c.knitBase)}${s.knit !== 'Plain Knit' ? ', lines ' + cname(c.knitLines) : ''}${/Border/.test(s.knit) ? ', border ' + cname(c.knitBorder) : ''}) | Cuffs: ${s.cuff}`);
  L.push(`Closure: ${s.closure}${s.flap ? ' + flap' : ''} (${s.closure === 'Zipper' && !s.flap ? 'zip ' + cname(c.zip) : 'buttons ' + cname(c.buttons)}) | Lining: ${s.lining}, ${cname(c.lining)}${s.zipout ? ' + 1/2 zip-out' : ''}`);
  const ex = [];
  for (const [k, n] of [['collar', 'collar'], ['cuffs', 'cuffs'], ['band', 'waistband']]) if ((k !== 'collar' || KNIT_COLLAR.test(s.collar)) && (s.trim[k] !== 'knit' || c[TRIM_KEY[k]])) ex.push(`${n} in ${trimMaterial(s, k)}, ${cname(trimColor(s, k))}`);
  if (s.trim.pockets === 'body') ex.push(`pockets in ${s.body}`);
  if (s.inserts !== 'None') ex.push(`${s.inserts} shoulder inserts (${cname(c.inserts)})`);
  if (s.shoulderPiping) ex.push('shoulder piping');
  if (s.sleeveStripe) ex.push(`sleeve stripes (${cname(c.stripe)})`);
  if (s.pocketPiping || s.shoulderPiping) ex.push(`piping ${cname(c.piping)}`);
  if (/Hood/.test(s.collar)) ex.push(`hood ${cname(c.hoodOut)} / inside ${cname(c.hoodIn)}`);
  if (s.collar === 'Pro (Shirt) Collar') ex.push(`collar ${cname(c.collarOut)} / inside ${cname(c.collarIn)}`);
  if (/^Band Collar/.test(s.collar)) ex.push(`band ${cname(c.bandBase)}${s.collar === 'Band Collar with Stripe' ? ' / stripe ' + cname(c.bandStripe) : ''}`);
  if (ex.length) L.push('Extras: ' + ex.join(', '));
  for (const k in PLACES) {
    const pl = s.d[k];
    if (!active(pl)) continue;
    let d = '';
    if (pl.mode === 'name') d = `Name "${pl.name.text}" (${pl.name.font}, ${cname(pl.name.fill)} / ${cname(pl.name.stroke)} stroke${PLACES[k].g.arc ? ', ' + pl.name.appearance : ''})`;
    if (pl.mode === 'letters') d = `Letters "${pl.letters.text}" (${pl.letters.font}, ${pl.letters.treatment}, ${pl.letters.appearance}, ${cname(pl.letters.fill)} / ${cname(pl.letters.border)} / ${cname(pl.letters.outer)})`;
    if (pl.mode === 'symbol') d = `Symbol ${describe(pl)}${pl.symbol.type === 'editable' ? ` "${[pl.symbol.t1, pl.symbol.t2].filter(Boolean).join(' / ')}"` : ''}${pl.symbol.type !== 'flags' ? ` (${cname(pl.symbol.c1)}, ${cname(pl.symbol.c2)}, ${cname(pl.symbol.c3)})` : ''}`;
    if (pl.mode === 'upload') d = 'Uploaded artwork (customer sends the file separately)';
    const { x, y, r } = pl.at, by = [x && `${R1(Math.abs(x))} cm ${x > 0 ? 'right' : 'left'}`, y && `${R1(Math.abs(y))} cm ${y > 0 ? 'up' : 'down'}`, r && `turned ${Math.round(r)}°`].filter(Boolean).join(', ');
    const size = pl[pl.mode].scale;
    L.push(`${PLACES[k].n}: ${d}${size && size !== 100 ? `, size ${Math.round(size)}%` : ''}${pl.mode === 'name' && pl.name.outline !== 100 ? `, outline ${Math.round(pl.name.outline)}%` : ''}${by ? `, moved ${by}` : ''}${pl.z ? `, layer ${pl.z}` : ''}`);
  }
  L.push(s.size === 'Custom' ? `Size: custom, ${MEAS.map(([k, l]) => `${l.split(' · ')[1].toLowerCase()} ${s.custom[k]} in`).join(', ')}` : `Size: ${s.size}`);
  if (s.note.trim()) L.push(`Notes: ${s.note.trim()}`);
  return L.join('\n');
}

// The customer's choices as labels on the jacket's picture. x, y: percent of the picture Jacket3D's picture() takes.
// `flip`: the part is on both sides, so its label may go to the emptier one.
function callouts(s) {
  const c = s.c, front = [], back = [], lay = (x, y, t, v, flip = false) => front.push({ x, y, t, v, flip });
  const two = (m, hex) => `${m}, ${cname(hex)}`, L = sleeveOf(s, 'L'), R = sleeveOf(s, 'R'), zip = s.closure === 'Zipper' && !s.flap;
  const knit = [s.knit, cname(c.knitBase), s.knit !== 'Plain Knit' && cname(c.knitLines), /Border/.test(s.knit) && cname(c.knitBorder)].filter(Boolean).join(', ');
  const rib = (part) => (trimMaterial(s, part) === 'Ribbed Knit' ? (c[TRIM_KEY[part]] ? two('Ribbed knit', trimColor(s, part)) : knit) : two(trimMaterial(s, part), trimColor(s, part)));
  const style = s.sleeveStyle === 'Raglan' ? ', raglan' : '';
  for (const k in PLACES) {
    const pl = s.d[k];
    if (!active(pl)) continue;
    const m = pl[pl.mode], [x, y] = SHOWN[k], on = PLACES[k].v === 'back' ? back : front;
    const v = [describe(pl), pl.mode === 'letters' && m.treatment, m.font && FONT[m.font] ? m.font + ' font' : '', pl.mode === 'name' && cname(m.fill), pl.mode === 'letters' && cname(m.fill)].filter(Boolean).join(', ');
    on.push({ x: x + pl.at.x * 1.1, y: y - pl.at.y * 1.2, t: PLACES[k].n, v, flip: false });
  }
  if (s.split) { lay(87.1, 53, 'Left sleeve material', two(L.mat, L.color) + style); lay(12.9, 53, 'Right sleeve material', two(R.mat, R.color) + style); }
  else lay(87.1, 53, 'Sleeves', two(L.mat, L.color) + style, true);
  if (s.chestPocket) lay(35.8, 36.5, 'Chest pocket', cname(c.pockets));
  lay(39.1, 50, 'Body', two(s.body, c.body), true);
  lay(42.3, 15.9, 'Collar', /Hood/.test(s.collar) ? `${s.collar}, ${cname(c.hoodOut)}, ${cname(c.hoodIn)} inside` : s.collar === 'Pro (Shirt) Collar' ? `Shirt collar, ${cname(c.collarOut)}, ${cname(c.collarIn)} inside`
    : /^Band Collar/.test(s.collar) ? `${s.collar}, ${cname(c.bandBase)}${/Stripe/.test(s.collar) ? ' and ' + cname(c.bandStripe) : ''}` : `${s.collar}, ${rib('collar')}`, true);
  lay(50, 18.5, 'Lining', two(s.lining, c.lining) + (s.zipout ? ', half zip-out' : ''), true);
  if (s.inserts !== 'None' || s.shoulderPiping) lay(68.6, 15.9, 'Shoulders', [s.inserts !== 'None' && `${s.inserts} inserts, ${cname(c.inserts)}`, s.shoulderPiping && `piping, ${cname(c.piping)}`].filter(Boolean).join(', '), true);
  lay(50, 55.1, 'Closure', zip ? two('Zipper', c.zip) : two(s.flap ? 'Snap buttons under a flap' : 'Snap buttons', c.buttons), true);
  lay(29.4, 64.5, 'Pockets', two(s.pockets, c.pockets) + (s.trim.pockets === 'body' ? `, in ${s.body}` : '') + (s.pocketPiping ? `, ${cname(c.piping)} piping` : ''), true);
  if (s.sleeveStripe) lay(10.9, 70.7, 'Sleeve stripes', cname(c.stripe), true);
  lay(60.8, 86.1, 'Waistband', rib('band'), true);
  lay(11.1, 90.5, 'Cuffs', (s.cuff === 'Pro Cuff' ? 'Pro cuff, ' : '') + rib('cuffs'), true);
  return { front: balance(front), back: balance(back) };
}
const SHOWN = { front_center: [50, 31.9], left_chest: [64.8, 37.9], right_chest: [35.1, 37.9], left_pocket: [61.5, 67.4], right_pocket: [38.5, 67.4], left_sleeve: [87.6, 44.8], right_sleeve: [12.3, 44.9], back_top: [50, 24.2], back_middle: [50, 49.1], back_bottom: [50, 75.1] };
// gives every label a side and a height (ly) without overlaps; many labels reach above and below the picture (ly under 0 or over 100)
function balance(all) {
  const side = { l: [], r: [] };
  for (const o of [...all.filter((p) => !p.flip && p.x !== 50), ...all.filter((p) => p.flip || p.x === 50)]) {
    const k = !o.flip && o.x !== 50 ? (o.x < 50 ? 'l' : 'r') : side.l.length <= side.r.length ? 'l' : 'r';
    side[k].push({ ...o, side: k, x: o.flip && (o.x < 50) !== (k === 'l') ? 100 - o.x : o.x });
  }
  for (const L of Object.values(side)) {
    L.sort((a, b) => a.y - b.y);
    const gap = 15, end = Math.max(45, (gap * (L.length - 1)) / 2);
    L.forEach((o, i) => { o.ly = Math.max(o.y, 50 - end, i ? L[i - 1].ly + gap : -Infinity); });
    for (let i = L.length - 1, low = 50 + end; i >= 0; i--, low -= gap) L[i].ly = Math.min(L[i].ly, low);
  }
  return [...side.l, ...side.r].sort((a, b) => a.y - b.y);
}

// what an order sends: only the placements in use; `art` marks an uploaded picture, orderBody adds the picture itself
function orderItem(s) {
  const { grade, detail, d, ...o } = clone(s);
  o.d = {};
  for (const k in d) if (active(d[k])) { const m = d[k].mode; o.d[k] = { mode: m, at: d[k].at, z: d[k].z, [m]: m === 'upload' ? { art: true, bg: !!d[k].upload.bg, scale: d[k].upload.scale } : d[k][m] }; }
  return o;
}

function orderBody(list) {
  const artwork = [];
  const designs = list.map((s) => {
    const o = orderItem(s);
    for (const k in o.d) {
      const img = s.d[k].upload.img;
      if (o.d[k].mode !== 'upload' || !img) continue;
      if (!artwork.includes(img)) artwork.push(img);
      o.d[k].upload.file = artwork.indexOf(img);
    }
    return o;
  });
  return { designs, artwork };
}
// an order's design with its pictures put back, for /admin
function withArtwork(item, artwork = []) {
  const o = clone(item);
  for (const k in o.d) if (o.d[k]?.upload) o.d[k].upload.img = artwork[o.d[k].upload.file] || '';
  return merge(o);
}

export { callouts, orderBody, withArtwork, CN, cname, HEX, SPOT, KNIT_BANDS, KNIT_COLLAR, TRIM_KEY, trimMaterial, trimColor, sleeveOf, symSVG, shade, lum, ALL, MAT, SHORT, SLEEVES_FOR, PR, KNITS, FONTS, FONT, SIZES, MEAS, PLACES, MODES, SYMTYPES, SYMS, PRESETS, FILTERS, clone, esc, R1, nearest, pick, money, svgURL, DEF, merge, active, FIELDS, fix, sleeveCost, price, describe, VB, jacketSVG, orderItem, swatchSVG, symURL, spec };
