// PBR material library for the 3D jacket. Texture maps come from 3d/make-textures.mjs.
import * as THREE from 'three';

const ATLAS = 2; // metres of cloth per UV unit, as in 3d/build_jacket.py
// tex: map set. tile: size of one tile in metres. bump: normal strength. The rest is how the surface answers light.
export const SURFACES = {
  'Melton Wool': { tex: 'melton', tile: 0.16, bump: 0.7, sheen: 0.55, sheenRough: 0.55, spec: 0.25 },
  'Cowhide Leather': { tex: 'cowhide', tile: 0.075, bump: 0.6, coat: 0.22, coatRough: 0.42, spec: 0.6 },
  'Sheep Leather': { tex: 'sheepskin', tile: 0.085, bump: 0.7, coat: 0.1, coatRough: 0.5, spec: 0.5 },
  'Faux Leather': { tex: 'faux', tile: 0.06, bump: 0.45, coat: 0.45, coatRough: 0.28, spec: 0.55 },
  'Cotton Fleece': { tex: 'fleece', tile: 0.13, bump: 1.2, sheen: 0.7, sheenRough: 0.75, spec: 0.1 },
  'Polyester Satin': { tex: 'satin', tile: 0.1, bump: 0.7, sheen: 0.35, sheenRough: 0.25, aniso: 0.75, spec: 1 },
  'Cotton Twill': { tex: 'twill', tile: 0.055, bump: 0.8, spec: 0.25 },
  Softshell: { tex: 'softshell', tile: 0.07, bump: 0.7, spec: 0.35 },
  Nylon: { tex: 'nylon', tile: 0.08, bump: 0.7, coat: 0.12, coatRough: 0.35, spec: 0.7 },
  'Ribbed Knit': { tex: 'rib', tile: 0.021, bump: 1.1, sheen: 0.4, sheenRough: 0.6, spec: 0.15 },
  Quilted: { tex: 'quilt', tile: 0.12, bump: 0.9, spec: 0.5 },
  Cotton: { tex: 'twill', tile: 0.04, bump: 0.5, spec: 0.2 },
  // artwork.js blends these three into its own normal maps
  Chenille: { tex: 'chenille', tile: 0.034, bump: 1 },
  Felt: { tex: 'melton', tile: 0.06, bump: 1 },
  Thread: { tex: 'thread', tile: 0.016, bump: 1 },
  Snap: { rough: 0.3, spec: 0.7, coat: 0.5, coatRough: 0.2 },
  Metal: { rough: 0.28, metal: 1, spec: 1 },
  Cord: { rough: 0.8, spec: 0.3 },
};

// Phones and weak graphics chips get 256 px maps and skip the extra light layers.
export const lowTier = () => typeof navigator !== 'undefined' && (matchMedia('(pointer: coarse)').matches || (navigator.deviceMemory || 8) <= 4 || (navigator.hardwareConcurrency || 8) <= 4);
export const texturePath = (tex, kind, low) => `/3d/tex/${low ? 'low/' : ''}${tex}-${kind}.webp`;

const loader = new THREE.TextureLoader();
const cache = new Map();
function texture(url, srgb = false, repeat = 1) {
  const key = url + '|' + repeat;
  let t = cache.get(key);
  if (!t) {
    t = loader.load(url, () => { t.userData.done = true; t.userData.ok(); }, undefined, () => { cache.delete(key); t.userData.ok(); });
    t.userData.wait = new Promise((ok) => { t.userData.ok = ok; });
    t.flipY = false; // glTF UVs
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.setScalar(repeat);
    t.anisotropy = 6;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    cache.set(key, t);
  }
  return t;
}
const maps = (f, low) => (f.tex ? ['c', 'n', 'orm'].map((k) => texture(texturePath(f.tex, k, low), k === 'c', ATLAS / f.tile)) : []);
const aoTexture = () => texture('/3d/jacket-ao.webp');
// A promise while a surface's maps are on their way, null once they are here.
export function loadSurface(surface, low, ao) {
  const all = [...maps(SURFACES[surface], low), ...(ao ? [aoTexture()] : [])].filter((t) => !t.userData.done);
  return all.length ? Promise.all(all.map((t) => t.userData.wait)) : null;
}

const MAX_BANDS = 6;
// Knit stripes and the band-collar stripe: coloured rings read from the mesh's _band attribute (0 at the seam, 1 at the free edge).
function addBands(m) {
  m.userData.bands = {
    uBands: { value: Array.from({ length: MAX_BANDS }, () => new THREE.Vector2(-9, -9)) },
    uBandColor: { value: Array.from({ length: MAX_BANDS }, () => new THREE.Color()) },
  };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, m.userData.bands);
    sh.vertexShader = 'attribute float _band;\nvarying float vBand;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vBand = _band;');
    sh.fragmentShader = `varying float vBand;\nuniform vec2 uBands[${MAX_BANDS}];\nuniform vec3 uBandColor[${MAX_BANDS}];\n` + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      vec3 bandTex = diffuseColor.rgb / max(diffuse, vec3(1e-4));
      float bandW = max(fwidth(vBand), 1e-4);
      for (int i = 0; i < ${MAX_BANDS}; i++) {
        float on = smoothstep(uBands[i].x - bandW, uBands[i].x + bandW, vBand) * (1. - smoothstep(uBands[i].y - bandW, uBands[i].y + bandW, vBand));
        diffuseColor.rgb = mix(diffuseColor.rgb, uBandColor[i] * bandTex, on);
      }`);
  };
  m.customProgramCacheKey = () => 'bands';
}

export function createMaterial(banded = false) {
  const m = new THREE.MeshPhysicalMaterial({ side: THREE.FrontSide });
  if (banded) addBands(m);
  return m;
}

// Dresses a material: any surface, any colour, any mesh. detail 0..100 is the designer's "Material detail" slider.
export function applySurface(m, { surface, color, bands = [], ao = false, detail = 80, low = false }) {
  const f = SURFACES[surface] || SURFACES.Cord;
  const key = `${surface}|${ao}|${low}`;
  if (m.userData.key !== key) {
    m.userData.key = key;
    [m.map = null, m.normalMap = null, m.roughnessMap = null] = maps(f, low);
    m.aoMap = ao ? aoTexture() : null;
    m.roughness = f.tex ? 1 : f.rough;
    m.metalness = f.metal || 0;
    m.specularIntensity = f.spec ?? 0.5;
    m.sheen = low ? 0 : f.sheen || 0;
    m.sheenRoughness = f.sheenRough || 0.5;
    m.clearcoat = low ? 0 : f.coat || 0;
    m.clearcoatRoughness = f.coatRough || 0;
    m.anisotropy = low ? 0 : f.aniso || 0;
    m.anisotropyRotation = Math.PI / 2;
    m.needsUpdate = true;
  }
  m.color.set(color);
  if (m.sheen) m.sheenColor.set(color).lerp(WHITE, 0.25);
  m.normalScale.setScalar((f.bump || 0) * (detail / 80));
  if (m.userData.bands) {
    const { uBands, uBandColor } = m.userData.bands;
    for (let i = 0; i < MAX_BANDS; i++) {
      const b = bands[i];
      uBands.value[i].set(b ? b[0] : -9, b ? b[1] : -9);
      if (b) uBandColor.value[i].set(b[2]);
    }
  }
}
const WHITE = new THREE.Color('#fff');
