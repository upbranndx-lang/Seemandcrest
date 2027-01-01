// Ready-made jackets for the designer's library. Each one is an ordinary design, priced like any other.
import { PRESETS, TRIM_KEY, merge } from './designer-model';

// recolours every part, also the ones that had their own colour
export function teamColors(s, P) {
  Object.assign(s.c, P, { bandBase: P.body, hoodOut: P.body, collarOut: P.sleeves, inserts: P.sleeves, stripe: P.knitLines, sleeveR: P.sleeves });
  for (const k of Object.values(TRIM_KEY)) delete s.c[k];
}
const letters = (text, fill, border, outer = fill, more) => ({ mode: 'letters', letters: { text, fill, border, outer, ...more } });
const name = (text, font, fill, stroke, more) => ({ mode: 'name', name: { text, font, fill, stroke, ...more } });
const badge = (type, id, c1, c2, c3, more) => ({ mode: 'symbol', symbol: { type, id, c1, c2, c3, ...more } });
const W = '#ffffff', NAVY = '#152347', GOLD = '#ffb81c', OLD = '#b7923e', CREAM = '#fffed0', BLACK = '#000000', RED = '#e00000';
// name, team colours (PRESETS), options, placements
export const LOOKS = [
  ['Letterman Classic', 'Royal & White', { body: 'Melton Wool', sleeves: 'Cowhide Leather', knit: 'Two Lines Knit' }, { left_chest: letters('M', W, '#1a4096', RED), back_middle: letters('27', W, '#1a4096', RED) }],
  ['Championship', 'Navy & Gold', { body: 'Melton Wool', sleeves: 'Cowhide Leather', knit: 'Two Lines with Border Knit' }, { left_chest: letters('C', GOLD, NAVY, W), right_sleeve: badge('badges', 'star', NAVY, W, NAVY), back_top: name('CHAMPIONS', 'Graduate', GOLD, NAVY, { appearance: 'Arched' }), back_middle: letters('1', GOLD, NAVY, W) }],
  ['Heritage Cream', 'Maroon & Cream', { body: 'Melton Wool', sleeves: 'Cowhide Leather', knit: 'Single Line with Border Knit', lining: 'Polyester Satin' }, { left_chest: letters('H', CREAM, '#601f2a', OLD), back_middle: name('Heritage', 'Ballpark', CREAM, OLD) }],
  ['Blackout Leather', 'Classic Black', { body: 'Cowhide Leather', sleeves: 'Cowhide Leather', knit: 'Plain Knit', closure: 'Zipper', pockets: 'Zipper Pockets' }, {}, { sleeves: BLACK, pockets: BLACK }],
  ['Satin Coach', 'Red & Black', { body: 'Polyester Satin', sleeves: 'Polyester Satin', sleeveStyle: 'Raglan', knit: 'Single Line Knit' }, { back_middle: name('Coach', 'Baseball', W, BLACK) }],
  ['Campus Hoodie', 'Grey & Navy', { body: 'Cotton Fleece', sleeves: 'Cotton Fleece', collar: 'Zippered Hood', closure: 'Zipper', knit: 'Plain Knit' }, { left_chest: letters('U', NAVY, W, NAVY) }],
  ['Forest Club', 'Forest & Gold', { body: 'Melton Wool', sleeves: 'Cowhide Leather', knit: 'Two Lines Knit', inserts: 'Single' }, { left_chest: badge('editable', 'crest', '#174633', OLD, W, { t1: 'CLUB', t2: '72' }), left_sleeve: badge('mascots', 'crown', '#174633', CREAM, W) }],
  ['Two-Tone Sleeve', 'Purple & Gold', { body: 'Melton Wool', sleeves: 'Cowhide Leather', split: true, sleeveR: 'Cowhide Leather', knit: 'Single Line Knit' }, { left_chest: letters('T', GOLD, '#3b275b', W) }, { sleeveR: W }],
];
export function lookDesign([title, team, options, d, c]) {
  const s = merge({ name: title, ...options, d });
  teamColors(s, PRESETS.find(([n]) => n === team)[1]);
  return merge({ ...s, c: { ...s.c, ...c } });
}
