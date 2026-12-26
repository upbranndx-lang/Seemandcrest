const SKIP = '.site-nav, .wa-float, nextjs-portal, .wash';
const imageCache = new Map();

function clamp(n, min, max) {
  return Math.min(max, Math.max(min, n));
}

function parseColor(value) {
  if (!value || value === 'transparent') return null;
  const m = value.match(/rgba?\(([^)]+)\)/);
  if (!m) return null;
  const parts = m[1].split(',').map((p) => Number.parseFloat(p.trim()));
  if (parts.length < 3 || parts.some((n) => Number.isNaN(n))) return null;
  return { r: parts[0], g: parts[1], b: parts[2], a: parts.length > 3 ? parts[3] : 1 };
}

function channel(c) {
  const x = c / 255;
  return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
}

export function luminanceOf({ r, g, b }) {
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

function over(top, bottom) {
  const a = top.a + bottom.a * (1 - top.a);
  if (a <= 0) return { r: 0, g: 0, b: 0, a: 0 };
  return {
    r: (top.r * top.a + bottom.r * bottom.a * (1 - top.a)) / a,
    g: (top.g * top.a + bottom.g * bottom.a * (1 - top.a)) / a,
    b: (top.b * top.a + bottom.b * bottom.a * (1 - top.a)) / a,
    a,
  };
}

function parsePosition(value, free) {
  if (!value) return free / 2;
  if (value.endsWith('%')) return (Number.parseFloat(value) / 100) * free;
  if (value.endsWith('px')) return Number.parseFloat(value);
  if (value === 'left' || value === 'top') return 0;
  if (value === 'right' || value === 'bottom') return free;
  return free / 2;
}

function imagePixel(img, clientX, clientY) {
  const rect = img.getBoundingClientRect();
  const nw = img.naturalWidth;
  const nh = img.naturalHeight;
  if (!nw || !nh || rect.width <= 0 || rect.height <= 0) return null;

  const style = getComputedStyle(img);
  const fit = style.objectFit || 'fill';
  let sx = ((clientX - rect.left) / rect.width) * nw;
  let sy = ((clientY - rect.top) / rect.height) * nh;

  if (fit === 'cover' || fit === 'contain') {
    const scale = fit === 'cover'
      ? Math.max(rect.width / nw, rect.height / nh)
      : Math.min(rect.width / nw, rect.height / nh);
    const dw = nw * scale;
    const dh = nh * scale;
    const pos = (style.objectPosition || '50% 50%').split(/\s+/);
    const ox = parsePosition(pos[0], rect.width - dw);
    const oy = parsePosition(pos[1] || pos[0], rect.height - dh);
    const x = clientX - rect.left - ox;
    const y = clientY - rect.top - oy;
    if (x < 0 || y < 0 || x > dw || y > dh) return null;
    sx = x / scale;
    sy = y / scale;
  }

  const source = drawableImage(img);
  if (!source) return null;
  const px = clamp(Math.floor((sx / nw) * source.width), 0, source.width - 1);
  const py = clamp(Math.floor((sy / nh) * source.height), 0, source.height - 1);
  const data = source.ctx.getImageData(px, py, 1, 1).data;
  return { r: data[0], g: data[1], b: data[2], a: data[3] / 255 };
}

function drawableImage(img) {
  const src = img.currentSrc || img.src;
  if (!src) return null;

  const cached = imageCache.get(src);
  if (cached?.ready) return cached;
  if (cached?.failed) return null;

  if (img.complete && img.naturalWidth) {
    try {
      const painted = paintSource(img, img.naturalWidth, img.naturalHeight);
      painted.ctx.getImageData(0, 0, 1, 1);
      const entry = { ...painted, ready: true, failed: false };
      imageCache.set(src, entry);
      return entry;
    } catch {
      // Cross-origin photos need a CORS copy before pixels can be read.
    }
  }

  if (!cached) loadCorsImage(src);
  return null;
}

function paintSource(img, width, height) {
  const scale = Math.min(1, 80 / Math.max(width, height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return { canvas, ctx, width: canvas.width, height: canvas.height };
}

function loadCorsImage(src) {
  const entry = { ready: false, failed: false };
  imageCache.set(src, entry);
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    try {
      Object.assign(entry, paintSource(img, img.naturalWidth, img.naturalHeight), { ready: true });
    } catch {
      entry.failed = true;
    }
    window.dispatchEvent(new Event('navcontrast'));
  };
  img.onerror = () => {
    entry.failed = true;
    window.dispatchEvent(new Event('navcontrast'));
  };
  img.src = src;
}

function svgPaint(el) {
  if (!(el instanceof SVGElement)) return null;
  const style = getComputedStyle(el);
  if (style.fill && style.fill !== 'none') {
    const fill = parseColor(style.fill);
    if (fill && fill.a > 0.04) return fill;
  }
  if (style.stroke && style.stroke !== 'none') {
    const stroke = parseColor(style.stroke);
    if (stroke && stroke.a > 0.04) return stroke;
  }
  return null;
}

function layerFromElement(el, x, y) {
  if (!(el instanceof Element) || el.closest(SKIP)) return null;
  if (el instanceof HTMLImageElement) {
    const pixel = imagePixel(el, x, y);
    if (pixel && pixel.a > 0.04) return pixel;
  }
  const painted = svgPaint(el);
  if (painted) return painted;
  const bg = parseColor(getComputedStyle(el).backgroundColor);
  if (bg && bg.a > 0.04) return bg;
  return null;
}

export function luminanceBehind(nav, x, y) {
  const stack = document.elementsFromPoint(x, y);
  let color = { r: 247, g: 247, b: 247, a: 1 };
  const layers = [];

  for (const el of stack) {
    const layer = layerFromElement(el, x, y);
    if (!layer) continue;
    layers.push(layer);
    if (layer.a >= 0.92) break;
  }

  for (let i = layers.length - 1; i >= 0; i -= 1) color = over(layers[i], color);
  return luminanceOf(color);
}

export function sampleNavContrast(nav) {
  const rect = nav.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return { avg: 1, darkShare: 0 };
  const ys = [0.38, 0.62].map((p) => clamp(rect.top + rect.height * p, 0, window.innerHeight - 1));
  const xs = [0.1, 0.22, 0.34, 0.46, 0.58, 0.7, 0.82, 0.92];
  const values = [];
  for (const y of ys) {
    for (const p of xs) {
      const x = clamp(rect.left + rect.width * p, 0, window.innerWidth - 1);
      values.push(luminanceBehind(nav, x, y));
    }
  }
  const avg = values.reduce((sum, n) => sum + n, 0) / values.length;
  const darkShare = values.filter((n) => n < 0.42).length / values.length;
  return { avg, darkShare };
}
