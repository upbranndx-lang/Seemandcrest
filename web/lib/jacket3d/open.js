// Opens the front of the jacket for the inside view: both fronts bend outwards round a line near the side seam, in the vertex shader.
// Everything on a front (lining, pockets, knit, buttons, designs) goes through the same bend, so it stays attached.
import * as THREE from 'three';

export const OPEN = { value: 0 }; // 0 closed, 1 open; shared by every material

const VERTEX = `
  uniform float uOpen;
  attribute float aSide;
  varying vec2 vOpen;
  // p and n in metres on the jacket: x to the wearer's left, y up, z to the front
  float openFront(inout vec3 p, inout vec3 n) {
    float d = 0.172 - p.x * aSide;
    float a = uOpen * 2.35 * smoothstep(0.05, -0.30, p.y) * smoothstep(0.02, 0.075, p.z) * abs(aSide);
    if (d <= 0. || a < 1e-4) return 0.;
    float w = 0.11, f = a * min(d / w, 1.), rest = max(d - w, 0.), k = w / a, s = sin(f), c = cos(f), h = p.z - 0.1;
    p.x = aSide * (0.172 - k * s - rest * c + h * s);
    p.z = 0.1 + k * (1. - c) + rest * s + h * c;
    float nx = n.x * aSide;
    n.x = aSide * (nx * c + n.z * s);
    n.z = n.z * c - nx * s;
    return f;
  }`;
// files are packed with a scale and an offset per mesh, never a rotation
const APPLY = `
  { vec3 wp = (modelMatrix * vec4(position, 1.)).xyz, wn = NORMAL; vOpen = vec2(aSide, openFront(wp, wn)); MOVED }`;

export function opens(sh) {
  sh.uniforms.uOpen = OPEN;
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>' + VERTEX)
    .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>' + APPLY.replace('NORMAL', 'objectNormal').replace('MOVED', 'objectNormal = wn;'))
    .replace('#include <begin_vertex>', '#include <begin_vertex>' + APPLY.replace('NORMAL', 'vec3(0., 0., 1.)').replace('MOVED', 'transformed = (wp - modelMatrix[3].xyz) / modelMatrix[0][0];'));
  // a design across the centre front is cut where the jacket opens
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n  varying vec2 vOpen;').replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n  if (abs(vOpen.x) < 0.99 && vOpen.y > 0.02) discard;');
}
export const openDepth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide });
openDepth.onBeforeCompile = opens;

// Which front a point belongs to: 1 the wearer's left, -1 the right. The ends of knit bands and the button side overlap past the centre, so x alone is not enough.
export function addSides(name, g, node) {
  if (g.attributes.aSide) return g;
  const { position: P, uv } = g.attributes, n = P.count, out = new Float32Array(n), X = (i) => P.getX(i) * node.scale.x + node.position.x;
  const one = /^(buttons|flap_|stitching_placket|collar_overlap_button)/.test(name) || /_L$/.test(name) ? 1 : /_R$/.test(name) ? -1 : 0;
  let mid = null, dir = 1;
  if (/waistband|^collar_(?!shirt_stitching)/.test(name) && !one) { // a band runs from one front round the back to the other
    let lo = Infinity, hi = -Infinity, sum = 0;
    for (let i = 0; i < n; i++) { lo = Math.min(lo, uv.getX(i)); hi = Math.max(hi, uv.getX(i)); }
    mid = (lo + hi) / 2;
    for (let i = 0; i < n; i++) sum += Math.sign(uv.getX(i) - mid) * X(i);
    dir = Math.sign(sum);
  }
  for (let i = 0; i < n; i++) out[i] = one || (mid === null ? Math.sign(X(i)) : dir * Math.sign(uv.getX(i) - mid)) || 1;
  return g.setAttribute('aSide', new THREE.BufferAttribute(out, 1));
}
