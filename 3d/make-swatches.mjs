// Small lit squares of each fabric for the designer's material cards, made from the jacket's own maps. The page tints them.
// node 3d/make-swatches.mjs   (after make-textures.mjs)
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const root = fileURLToPath(new URL('..', import.meta.url));
const sharp = createRequire(join(root, 'server/package.json'))('sharp');
const dir = join(root, 'web/public/3d/tex'), N = 240;
// how much of the tile to show, normal strength, shine
const LIST = { melton: [0.5, 1.2, 0.05], cowhide: [0.7, 1, 0.5], sheepskin: [0.7, 1, 0.35], faux: [0.7, 0.9, 0.7], fleece: [0.6, 1.5, 0], satin: [0.8, 1, 0.9], twill: [0.45, 1.1, 0.08], softshell: [0.6, 1, 0.15], nylon: [0.6, 1, 0.45] };
for (const [tex, [part, bump, shine]] of Object.entries(LIST)) {
  const src = sharp(join(dir, tex + '-n.webp')), { width } = await src.metadata(), w = Math.round(width * part);
  const { data, info } = await src.extract({ left: 0, top: 0, width: w, height: w }).resize(N, N).raw().toBuffer({ resolveWithObject: true });
  const out = Buffer.alloc(N * N), L = [-0.45, 0.5, 0.74], H = [-0.25, 0.28, 0.93];
  for (let i = 0; i < N * N; i++) {
    const x = (i % N) / N, y = Math.floor(i / N) / N;
    // a soft fold runs across the square, so shiny and matt cloth look different
    const fold = Math.cos((x * 0.9 + y * 0.6) * 7) * 0.32, n = [(data[i * info.channels] / 127.5 - 1) * bump + fold * 0.8, (data[i * info.channels + 1] / 127.5 - 1) * bump - fold * 0.5, 1];
    const k = Math.hypot(...n), dot = (v) => Math.max(0, (n[0] * v[0] + n[1] * v[1] + n[2] * v[2]) / k);
    out[i] = Math.min(255, 255 * (0.2 + 0.72 * dot(L) + shine * 0.45 * dot(H) ** 40));
  }
  const { size } = await sharp(out, { raw: { width: N, height: N, channels: 1 } }).webp({ quality: 62 }).toFile(join(dir, `swatch-${tex}.webp`));
  console.log(tex, Math.round(size / 1024) + ' KB');
}
