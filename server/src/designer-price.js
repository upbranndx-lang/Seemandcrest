// Varsity designer orders: validation and server-side price. Keep in sync with web/lib/designer-model.js (npm run check compares them).
import { z } from 'zod';

const BASE = 30;
const MAT = { // body, sleeve, raglan sleeve
  'Melton Wool': [70, 50, 60], 'Cowhide Leather': [240, 100, 130], 'Sheep Leather': [280, 240, 260],
  'Faux Leather': [180, 80, 100], 'Cotton Fleece': [50, 50, 60], 'Polyester Satin': [50, 50, 60],
  'Cotton Twill': [50, 50, 60], Softshell: [60, 60, 60], Nylon: [60, 60, 60],
};
const WOOL_SLEEVES = ['Melton Wool', 'Faux Leather', 'Cowhide Leather', 'Sheep Leather'];
const PICK = {
  collar: { 'Classic Standup Collar': 0, 'Overlap Standup Collar': 0, 'Pro (Shirt) Collar': 40, Hood: 70, 'Zippered Hood': 90, 'Classic Band Collar': 15, 'Band Collar': 40, 'Band Collar with Stripe': 50 },
  pockets: { 'Slash Pockets': 0, 'Flap Pockets': 20, 'Snap Pockets': 20, 'Straight Pockets': 20, 'Welt Pockets': 20, 'Zipper Pockets': 20 },
  knit: { 'Plain Knit': 0, 'Single Line Knit': 0, 'Single Line with Border Knit': 0, 'Two Lines Knit': 0, 'Two Lines with Border Knit': 0 },
  cuff: { 'Classic Knit Cuff': 0, 'Pro Cuff': 40 },
  closure: { Button: 0, Zipper: 20 },
  lining: { Quilted: 0, 'Polyester Satin': 60, Cotton: 0 },
  inserts: { None: 0, Single: 30, Double: 30 },
};
const ADD = { flap: 50, zipout: 0, chestPocket: 40, pocketPiping: 40, shoulderPiping: 30, sleeveStripe: 60 };
const PLACES = {
  front_center: 90, left_chest: 50, right_chest: 50, left_pocket: 40, right_pocket: 40,
  left_sleeve: 40, right_sleeve: 40, back_top: 50, back_middle: 90, back_bottom: 50,
};
const SIZES = [ // name, chest, back length, price
  ['XXS', 18, 23, 0], ['XS', 20, 24, 0], ['S', 22, 25, 0], ['M', 24, 26.5, 0], ['M/Tall', 24, 28, 20],
  ['L', 26, 27.5, 30], ['L/Tall', 26, 29, 40], ['XL', 28, 28.5, 50], ['XL/Tall', 28, 30, 60],
  ['2XL', 30, 29.5, 70], ['2XL/Tall', 30, 31, 80], ['3XL', 32, 30.5, 120], ['4XL', 34, 31.5, 140],
  ['5XL', 36, 32.5, 160], ['6XL', 38, 33.5, 180],
];

const keys = (o) => z.enum(Object.keys(o));
const text = (max) => z.string().trim().min(1).max(max);
const hex = z.string().regex(/^#[0-9a-f]{6}$/);
const scale = z.number().min(40).max(170);
const font = z.string().max(40), look = z.string().max(20);
// moved from the placement's centre (cm, degrees) and its layer; designs saved before the 3D jacket have neither
const where = { at: z.object({ x: z.number().min(-20).max(20), y: z.number().min(-20).max(20), r: z.number().min(-180).max(180) }).optional(), z: z.number().int().min(0).max(99).optional() };
const Placement = z.discriminatedUnion('mode', [
  z.object({ mode: z.literal('name'), ...where, name: z.object({ text: text(22), font, fill: hex, stroke: hex, appearance: look, scale, outline: z.number().min(0).max(200).optional() }) }),
  z.object({ mode: z.literal('letters'), ...where, letters: z.object({ text: text(3), font, treatment: look, appearance: look, fill: hex, border: hex, outer: hex, scale }) }),
  z.object({ mode: z.literal('symbol'), ...where, symbol: z.object({ type: look, id: look, c1: hex, c2: hex, c3: hex, t1: z.string().max(14), t2: z.string().max(4), scale: scale.optional() }) }),
  z.object({ mode: z.literal('upload'), ...where, upload: z.object({ art: z.literal(true), bg: z.boolean(), scale, file: z.number().int().min(0).max(19).optional() }) }),
]);

export const Artwork = z.string().max(700_000).regex(/^data:image\/png;base64,iVBORw0KGgo[\w+/=]+$/); // a PNG, nothing else

export const DesignerItem = z.object({
  name: z.string().max(200),
  body: keys(MAT), sleeves: keys(MAT), sleeveStyle: z.enum(['Set-In', 'Raglan']),
  ...Object.fromEntries(Object.entries(PICK).map(([k, o]) => [k, keys(o)])),
  ...Object.fromEntries(Object.keys(ADD).map((k) => [k, z.boolean()])),
  split: z.boolean().optional(), sleeveR: keys(MAT).optional(),
  trim: z.object({ collar: z.enum(['knit', 'body', 'sleeves']), cuffs: z.enum(['knit', 'body', 'sleeves']), band: z.enum(['knit', 'body', 'sleeves']), pockets: z.enum(['sleeves', 'body']) }).optional(),
  c: z.record(z.string().max(20), hex),
  d: z.object(Object.fromEntries(Object.keys(PLACES).map((k) => [k, Placement.optional()]))),
  size: z.enum(['Custom', ...SIZES.map(([n]) => n)]),
  unit: z.enum(['in', 'cm']),
  custom: z.object({ chest: z.number().min(15).max(47), sleeve: z.number().min(19).max(37), across: z.number().min(13).max(33), half: z.number().min(4).max(11), back: z.number().min(19).max(41) }),
  note: z.string().max(600),
}).refine((s) => [s.sleeves, s.split ? s.sleeveR : s.sleeves].every((m) => (s.body === 'Melton Wool' ? WOOL_SLEEVES.includes(m) : m === s.body)), 'Sleeves do not match the body')
  .refine((s) => !(s.flap && s.body === 'Polyester Satin'), 'Flap is not available on satin');

function sizePrice(s) {
  if (s.size !== 'Custom') return SIZES.find(([n]) => n === s.size)[3];
  const { chest, back } = s.custom, fit = SIZES.find(([, c, b]) => c >= chest && b >= back);
  if (fit) return fit[3];
  const [, c, b, p] = SIZES[SIZES.length - 1];
  return p + Math.ceil(Math.max(chest - c, back - b));
}
const sleeve = (s, mat) => MAT[mat][s.sleeveStyle === 'Raglan' ? 2 : 1];
export const designerPrice = (s) =>
  BASE + MAT[s.body][0] + (sleeve(s, s.sleeves) + sleeve(s, s.split ? s.sleeveR : s.sleeves)) / 2 + // two different sleeves: half of each pair
  Object.keys(PICK).reduce((a, k) => a + PICK[k][s[k]], 0) +
  Object.keys(ADD).reduce((a, k) => a + (s[k] ? ADD[k] : 0), 0) +
  Object.keys(PLACES).reduce((a, k) => a + (s.d[k] ? PLACES[k] : 0), 0) + sizePrice(s);
