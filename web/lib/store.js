import { useSyncExternalStore } from 'react';
import { VARSITY_DEF } from './varsity';

let st = { design: VARSITY_DEF, cart: [], designs: [] }; // designs: the varsity designer's cart
const subs = new Set();
export const store = {
  api: null, // set by lib/designer.js: { openCart(), removeDesigns(items) }
  get: () => st,
  set(p) { st = { ...st, ...p }; subs.forEach((f) => f()); },
  sub(f) { subs.add(f); return () => subs.delete(f); },
};
export const useStore = () => useSyncExternalStore(store.sub, store.get, store.get);
export const go = (id) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
