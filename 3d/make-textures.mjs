// Generates the tileable PBR maps for the 3D jacket: node 3d/make-textures.mjs
// Per material: -n normal (OpenGL, +Y up), -orm (R ambient occlusion, G roughness), -c near-white albedo detail, multiplied by the chosen colour.
import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
const sharp = createRequire(new URL('../web/package.json', import.meta.url))('sharp');
const OUT = fileURLToPath(new URL('../web/public/3d/tex/', import.meta.url));
const N = 1024, TAU = Math.PI * 2;

let seed = 1;
const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const wrap = (v, n = N) => ((v % n) + n) % n;
const mix = (a, b, t) => a + (b - a) * t;
const sat = (v) => Math.min(1, Math.max(0, v));
const smooth = (a, b, v) => { const t = sat((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const field = (f) => { const h = new Float32Array(N * N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) h[y * N + x] = f(x, y); return h; };
const norm = (h) => { let lo = Infinity, hi = -Infinity; for (const v of h) { if (v < lo) lo = v; if (v > hi) hi = v; } return h.map((v) => (v - lo) / (hi - lo || 1)); };

// tileable value noise with `cx` by `cy` cells across the tile
function noise(cx, cy = cx) {
  const g = Float32Array.from({ length: cx * cy }, rnd);
  return (x, y) => {
    const u = wrap(x) / N * cx, v = wrap(y) / N * cy, i = Math.floor(u), j = Math.floor(v);
    const s = (u - i) ** 2 * (3 - 2 * (u - i)), t = (v - j) ** 2 * (3 - 2 * (v - j));
    const at = (a, b) => g[(b % cy) * cx + (a % cx)];
    return mix(mix(at(i, j), at(i + 1, j), s), mix(at(i, j + 1), at(i + 1, j + 1), s), t);
  };
}
const fbm = (c, oct = 4) => { const n = Array.from({ length: oct }, (_, i) => noise(c << i)); return (x, y) => n.reduce((a, f, i) => a + f(x, y) / 2 ** (i + 1), 0); };
// tileable cells: returns [distance to nearest, to second nearest, id] in cell units
function cells(c, jitter = 0.9) {
  const p = Array.from({ length: c * c }, () => [0.5 + (rnd() - 0.5) * jitter, 0.5 + (rnd() - 0.5) * jitter]);
  return (x, y) => {
    const u = wrap(x) / N * c, v = wrap(y) / N * c, i = Math.floor(u), j = Math.floor(v);
    let a = 9, b = 9, id = 0;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      const k = wrap(j + dj, c) * c + wrap(i + di, c), d = Math.hypot(i + di + p[k][0] - u, j + dj + p[k][1] - v);
      if (d < a) { b = a; a = d; id = k; } else if (d < b) b = d;
    }
    return [a, b, id];
  };
}
// short curved hairs, later ones lie on top
function hairs(count, len, w, curl, dir = null) {
  const h = new Float32Array(N * N);
  for (let k = 0; k < count; k++) {
    let x = rnd() * N, y = rnd() * N, a = dir === null ? rnd() * TAU : dir + (rnd() - 0.5) * 0.5;
    const z = 0.35 + rnd() * 0.65, da = (rnd() - 0.5) * curl, l = len * (0.5 + rnd());
    for (let s = 0; s < l; s++) {
      x += Math.cos(a); y += Math.sin(a); a += da;
      const env = Math.sin(Math.PI * s / l) * z;
      for (let o = -w; o <= w; o++) {
        const i = (wrap(Math.round(y + Math.cos(a) * o)) * N + wrap(Math.round(x - Math.sin(a) * o)));
        const v = env * Math.sqrt(1 - (o / (w + 1)) ** 2);
        if (v > h[i]) h[i] = v;
      }
    }
  }
  return h;
}
function leather(c, warp, crease, fine) {
  const cell = cells(c), small = cells(c * 2), wx = fbm(6), wy = fbm(6), n = fbm(24), big = fbm(3);
  return field((x, y) => {
    const X = x + (wx(x, y) - 0.5) * warp, Y = y + (wy(x, y) - 0.5) * warp;
    const [a, b] = cell(X, Y), [c1, c2] = small(X, Y);
    return smooth(0, 0.38, b - a) * (0.72 + 0.28 * big(x, y)) * (1 - crease) + smooth(0, 0.4, c2 - c1) * crease + n(x, y) * fine;
  });
}

// f(): height, depth: bump in tile-pixels at 1024, r: [roughness in dips, on tops], ao: how dark dips get, c: albedo variation
const LIB = {
  melton: () => { const f = hairs(26000, 46, 1, 0.09), n = fbm(10), m = fbm(48, 2); return { h: field((x, y) => f[y * N + x] * 0.62 + n(x, y) * 0.5 + m(x, y) * 0.35), depth: 9, r: [1, 0.86], ao: 0.4, c: 0.2 }; },
  cowhide: () => ({ h: leather(30, 34, 0.32, 0.12), depth: 11, r: [0.72, 0.4], ao: 0.45, c: 0.1 }),
  sheepskin: () => ({ h: leather(52, 50, 0.45, 0.35), depth: 5, r: [0.6, 0.42], ao: 0.25, c: 0.06 }),
  faux: () => { const a = cells(44, 0.55), n = fbm(60, 2); return { h: field((x, y) => { const [p, q] = a(x, y); return smooth(0, 0.5, q - p) + n(x, y) * 0.06; }), depth: 4, r: [0.46, 0.32], ao: 0.15, c: 0.03 }; },
  satin: () => { const a = noise(512, 24), b = noise(256, 10), n = fbm(4); return { h: field((x, y) => a(x, y) * 0.6 + b(x, y) * 0.4 + n(x, y) * 0.2), depth: 1.6, r: [0.4, 0.28], ao: 0.05, c: 0.05 }; },
  twill: () => { const n = fbm(64, 2), y1 = noise(128, 128); return { h: field((x, y) => { const t = ((x + y) / N * 48) % 1, yarn = Math.abs(Math.sin(y / N * Math.PI * 96)); return Math.sin(Math.PI * t) ** 0.7 * (0.7 + 0.3 * yarn) + n(x, y) * 0.18 + y1(x, y) * 0.12; }), depth: 8, r: [0.98, 0.84], ao: 0.5, c: 0.22 }; },
  fleece: () => { const f = hairs(15000, 60, 2, 0.22), c = cells(34), n = fbm(8); return { h: field((x, y) => f[y * N + x] * 0.45 + (1 - sat(c(x, y)[0])) * 0.5 + n(x, y) * 0.5), depth: 15, r: [1, 0.93], ao: 0.5, c: 0.16 }; },
  softshell: () => { const n = fbm(80, 2); return { h: field((x, y) => Math.abs(Math.sin(x / N * Math.PI * 80)) * Math.abs(Math.sin((y / N * 80 + (Math.floor(x / N * 80) % 2) / 2) * Math.PI)) + n(x, y) * 0.2), depth: 4, r: [0.86, 0.7], ao: 0.2, c: 0.08 }; },
  nylon: () => { const n = fbm(5); return { h: field((x, y) => { const g = 1024 / 16, l = Math.max(smooth(4, 1, Math.abs((x % g) - g / 2)), smooth(4, 1, Math.abs((y % g) - g / 2))); return ((x >> 2) + (y >> 2)) % 2 * 0.18 + l * 0.8 + n(x, y) * 0.3; }), depth: 3, r: [0.52, 0.4], ao: 0.12, c: 0.06 }; },
  // 8 wales by 16 courses of V stitches; the ribs run along V
  rib: () => { const n = fbm(64, 2); return { h: field((x, y) => { const u = (x / N * 8) % 1, d = Math.abs(u - 0.5) * 2, v = ((y / N * 32) + d * 0.9) % 1; return Math.sqrt(sat(1 - (d / 0.92) ** 2)) * (0.72 + 0.28 * Math.sin(Math.PI * v) ** 0.6) - (d < 0.07 ? 0.07 : 0) + n(x, y) * 0.07; }), depth: 34, r: [1, 0.88], ao: 0.75, c: 0.24 }; },
  chenille: () => {
    const c = cells(30, 0.95), wx = fbm(18, 2), wy = fbm(18, 2), n = fbm(90, 2), z = Float32Array.from({ length: 900 }, rnd);
    return { h: field((x, y) => { const [a, b, id] = c(x + (wx(x, y) - 0.5) * 60, y + (wy(x, y) - 0.5) * 60); return Math.sqrt(sat(1 - a * a * 1.25)) * smooth(0, 0.3, b - a) * (0.72 + 0.28 * z[id]) + n(x, y) * 0.16; }), depth: 36, r: [1, 0.9], ao: 0.85, c: 0.34 };
  },
  // satin stitch: parallel raised threads
  thread: () => { const n = noise(96, 6), m = fbm(8); return { h: field((x, y) => Math.abs(Math.sin((x / N * 48 + (n(x, y) - 0.5) * 0.35) * Math.PI)) ** 0.8 + m(x, y) * 0.15), depth: 12, r: [0.75, 0.38], ao: 0.5, c: 0.2 }; },
  quilt: () => {
    const n = fbm(12), a = noise(256, 12);
    return { h: field((x, y) => { const p = ((x + y) / N * 2) % 1, q = (((x - y) / N * 2) % 1 + 1) % 1, d = Math.min(Math.min(p, 1 - p), Math.min(q, 1 - q)) * 2; return (Math.sin(Math.PI * p) * Math.sin(Math.PI * q)) ** 0.42 + n(x, y) * 0.22 * (1 - d * 0.6) + a(x, y) * 0.01; }), depth: 60, r: [0.55, 0.42], ao: 0.55, c: 0.05 };
  },
};

await mkdir(OUT, { recursive: true });
let bytes = 0;
for (const [name, make] of Object.entries(LIB)) {
  seed = [...name].reduce((a, c) => Math.imul(a, 31) + c.charCodeAt(0) | 0, 7);
  const { h: raw, depth, r, ao, c } = make(), h = norm(raw), nrm = Buffer.alloc(N * N * 3), orm = Buffer.alloc(N * N * 3), alb = Buffer.alloc(N * N * 3);
  const mean = h.reduce((a, v) => a + v, 0) / h.length;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x, H = (a, b) => h[wrap(y + b) * N + wrap(x + a)];
    const dx = (H(1, 0) - H(-1, 0)) * depth / 2, dy = (H(0, 1) - H(0, -1)) * depth / 2, l = Math.hypot(dx, dy, 1), v = h[i];
    nrm[i * 3] = (-dx / l * 0.5 + 0.5) * 255; nrm[i * 3 + 1] = (dy / l * 0.5 + 0.5) * 255; nrm[i * 3 + 2] = (1 / l * 0.5 + 0.5) * 255;
    orm[i * 3] = (1 - ao * (1 - v)) * 255; orm[i * 3 + 1] = mix(r[0], r[1], v) * 255; orm[i * 3 + 2] = 0;
    alb.fill(sat(1 - c * Math.max(0, (1 - v) - (1 - mean) * 0.3)) * 255, i * 3, i * 3 + 3);
  }
  for (const [size, dir] of [[512, ''], [256, 'low/']]) {
    await mkdir(OUT + dir, { recursive: true });
    for (const [k, buf, q] of [['n', nrm, 88], ['orm', orm, 78], ['c', alb, 78]]) bytes += (await sharp(buf, { raw: { width: N, height: N, channels: 3 } }).resize(size, size, { kernel: 'cubic' }).webp({ quality: q, smartSubsample: true }).toFile(`${OUT}${dir}${name}-${k}.webp`)).size;
  }
}
console.log(`${Object.keys(LIB).length} materials, ${(bytes / 1024).toFixed(0)} KB in total`);
