// Turns a placement (name, letters, symbol or uploaded art) into fabric: a colour map plus a normal map of real chenille loops, felt and thread.
import * as THREE from 'three';
import { FONT, SPOT, active, symSVG } from '../designer-model';
import { SURFACES } from './materials';
import { texturePath } from './store';

const KIND = { chenille: '#f00', felt: '#0f0', thread: '#00f' };
const loadImage = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });

const tiles = {};
const tile = (name) => (tiles[name] ||= loadImage(texturePath(SURFACES[name].tex, 'n', false)).then((img) => {
  const c = document.createElement('canvas'), g = c.getContext('2d');
  c.width = c.height = 512;
  g.drawImage(img, 0, 0, 512, 512);
  return g.getImageData(0, 0, 512, 512).data;
}).catch((e) => { delete tiles[name]; throw e; }));

// The editable badges carry text in Graduate; an SVG image cannot see the page's fonts, so the font travels inside it.
let graduate;
const fontFace = () => (graduate ||= (async () => {
  const css = await (await fetch('https://fonts.googleapis.com/css2?family=Graduate&display=block')).text();
  const blob = await (await fetch(css.match(/url\((https:[^)]+)\)[^}]*}\s*$/)[1])).blob();
  const data = await new Promise((r) => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(blob); });
  return `<style>@font-face{font-family:Graduate;src:url(${data})}</style>`;
})().catch(() => { graduate = null; return ''; }));

// What to draw, in units of the letter height. Returns the size in metres and a painter.
function lettering(pl, box) {
  const name = pl.mode === 'name', L = name ? pl.name : pl.letters, text = L.text.trim();
  const font = FONT[L.font] || FONT.Varsity, bold = /wght@(\d+)/.exec(font.g)?.[1] || 400;
  const css = (px) => `${bold} ${px}px ${font.f}`;
  const probe = document.createElement('canvas').getContext('2d');
  probe.font = css(100);
  const chars = [...text], stag = !name && L.appearance === 'Staggered' && chars.length > 1, arched = name && box.arc && L.appearance === 'Arched';
  const m = probe.measureText(text), wide = m.width / 100, up = m.actualBoundingBoxAscent / 100, down = m.actualBoundingBoxDescent / 100, tall = Math.max(0.3, up + down);
  const edge = name ? 0.12 * (L.outline / 100) : 0.4; // width of the outline round the letters
  const sag = arched ? Math.min(0.9, wide * 0.16) * Math.sign(box.arc) : 0, wave = stag ? 0.12 : 0;
  const W = wide + edge + 0.12 + (arched ? 0.8 : 0), H = tall + edge + 0.12 + Math.abs(sag) + wave * 2 + (arched ? 0.4 : 0); // room for the tilted letters at the ends
  const size = Math.min(box.w / (wide + edge), box.h / (tall + edge)) * (arched ? 1.1 : 1); // metres per letter height
  const felt = !name && L.treatment === 'Felt Patch';
  const paint = (g, px, kind) => {
    g.font = css(px);
    g.textAlign = 'center';
    g.lineJoin = 'round';
    const x0 = (W * px) / 2, base = (H * px) / 2 + ((up - down) / 2) * px;
    const each = (fn) => {
      if (arched) { // letters on a parabola
        let x = -wide / 2;
        chars.forEach((c) => {
          const cw = g.measureText(c).width / px, u = ((x + cw / 2) / wide) * 2;
          g.save();
          g.translate(x0 + (x + cw / 2) * px, base + (u * u - 0.5) * sag * px);
          g.rotate(Math.atan((4 * u * sag) / wide));
          fn(c, 0, 0);
          g.restore();
          x += cw;
        });
      } else if (stag) { let x = -wide / 2; chars.forEach((c, i) => { const cw = g.measureText(c).width / px; fn(c, x0 + (x + cw / 2) * px, base + (i % 2 ? wave : -wave) * px); x += cw; }); }
      else fn(text, x0, base);
    };
    const stroke = (w, color, dash = []) => { if (w > 0) { g.setLineDash(dash); g.lineWidth = w * px; g.strokeStyle = color; each((c, x, y) => g.strokeText(c, x, y)); g.setLineDash([]); } };
    const fill = (color) => { g.fillStyle = color; each((c, x, y) => g.fillText(c, x, y)); };
    if (name) { stroke(edge, kind ? KIND.thread : L.stroke); fill(kind ? KIND.thread : L.fill); return; }
    const rim = felt ? KIND.felt : KIND.thread;
    stroke(0.4, kind ? rim : L.outer);
    stroke(0.2, kind ? rim : L.border);
    if (felt) stroke(0.045, kind ? KIND.thread : L.fill, [px * 0.03, px * 0.035]); // the row of stitches that holds the chenille down
    fill(kind ? (felt ? KIND.chenille : KIND.thread) : L.fill);
  };
  return { w: W * size, h: H * size, paint, unit: size, fonts: font.g ? css(40) : '', text, thick: felt ? 0.0024 : 0.0009 };
}

export const artKey = (pl) => JSON.stringify([pl.mode, { ...pl[pl.mode], scale: 0, raw: 0 }]);
export const artScale = (pl) => (pl[pl.mode].scale || 100) / 100;

