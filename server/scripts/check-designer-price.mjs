// Fails if the designer's prices in the web app and on the server drift apart.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DesignerItem, designerPrice } from '../src/designer-price.js';

const src = readFileSync(new URL('../../web/lib/designer-model.js', import.meta.url), 'utf8'); // web/ is not an ES module package, so load it from source
const m = await import('data:text/javascript;base64,' + Buffer.from(src).toString('base64'));
const { pick } = m, yes = () => Math.random() < 0.5;
for (let i = 0; i < 3000; i++) {
  const s = m.DEF();
  s.body = pick(Object.keys(m.MAT));
  s.sleeves = pick(m.SLEEVES_FOR(s.body));
  s.split = yes();
  s.sleeveR = pick(m.SLEEVES_FOR(s.body));
  s.trim = { collar: pick(['knit', 'body', 'sleeves']), cuffs: pick(['knit', 'body', 'sleeves']), band: pick(['knit', 'body', 'sleeves']), pockets: pick(['sleeves', 'body']) };
  if (yes()) Object.assign(s.c, { body: '#12ab9f', cuffs: '#a0b0c0' });
  s.sleeveStyle = pick(['Set-In', 'Raglan']);
  s.knit = pick(m.KNITS);
  for (const k of ['collar', 'pockets', 'cuff', 'closure', 'lining', 'inserts']) s[k] = pick(Object.keys(m.PR[k]));
  for (const k of ['flap', 'zipout', 'chestPocket', 'pocketPiping', 'shoulderPiping', 'sleeveStripe']) s[k] = yes();
  s.size = pick(['Custom', ...m.SIZES.map((z) => z.n)]);
  for (const [k, , lo, hi] of m.MEAS) s.custom[k] = lo + Math.round(Math.random() * (hi - lo) * 4) / 4;
  for (const k in m.PLACES) {
    const pl = s.d[k];
    pl.mode = pick(['', ...m.PLACES[k].modes]);
    pl.at = { x: Math.random() * 60 - 30, y: Math.random() * 60 - 30, r: Math.random() * 400 - 200 };
    pl.z = Math.random() * 12 | 0;
    pl.name.text = pick(['', 'Alex']);
    pl.letters.text = pick(['', 'S']);
    pl.upload.img = pick(['', 'data:image/png;base64,AAAA']);
  }
  const clean = m.merge(s);
  const parsed = DesignerItem.parse(m.orderItem(clean));
  assert.deepEqual(parsed, m.orderItem(clean)); // the server keeps every choice the workshop needs
  assert.equal(designerPrice(parsed), m.price(clean).total);
  assert.ok(Number.isInteger(m.price(clean).total));
  assert.equal(m.price(m.merge(parsed)).total, m.price(clean).total); // what /admin shows
}
const old = m.merge({ body: 'Melton Wool', sleeves: 'Sheep Leather', d: { left_chest: { mode: 'letters', letters: { text: 'A' } } } }); // saved before the 3D jacket
assert.ok(old.sleeveR === 'Sheep Leather' && old.trim.cuffs === 'knit' && old.d.left_chest.at.x === 0 && m.price(old).total === 390);
const bad = m.merge({ trim: { cuffs: '<b>', x: '<b>' }, c: { cuffs: '<b>', evil: '<b>', body: '"><img src=x onerror=alert(1)>' }, unit: '<b>', size: '<b>', d: { left_chest: { mode: 'name', name: { text: '<b>', fill: '"><script>' } } } });
assert.ok(!/<script|<img|<b>/.test(m.jacketSVG(bad)) && bad.unit === 'in' && bad.size === '' && !JSON.stringify(bad).includes('evil') && !JSON.stringify(bad.c).includes('<'));
console.log('designer prices match');
