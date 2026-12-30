// Which meshes a design shows, and what each one is made of. Mesh names come from 3d/build_jacket.py and 3d/options.py.
import { KNIT_BANDS, shade, lum, trimColor, trimMaterial, sleeveOf } from '../designer-model';

const stitch = (hex) => shade(hex, lum(hex) > 0.55 ? -38 : 34);

export function jacketParts(s, inside = false) {
  const c = s.c, out = [], rag = s.sleeveStyle === 'Raglan', zip = s.closure === 'Zipper' && !s.flap;
  const add = (group, names, surface, color, extra) => names.split(' ').forEach((name) => out.push({ group, name, surface, color, ...extra }));
  const thread = (group, names, on) => add(group, names, 'Cord', stitch(on));
  const L = sleeveOf(s, 'L'), R = sleeveOf(s, 'R'), main = { ao: true };
  const ribs = KNIT_BANDS[s.knit].map(([a, b, t]) => [a, b, t === 'l' ? c.knitLines : c.knitBorder]);
  const rib = (group, names, part) => { const m = trimMaterial(s, part); add(group, names, m, trimColor(s, part), { banded: true, bands: m === 'Ribbed Knit' ? ribs : [], ao: group === 'jacket' }); };

  // body
  if (rag) {
    add('raglan', zip ? 'raglan_zip_front_L raglan_zip_front_R raglan_back' : 'raglan_front_L raglan_front_R raglan_back', s.body, c.body, main);
    add('raglan', 'raglan_yoke_front_L raglan_yoke_back_L', L.mat, L.color, main);
    add('raglan', 'raglan_yoke_front_R raglan_yoke_back_R', R.mat, R.color, main);
    thread('raglan', 'raglan_stitching_L raglan_stitching_R', c.body);
  } else {
    add(zip ? 'zip' : 'jacket', zip ? 'zip_body_front_L zip_body_front_R' : 'body_front_L body_front_R', s.body, c.body, main);
    add('jacket', 'body_back', s.body, c.body, main);
    thread('jacket', 'stitching_front_L stitching_front_R stitching_back', c.body);
  }
  thread('jacket', 'stitching_hem', c.body);
  add('jacket', 'sleeve_L', L.mat, L.color, main);
  add('jacket', 'sleeve_R', R.mat, R.color, main);
  thread('jacket', 'stitching_sleeve_L', L.color);
  thread('jacket', 'stitching_sleeve_R', R.color);
  add('jacket', 'lining_front_L lining_front_R lining_back lining_sleeve_L lining_sleeve_R', s.lining, c.lining, main);

  // closure
  rib(zip ? 'zip' : 'jacket', zip ? 'zip_waistband' : 'waistband', 'band');
  if (zip) {
    add('zip', 'zip_teeth', 'Metal', c.zip);
    add('zip', 'zip_tape', 'Cord', shade(c.body, -38));
    thread('zip', 'zip_stitching_L zip_stitching_R', c.body);
  } else if (s.flap) {
    add('flap', 'flap_front', s.body, c.body);
    add('flap', 'flap_buttons', 'Snap', c.buttons);
    thread('flap', 'flap_stitching', c.body);
  } else {
    add('jacket', 'buttons', 'Snap', c.buttons);
    thread('jacket', 'stitching_placket', c.body);
  }

  // cuffs
  rib('jacket', 'cuff_L cuff_R', 'cuffs');
  if (s.cuff === 'Pro Cuff') {
    add('trims', 'cuff_pro_L', L.mat, L.color);
    add('trims', 'cuff_pro_R', R.mat, R.color);
    thread('trims', 'cuff_pro_stitching_L', L.color);
    thread('trims', 'cuff_pro_stitching_R', R.color);
  }

  // collar
  if (s.collar === 'Classic Standup Collar') rib('jacket', 'collar_standup', 'collar');
  else if (s.collar === 'Overlap Standup Collar') { rib('collars', 'collar_overlap', 'collar'); add('collars', 'collar_overlap_button', 'Snap', c.buttons); }
  else if (s.collar === 'Classic Band Collar') rib('collars', 'collar_band', 'collar');
  else if (/^Band/.test(s.collar)) add('collars', 'collar_band', s.body, c.bandBase, { banded: true, bands: /Stripe/.test(s.collar) ? [[0.4, 0.6, c.bandStripe]] : [] });
  else if (/Hood/.test(s.collar)) {
    add('hood', 'hood_out', s.body, c.hoodOut);
    add('hood', 'hood_in', 'Cotton Fleece', c.hoodIn);
    add('hood', 'hood_cords', 'Cord', c.hoodIn);
    thread('hood', 'hood_stitching', c.hoodOut);
    if (s.collar === 'Zippered Hood') add('hood', 'hood_zip', 'Metal', c.zip);
  } else {
    add('shirt-collar', 'collar_shirt_out', s.sleeves, c.collarOut);
    add('shirt-collar', 'collar_shirt_in', s.body, c.collarIn);
    thread('shirt-collar', 'collar_shirt_stitching', c.collarOut);
  }

  // pockets
  const pm = trimMaterial(s, 'pockets'), both = (n) => `${n}_L ${n}_R`;
  const slant = s.pockets === 'Slash Pockets' || s.pockets === 'Zipper Pockets', flapped = s.pockets === 'Flap Pockets' || s.pockets === 'Snap Pockets';
  if (s.pockets === 'Slash Pockets') { add('jacket', both('pocket_slash'), pm, c.pockets, main); thread('jacket', both('stitching_pocket_slash'), c.body); }
  else if (s.pockets === 'Zipper Pockets') { add('pockets', both('pocket_zip'), 'Metal', c.zip); add('pockets', both('pocket_zip_lips'), pm, c.pockets); }
  else if (flapped) { const n = s.pockets === 'Flap Pockets' ? 'flap' : 'snap'; add('pockets', both('pocket_' + n), pm, c.pockets); add('pockets', both(`pocket_${n}_button`), 'Snap', c.buttons); }
  else { add('pockets', both(s.pockets === 'Welt Pockets' ? 'pocket_welt' : 'pocket_straight'), pm, c.pockets); thread('pockets', both('pocket_stitching_flat'), c.body); }
  if (s.chestPocket) { add('pockets', 'pocket_chest', pm, c.pockets); thread('pockets', 'pocket_chest_stitching', c.body); }
  if (s.pocketPiping) {
    add('pockets', both('piping_pocket_' + (slant ? 'slant' : flapped ? 'flapped' : 'flat')), 'Cord', c.piping);
    if (s.chestPocket) add('pockets', 'piping_pocket_chest', 'Cord', c.piping);
  }

  // shoulders and sleeves
  if (s.inserts !== 'None') add('trims', 'inserts_' + s.inserts.toLowerCase(), s.sleeves, c.inserts);
  if (s.shoulderPiping) add(rag ? 'raglan' : 'trims', rag ? both('piping_raglan') : 'piping_shoulder', 'Cord', c.piping);
  if (s.sleeveStripe) { add('trims', 'sleeve_stripe_L', L.mat, c.stripe); add('trims', 'sleeve_stripe_R', R.mat, c.stripe); }

  return inside ? out.filter((p) => !/front|^button|placket|pocket|flap|cords|zip_t|zip_s|shirt_out|hem|shoulder|inserts/.test(p.name)) : out;
}
export const partGroups = (s) => [...new Set(jacketParts(s).map((p) => p.group))];
