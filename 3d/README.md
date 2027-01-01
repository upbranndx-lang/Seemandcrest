# Seam & Crest varsity jacket: 3D assets

Everything on the 3D designer page comes from this folder. You do not need to open Blender: the scripts drive it.

| File | What it is |
|---|---|
| `varsity-jacket.blend` | The finished Blender project, for a 3D artist to open or edit |
| `renders/` | Front, three-quarter, left, back and right renders |
| `drape.py` | Sewing pattern (size M) and the cloth simulation that gives the jacket its folds |
| `build_jacket.py` | Turns the simulated cloth into the finished core jacket, with UVs, materials and shading |
| `options.py` | Other collars, hood, zip, pockets, raglan sleeves, piping and stripes |
| `make-textures.mjs` | Draws the fabric textures |
| `make-swatches.mjs` | Makes the small cloth pictures on the material cards |
| `build.mjs` | Runs all of the above and writes the website files |
| `../web/public/3d/` | Output used by the website |

## Rebuild

Needs Blender 5.3 (`D:\blender-5.3.1\...`, path at the top of `build.mjs`) and Node.

```powershell
node 3d/build.mjs --render      # models, website files and renders
node 3d/build.mjs --drape       # also run the cloth simulation again, after a pattern change
node 3d/build.mjs --textures    # also redraw the textures
node web/lib/jacket3d/check.mjs # patches lie on the cloth in all 10 placements
```

## Meshes

`jacket.glb` (always loaded): `body_front_L/R`, `body_back`, `sleeve_L/R`, `cuff_L/R`, `waistband`, `collar_standup`, `lining_front_L/R`, `lining_back`, `lining_sleeve_L/R`, `buttons`, `pocket_slash_L/R`, and `stitching_*`. L and R are the wearer's left and right.

Loaded only when a design uses them:

| File | Meshes |
|---|---|
| `opt-collars.glb` | `collar_band`, `collar_overlap`, `collar_overlap_button` |
| `opt-shirt-collar.glb` | `collar_shirt_out`, `collar_shirt_in`, `collar_shirt_stitching` |
| `opt-hood.glb` | `hood_out`, `hood_in`, `hood_stitching`, `hood_cords`, `hood_zip` |
| `opt-zip.glb` | `zip_body_front_L/R`, `zip_waistband`, `zip_tape`, `zip_teeth`, `zip_stitching_L/R` |
| `opt-flap.glb` | `flap_front`, `flap_buttons`, `flap_stitching` |
| `opt-pockets.glb` | `pocket_flap/snap/straight/welt/zip/chest` and their stitching, buttons and piping |
| `opt-raglan.glb` | `raglan_*`, `piping_raglan_L/R` |
| `opt-trims.glb` | `inserts_single/double`, `piping_shoulder`, `sleeve_stripe_L/R`, `cuff_pro_*` |

`web/lib/jacket3d/parts.js` decides which meshes a design shows, and with which material and colour.

## UVs

One UV unit is 2 m of cloth on every mesh, so a texture has the same real-world size everywhere. The panels are laid out as flat pattern pieces; `ORIGIN` in `build_jacket.py` is copied in `web/lib/jacket3d/surface.js`. If you move a panel, change both. Knit parts and collars also carry `_BAND` (0 at the seam, 1 at the free edge), which places the stripes.

## Materials

13 texture sets, each with a colour variation map (`-c`), a normal map (`-n`) and an AO/roughness map (`-orm`), at 512 px, and at 256 px in `tex/low` for phones and weaker computers. The colour maps are neutral, so any HEX colour can be applied. `SURFACES` in `web/lib/jacket3d/materials.js` holds the real size, relief, sheen, clearcoat and anisotropy of each fabric. Names match the materials in the price list.

## Inside view and pictures

`web/lib/jacket3d/open.js` bends both fronts outwards in the vertex shader for the inside view; the meshes stay as they are. Cart, library and order pictures are photographed from the 3D jacket in the browser (`picture()` in `Jacket3D.jsx`). The eight ready designs have fixed pictures in `web/public/3d/looks/`, numbered like `LOOKS` in `web/lib/looks.js`: take new ones when a ready design changes.

## Speed

Measured 2027-01-01 with `node web/scripts/bench-designer.mjs <url> [desktop|phone]` on an i7-8665U laptop (Intel UHD 620, 8 GB), old and new production builds in turn, three runs, middle value. "Phone" is a phone-sized page on the same laptop with the processor slowed 2x, not a real phone.

| | Desktop before | Desktop after | Phone size before | Phone size after |
|---|---|---|---|---|
| Turning the jacket | 30 FPS | 60 FPS | 31 FPS | 60 FPS |
| Turning, with an extra back patch | 13 FPS | 60 FPS | 12 FPS | 60 FPS |
| Jacket visible | 7.1 s | 4.7 s | 6.5 s | 5.2 s |
| Page frozen while loading, total | 3.4 s | 2.0 s | 2.6 s | 2.1 s |
| Download | 3.1 MB | 2.6 MB | 2.8 MB | 2.3 MB |

- The jacket itself takes about 7 ms of graphics time a frame. The old page was slow because `backdrop-filter` and the moving backdrop were redrawn on every frame, so the model and shadows were not reduced.
- Nothing is drawn while the jacket is still. If frames get slow, resolution drops while it moves and returns when it stops.
- Draco: the jacket would be 312 KB instead of 410 KB (gzip), but its decoder adds 97 KB, so the first load gains nothing. Meshopt stays.
- KTX2: not built or measured. Its decoder is 241 KB (gzip), and texture memory is only 48 MB on desktop and 19 MB on phones. WebP stays.

## Known limits

- The body and sleeves are cloth-simulated. Collars, hood, pockets and other option parts are modelled by script on top of it.
- Chest 61, sleeve 65, across back 48 and back length 67 cm come from the size chart. Neck, armhole, bicep, cuff, waistband, collar height, pocket position and snap spacing are estimates.
- Fabric textures are generated, not scanned from Seam & Crest fabric.
- One fit (size M) is shown for every size. The 1/2 zip-out lining is priced but not drawn in 3D.

## What would make it match the real jacket

1. Straight-on photos of one real jacket laid flat: front, back, both sides and inside, plus close-ups of collar, cuff, pocket and snap next to a ruler.
2. The full size M spec sheet or pattern: neck width and depth, armhole, bicep, cuff opening, waistband width and height, collar height, pocket position, size and angle, snap spacing and diameter. DXF or CLO files if they exist.
3. Flat scans of each fabric swatch, about 10 x 10 cm.
