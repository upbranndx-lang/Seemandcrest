// Measures the 3D designer in the installed Chrome, on this computer's real GPU.
// node web/scripts/bench-designer.mjs <url> [desktop|phone] [out.json]      Needs a production build: next build && next start
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const [url, mode = 'desktop', out] = process.argv.slice(2);
const phone = mode === 'phone', W = phone ? 390 : 1366, H = phone ? 844 : 768, wait = (ms) => new Promise((r) => setTimeout(r, ms));
const chrome = process.env.CHROME || ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/usr/bin/google-chrome'].find(existsSync);
const dir = mkdtempSync(join(tmpdir(), 'bench-')), port = 9300 + Math.floor(Math.random() * 500);
const proc = spawn(chrome, [`--remote-debugging-port=${port}`, `--user-data-dir=${dir}`, '--headless=new', '--enable-gpu', '--use-angle=d3d11', '--no-first-run', '--mute-audio', `--window-size=${W},${H}`, 'about:blank'], { stdio: 'ignore' });

// counts what the page asks of the GPU, from outside the app, so any version can be measured
const probe = `(() => {
  const g = window.__gl = { draws: 0, tris: 0, frames: 0, tex: new Map(), buf: new Map(), rbo: 0, progs: 0 };
  const P = WebGL2RenderingContext.prototype, wrap = (n, f) => { const o = P[n]; P[n] = function (...a) { f.call(this, a); return o.apply(this, a); }; };
  wrap('drawElements', (a) => { g.draws++; g.tris += a[1] / 3; }); wrap('drawArrays', (a) => { g.draws++; g.tris += a[2] / 3; });
  wrap('linkProgram', () => { g.progs++; });
  let tex = null, buf = {};
  wrap('bindTexture', (a) => { tex = a[1]; }); wrap('deleteTexture', (a) => { g.tex.delete(a[0]); });
  wrap('texStorage2D', (a) => { const px = a[3] * a[4] * ({ 34842: 8, 33321: 1, 33323: 2 }[a[2]] || 4); g.tex.set(tex, a[1] > 1 ? px * 4 / 3 : px); });
  wrap('texImage2D', (a) => { if (a.length > 6 && !a[1]) g.tex.set(tex, a[3] * a[4] * 4); });
  wrap('bindBuffer', (a) => { buf[a[0]] = a[1]; }); wrap('deleteBuffer', (a) => { g.buf.delete(a[0]); });
  wrap('bufferData', (a) => { g.buf.set(buf[a[0]], a[1]?.byteLength ?? a[1]); });
  new PerformanceObserver((l) => { for (const e of l.getEntries()) (window.__long ||= []).push(e.duration); }).observe({ entryTypes: ['longtask'] });
})()`;
let ws, id = 0;
const open = new Map(), net = { bytes: 0, glb: 0, tex: 0, js: 0, types: new Map() }, errors = [];
const send = (method, params = {}) => new Promise((ok, no) => { open.set(++id, { ok, no }); ws.send(JSON.stringify({ id, method, params })); });
const run = async (expression) => { const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
const mouse = (type, x, y) => (phone ? send('Input.dispatchTouchEvent', { type: { mousePressed: 'touchStart', mouseMoved: 'touchMove', mouseReleased: 'touchEnd' }[type], touchPoints: type === 'mouseReleased' ? [] : [{ x, y }] })
  : send('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons: 1, clickCount: 1 }));
const stats = (t) => { const d = t.slice(1).map((x, i) => x - t[i]).sort((a, b) => a - b); return { fps: Math.round(10000 / (d.reduce((a, b) => a + b, 0) / d.length)) / 10, p95ms: Math.round(d[Math.floor(d.length * 0.95)] * 10) / 10, worstMs: Math.round(d.at(-1)) }; };

try {
  let page;
  for (let i = 0; i < 60 && !page; i++) { await wait(500); page = (await fetch(`http://127.0.0.1:${port}/json`).then((r) => r.json()).catch(() => [])).find((p) => p.type === 'page'); }
  ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((r) => { ws.onopen = r; });
  ws.onmessage = ({ data }) => {
    const m = JSON.parse(data);
    if (m.id) { const p = open.get(m.id); open.delete(m.id); if (m.error) p.no(new Error(m.error.message)); else p.ok(m.result); return; }
    if (m.method === 'Network.responseReceived') net.types.set(m.params.requestId, m.params.response.url);
    if (m.method === 'Network.loadingFinished') { const u = net.types.get(m.params.requestId) || '', n = m.params.encodedDataLength; net.bytes += n; if (/\.glb/.test(u)) net.glb += n; else if (/\/3d\//.test(u)) net.tex += n; else if (/\.js/.test(u)) net.js += n; }
    if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description?.slice(0, 200));
  };
  for (const d of ['Page', 'Runtime', 'Network', 'Performance']) await send(d + '.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: phone ? 3 : 1, mobile: phone });
  if (phone) { await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 }); await send('Emulation.setCPUThrottlingRate', { rate: 2 }); }
  await send('Page.addScriptToEvaluateOnNewDocument', { source: probe });
  const t0 = Date.now();
  await send('Page.navigate', { url });
  const res = { mode, url };
  await run(`new Promise((ok, no) => { const t = setTimeout(() => no(new Error('no 3D jacket after 90 s')), 90000), f = () => document.querySelector('#vd.d3') ? (clearTimeout(t), ok()) : setTimeout(f, 50); f(); })`);
  res.jacketVisibleMs = Date.now() - t0;
  await wait(5000);
  res.gpu = await run(`(() => { const c = document.createElement('canvas').getContext('webgl2'), e = c.getExtension('WEBGL_debug_renderer_info'); return c.getParameter(e.UNMASKED_RENDERER_WEBGL); })()`);
  res.download = { totalKB: Math.round(net.bytes / 1024), jsKB: Math.round(net.js / 1024), modelKB: Math.round(net.glb / 1024), textureKB: Math.round(net.tex / 1024) };
  res.loadLongTasks = await run(`(() => { const l = window.__long || []; return { count: l.length, totalMs: Math.round(l.reduce((a, b) => a + b, 0)), worstMs: Math.round(Math.max(0, ...l)) }; })()`);
  const box = await run(`(() => { const r = document.querySelector('#vd .v3 canvas').getBoundingClientRect(), c = document.querySelector('#vd .v3 canvas'); return { x: r.x, y: r.y, w: r.width, h: r.height, pw: c.width, ph: c.height }; })()`);
  res.canvas = `${box.pw}x${box.ph}`;
  // one still second: an idle page must not draw
  res.idleDraws = await run(`(async () => { const a = __gl.draws; await new Promise((r) => setTimeout(r, 1500)); return __gl.draws - a; })()`);
  // a steady turn of the jacket, as a customer drags it
  const record = `window.__t = []; window.__on = true; window.__d0 = [__gl.draws, __gl.tris]; window.__drawn = []; (function f(t) { if (!__on) return; __t.push(t); __drawn.push(__gl.draws); requestAnimationFrame(f); })(performance.now())`;
  const turn = async (label, ms = 4000) => {
    const [cx, cy] = await run(`[[0.08, 0.5], [0.16, 0.5], [0.24, 0.12], [0.24, 0.9], [0.5, 0.9]].map(([x, y]) => [${box.x} + x * ${box.w}, ${box.y} + y * ${box.h}]).find(([x, y]) => document.elementFromPoint(x, y)?.tagName === 'CANVAS')`); // bare backdrop, so no design or button is picked up
    await mouse('mousePressed', cx, cy);
    await run(record);
    const s = Date.now();
    while (Date.now() - s < ms) { const k = (Date.now() - s) / ms; await mouse('mouseMoved', cx + (1 - Math.cos(k * 12)) * box.w * 0.4, cy); await wait(8); }
    const t = await run(`(window.__on = false, { t: __t, drawn: __drawn })`);
    await mouse('mouseReleased', cx, cy);
    const moved = t.t.filter((_, i) => !i || t.drawn[i] !== t.drawn[i - 1]); // frames in which the jacket was really redrawn
    res[label] = { ...stats(t.t), jacketFps: Math.round(moved.length / ((t.t.at(-1) - t.t[0]) / 1000) * 10) / 10 };
  };
  await turn('firstTurn'); await wait(1500); await turn('turn'); await wait(1200);
  const one = await run(`(async () => { const a = [__gl.draws, __gl.tris]; dispatchEvent(new Event('resize')); await new Promise((r) => setTimeout(r, 600)); return [__gl.draws - a[0], Math.round(__gl.tris - a[1])]; })()`);
  // a change of colour and material: click to settled picture, and the longest block of the main thread
  const act = (js) => run(`(async () => { window.__long = []; const t = performance.now(); let last = t, d = __gl.draws; ${js}; for (;;) { await new Promise((r) => requestAnimationFrame(r)); if (__gl.draws !== d) { d = __gl.draws; last = performance.now(); } if (performance.now() - last > 500 || performance.now() - t > 8000) break; } return { settledMs: Math.round(last - t), longestTaskMs: Math.round(Math.max(0, ...window.__long)) }; })()`);
  const q = (s) => `document.querySelector('#vd ${s}')`;
  await run(`${q('[data-t=COLORS]')}.click()`); await wait(900);
  res.colourChange = await act(`${q('[data-ck=body][data-hex="#a01526"], #vd [data-ck=body]')}.click()`); await wait(600);
  await run(`${q('[data-t=MATERIALS]')}.click()`); await wait(900);
  res.materialChange = await act(`${q('[data-mat="Cotton Twill"]')}.click()`); await wait(600);
  await run(`${q('[data-t=DESIGNS]')}.click()`); await wait(1200);
  res.addPatch = await act(`${q('[data-pl=back_middle]')}.click(); await new Promise((r) => setTimeout(r, 50)); ${q('[data-mode=letters]')}.click()`);
  await wait(1500);
  await turn('turnWithPatches');
  const heap = await run(`(performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : 0)`);
  res.gpuMemoryMB = await run(`Math.round(([...__gl.tex.values()].reduce((a, b) => a + b, 0) + [...__gl.buf.values()].reduce((a, b) => a + b, 0)) / 1048576)`);
  res.textures = await run('__gl.tex.size'); res.buffers = await run('__gl.buf.size'); res.programs = await run('__gl.progs'); res.heapMB = heap; res.resizeDraws = one;
  // changing the design 30 times must not keep old textures and buffers
  res.leak = await run(`(async () => { const w = (ms) => new Promise((r) => setTimeout(r, ms)), a = [__gl.tex.size, __gl.buf.size]; for (let i = 0; i < 30; i++) { const e = [...document.querySelectorAll('#vd [data-dk="back_middle.letters.fill"][data-hex]')]; e[i % 12].click(); await w(160); } await w(1500); return { textures: __gl.tex.size - a[0], buffers: __gl.buf.size - a[1] }; })()`);
  res.errors = errors;
  console.log(JSON.stringify(res, null, 1));
  if (out) writeFileSync(out, JSON.stringify(res, null, 1));
  if (process.env.SHOT) writeFileSync(process.env.SHOT, Buffer.from((await send('Page.captureScreenshot')).data, 'base64'));
} finally {
  ws?.close();
  proc.kill();
  await wait(1000);
  try { rmSync(dir, { recursive: true, force: true }); } catch { /* Chrome is still closing */ }
}