export async function makeArtwork(pl, place, low) {
  if (!active(pl)) return null;
  const spot = SPOT[place], arc = { front_center: 1, back_top: 1, back_bottom: -1 }[place] || 0;
  let art;
  if (pl.mode === 'name' || pl.mode === 'letters') {
    art = lettering(pl, { ...spot, arc });
    if (art.fonts) await document.fonts.load(art.fonts, art.text).catch(() => {}); // measure and draw with the real font
    art = lettering(pl, { ...spot, arc });
  } else {
    const upload = pl.mode === 'upload', d = Math.min(spot.w, spot.h);
    const css = pl.symbol.type === 'editable' && !upload ? await fontFace() : '';
    const src = upload ? pl.upload.img : 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="-4 -4 108 108">${css}${symSVG(pl.symbol, 'x')}</svg>`);
    const img = await loadImage(src), k = upload ? Math.min(spot.w / img.width, spot.h / img.height) : (d * 1.05) / img.width;
    art = { w: img.width * k, h: img.height * k, unit: 1, thick: 0.001, paint: (g, px, kind) => {
      g.drawImage(img, 0, 0, art.w * px, art.h * px);
      if (kind) { g.globalCompositeOperation = 'source-in'; g.fillStyle = KIND.thread; g.fillRect(0, 0, 1e4, 1e4); }
    } };
  }
  const px = Math.min(5200, (low ? 512 : 1024) / Math.max(art.w, art.h)); // pixels per metre
  const W = Math.max(8, Math.round(art.w * px)), H = Math.max(8, Math.round(art.h * px));
  const sheet = (kind) => {
    const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: !!kind });
    c.width = W; c.height = H;
    art.paint(g, px * art.unit, kind);
    return [c, g];
  };
  const [color] = sheet(false), [normal, ng] = sheet(true);
  const [chen, felt, thread] = await Promise.all(['Chenille', 'Felt', 'Thread'].map(tile));
  const img = ng.getImageData(0, 0, W, H), a = img.data;
  // height of each area, softened so edges roll over
  let h = new Float32Array(W * H);
  for (let i = 0; i < h.length; i++) h[i] = (a[i * 4] + a[i * 4 + 1] * 0.45 + a[i * 4 + 2] * 0.6) / 255 * (a[i * 4 + 3] / 255);
  const rad = Math.max(1, Math.round(px * 0.0007));
  for (const [step, len, lines, next] of [[1, W, H, W], [W, H, W, 1], [1, W, H, W], [W, H, W, 1]]) {
    const o = new Float32Array(h.length);
    for (let l = 0; l < lines; l++) {
      const s = l * next, end = len - 1;
      let sum = h[s] * (rad + 1);
      for (let i = 1; i <= rad; i++) sum += h[s + Math.min(end, i) * step];
      for (let i = 0; i < len; i++) { const a = i + rad + 1, b = i - rad; o[s + i * step] = sum / (2 * rad + 1); sum += h[s + (a < end ? a : end) * step] - h[s + (b > 0 ? b : 0) * step]; }
    }
    h = o;
  }
  const slope = 0.0016 * px * 0.5, at = (x, y) => ((Math.floor(y) & 511) * 512 + (Math.floor(x) & 511)) * 4;
  const fc = 512 / (SURFACES.Chenille.tile * px), ff = 512 / (SURFACES.Felt.tile * px), ft = 512 / (SURFACES.Thread.tile * px), C = Math.cos(0.9), S = Math.sin(0.9);
  for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) {
    const o = i * 4, R = a[o], G = a[o + 1], B = a[o + 2];
    let nx = 0, ny = 0;
    if (R >= G && R >= B && R) { const t = at(x * fc, y * fc); nx = chen[t] / 127.5 - 1; ny = chen[t + 1] / 127.5 - 1; }
    else if (G >= B && G) { const t = at(x * ff, y * ff); nx = felt[t] / 127.5 - 1; ny = felt[t + 1] / 127.5 - 1; }
    else if (B) { const t = at((x * C + y * S) * ft, (y * C - x * S) * ft), p = (thread[t] / 127.5 - 1) * 0.8, q = thread[t + 1] / 127.5 - 1; nx = p * C + q * S; ny = q * C - p * S; }
    const l = x ? i - 1 : i, r = x < W - 1 ? i + 1 : i, u = y ? i - W : i, d = y < H - 1 ? i + W : i;
    nx -= (h[r] - h[l]) * slope; ny += (h[d] - h[u]) * slope;
    const n = 1 / Math.hypot(nx, ny, 1);
    a[o] = (nx * n * 0.5 + 0.5) * 255; a[o + 1] = (ny * n * 0.5 + 0.5) * 255; a[o + 2] = (n * 0.5 + 0.5) * 255; a[o + 3] = 255;
  }
  ng.putImageData(img, 0, 0);
  const tex = (c, srgb) => { const t = new THREE.CanvasTexture(c); t.anisotropy = 6; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  const map = tex(color, true), normalMap = tex(normal, false), fuzzy = art.thick > 0.002;
  return { w: art.w, h: art.h, thick: art.thick, layers: fuzzy ? 5 : 2, map, normalMap, fuzzy, dispose() { map.dispose(); normalMap.dispose(); } };
}
