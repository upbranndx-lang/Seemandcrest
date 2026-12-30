// Self-check: node lib/jacket3d/check.mjs. Every placement, at its drag limits, must lie on the jacket at the right height above the cloth.
import assert from 'node:assert';
import fs from 'node:fs';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

// the two modules are written for the bundler, so they are loaded as data: URLs with full import paths
const src = (f) => fs.readFileSync(new URL(f, import.meta.url), 'utf8').replaceAll("from 'three'", `from '${import.meta.resolve('three')}'`);
const load = (f) => import('data:text/javascript;base64,' + Buffer.from(src(f)).toString('base64'));
const { SPOT } = await load('../designer-model.js');
const { sampler, patchGeometry, chartMeshes, uvToChart } = await load('./surface.js');

const buf = fs.readFileSync(new URL('../../public/3d/jacket.glb', import.meta.url));
const loader = new GLTFLoader();
loader.setMeshoptDecoder(MeshoptDecoder);
const { scene } = await loader.parseAsync(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length), '');
scene.updateMatrixWorld(true);
const meshes = [];
scene.traverse((o) => { if (o.isMesh) meshes.push(o); });

const p = new THREE.Vector3(), n = new THREE.Vector3(), ray = new THREE.Raycaster();
for (const [place, s] of Object.entries(SPOT)) {
  const at = sampler(meshes, s.on), cloth = chartMeshes(meshes, s.on);
  for (const [i, j] of [[0, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    const x = s.x + i * s.dx, y = s.y + j * s.dy;
    assert(at(x, y, p, n), `${place}: no cloth at ${i},${j}`);
    ray.set(p.clone().addScaledVector(n, 0.02), n.clone().negate());
    const hit = ray.intersectObjects(cloth, false)[0], back = uvToChart(hit.uv, s.on);
    assert(Math.hypot(back[0] - x, back[1] - y) < 0.004, `${place}: a click does not come back to the same point`);
  }
  // the highest and lowest gap between the patch and the cloth, in mm
  const g = patchGeometry(at, { x: s.x, y: s.y, r: 20, w: s.w * 0.7, h: s.h * 0.7, base: 0.0004, thick: 0.001, layers: 1 }), P = g.attributes.position, N = g.attributes.normal, used = new Set(g.index.array);
  assert(used.size > 20, place + ': empty patch');
  for (const k of used) {
    p.fromBufferAttribute(P, k); n.fromBufferAttribute(N, k);
    ray.set(p.addScaledVector(n, 0.004), n.clone().negate());
    const h = ray.intersectObjects(cloth, false)[0];
    assert(h && h.distance > 0.0045 && h.distance < 0.0065, `${place}: patch is ${h ? ((h.distance - 0.004) * 1000).toFixed(2) : '?'} mm off the cloth`);
  }
}
console.log('jacket surface ok:', Object.keys(SPOT).length, 'placements');
