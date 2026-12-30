// Finds the cloth under a point of the flat pattern, so patches can be built on the jacket's real surface.
import * as THREE from 'three';

const ATLAS = 2;
const ORIGIN = { front: [0.33, 1.96], back: [0.98, 1.96], sleeve_L: [1.57, 1.96], sleeve_R: [1.57, 1.3] }; // as ORIGIN in 3d/build_jacket.py
// meshes that make up each chart, topmost first
const CHART = {
  front: [/^flap_front$/, /front_L$/, /front_R$/], back: [/^(body|raglan)_back$/, /yoke_back/], sleeve_L: [/^sleeve_L$/], sleeve_R: [/^sleeve_R$/],
};
const isStitching = /stitching|lining/;
export const chartMeshes = (meshes, chart) => CHART[chart].flatMap((rx) => meshes.filter((m) => rx.test(m.name) && !isStitching.test(m.name)));
export const uvToChart = (uv, chart) => [uv.x * ATLAS - ORIGIN[chart][0], (1 - uv.y) * ATLAS - ORIGIN[chart][1]];

const CELL = 0.014;
const indexed = new WeakMap();
function index(mesh) {
  if (indexed.has(mesh.geometry)) return indexed.get(mesh.geometry);
  const { position, normal, uv } = mesh.geometry.attributes, idx = mesh.geometry.index, n = position.count;
  mesh.updateWorldMatrix(true, false);
  const nm = new THREE.Matrix3().getNormalMatrix(mesh.matrixWorld), v = new THREE.Vector3();
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    v.fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld).toArray(P, i * 3);
    v.fromBufferAttribute(normal, i).applyMatrix3(nm).normalize().toArray(N, i * 3);
    U[i * 2] = uv.getX(i) * ATLAS; U[i * 2 + 1] = (1 - uv.getY(i)) * ATLAS;
  }
  const cells = new Map(), T = idx.array;
  for (let t = 0; t < T.length; t += 3) {
    const xs = [0, 1, 2].map((k) => U[T[t + k] * 2]), ys = [0, 1, 2].map((k) => U[T[t + k] * 2 + 1]);
    for (let i = Math.floor(Math.min(...xs) / CELL); i <= Math.floor(Math.max(...xs) / CELL); i++) {
      for (let j = Math.floor(Math.min(...ys) / CELL); j <= Math.floor(Math.max(...ys) / CELL); j++) {
        const key = i * 4096 + j;
        if (!cells.has(key)) cells.set(key, []);
        cells.get(key).push(t);
      }
    }
  }
  const out = { P, N, U, T, cells };
  indexed.set(mesh.geometry, out);
  return out;
}

// Returns (x, y, position, normal) => true when the chart has cloth there. x, y in metres on the pattern.
export function sampler(meshes, chart) {
  const layers = chartMeshes(meshes, chart).map(index), [ox, oy] = ORIGIN[chart];
  return (x, y, pos, nor) => {
    const u = x + ox, v = y + oy, key = Math.floor(u / CELL) * 4096 + Math.floor(v / CELL);
    for (const { P, N, U, T, cells } of layers) {
      for (const t of cells.get(key) || []) {
        const a = T[t], b = T[t + 1], c = T[t + 2], ax = U[a * 2], ay = U[a * 2 + 1];
        const x1 = U[b * 2] - ax, y1 = U[b * 2 + 1] - ay, x2 = U[c * 2] - ax, y2 = U[c * 2 + 1] - ay, d = x1 * y2 - x2 * y1;
        if (!d) continue;
        const p = ((u - ax) * y2 - x2 * (v - ay)) / d, q = (x1 * (v - ay) - (u - ax) * y1) / d;
        if (p < -1e-3 || q < -1e-3 || p + q > 1.001) continue;
        const o = 1 - p - q;
        pos.set(P[a * 3] * o + P[b * 3] * p + P[c * 3] * q, P[a * 3 + 1] * o + P[b * 3 + 1] * p + P[c * 3 + 1] * q, P[a * 3 + 2] * o + P[b * 3 + 2] * p + P[c * 3 + 2] * q);
        nor.set(N[a * 3] * o + N[b * 3] * p + N[c * 3] * q, N[a * 3 + 1] * o + N[b * 3 + 1] * p + N[c * 3 + 1] * q, N[a * 3 + 2] * o + N[b * 3 + 2] * p + N[c * 3 + 2] * q).normalize();
        return true;
      }
    }
    return false;
  };
}

// A sheet of w by h metres laid on the cloth at (x, y), turned r degrees clockwise. It is stacked in thin layers up to `thick`, so its edge has a side.
export function patchGeometry(at, { x, y, r, w, h, base, thick, layers }) {
  const nx = Math.min(64, Math.max(6, Math.ceil(w / 0.0045))), ny = Math.min(64, Math.max(4, Math.ceil(h / 0.0045)));
  const t = THREE.MathUtils.degToRad(r), cos = Math.cos(t), sin = Math.sin(t), n = (nx + 1) * (ny + 1);
  const P = new Float32Array(n * 3 * layers), N = new Float32Array(n * 3 * layers), U = new Float32Array(n * 2 * layers), ok = new Uint8Array(n);
  const p = new THREE.Vector3(), q = new THREE.Vector3(), I = [];
  for (let j = 0, i = 0; j <= ny; j++) for (let k = 0; k <= nx; k++, i++) {
    const a = (k / nx - 0.5) * w, b = (0.5 - j / ny) * h;
    ok[i] = at(x + a * cos + b * sin, y - a * sin + b * cos, p, q) ? 1 : 0;
    for (let l = 0; l < layers; l++) {
      const m = i + l * n, up = base + (thick * (l + 1)) / layers;
      P[m * 3] = p.x + q.x * up; P[m * 3 + 1] = p.y + q.y * up; P[m * 3 + 2] = p.z + q.z * up;
      q.toArray(N, m * 3);
      U[m * 2] = k / nx; U[m * 2 + 1] = 1 - j / ny;
    }
  }
  for (let l = 0; l < layers; l++) for (let j = 0; j < ny; j++) for (let k = 0; k < nx; k++) {
    const a = j * (nx + 1) + k, b = a + 1, c = a + nx + 1, d = c + 1, o = l * n;
    if (ok[a] && ok[b] && ok[c] && ok[d]) I.push(a + o, c + o, b + o, b + o, c + o, d + o);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(U, 2));
  g.setIndex(I);
  return g;
}

// Outline of the same sheet, for the selection frame. Corner 0 is its top right, where the handle sits.
export function patchFrame(at, { x, y, r, w, h, base }) {
  const t = THREE.MathUtils.degToRad(r), cos = Math.cos(t), sin = Math.sin(t), out = [], p = new THREE.Vector3(), q = new THREE.Vector3();
  const C = [[0.5, 0.5], [0.5, -0.5], [-0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]];
  for (let i = 0; i < 4; i++) for (let k = 0; k < 14; k++) {
    const a = (C[i][0] + ((C[i + 1][0] - C[i][0]) * k) / 14) * w, b = (C[i][1] + ((C[i + 1][1] - C[i][1]) * k) / 14) * h;
    if (at(x + a * cos + b * sin, y - a * sin + b * cos, p, q)) out.push(p.clone().addScaledVector(q, base + 0.002));
  }
  if (out.length) out.push(out[0].clone());
  return out;
}
