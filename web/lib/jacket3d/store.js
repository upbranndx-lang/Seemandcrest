import { create } from 'zustand';

// The bridge between the designer's panels (lib/designer.js) and the 3D viewer. The designer owns the design; the viewer sends edits back.
export const use3D = create(() => ({
  s: null, // copy of the current design
  view: 'front', // front, left, back, right or inside
  selected: null, // placement being edited
  ready: false, // the 3D jacket is on screen
  job: null, // { id, s, done(take) }: another design to photograph; take is null when it cannot be drawn
  failed: false, // no WebGL or a file did not load: the drawing stays
}));
// set by components/Jacket3D.jsx: go(view), zoom(), reset(), snapshot(), picture(); by lib/designer.js: select(place), move(place, change)
export const bridge = { viewer: null, designer: null };

// Phones and weak graphics chips get 256 px maps and skip the extra light layers.
export const lowTier = () => typeof navigator !== 'undefined' && (matchMedia('(pointer: coarse)').matches || (navigator.deviceMemory || 8) <= 4 || (navigator.hardwareConcurrency || 8) <= 4);
export const texturePath = (tex, kind, low) => `/3d/tex/${low ? 'low/' : ''}${tex}-${kind}.webp`;
