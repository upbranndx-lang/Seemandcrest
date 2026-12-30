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

## Known limits

- The body and sleeves are cloth-simulated. Collars, hood, pockets and other option parts are modelled by script on top of it.
- Chest 61, sleeve 65, across back 48 and back length 67 cm come from the size chart. Neck, armhole, bicep, cuff, waistband, collar height, pocket position and snap spacing are estimates.
- Fabric textures are generated, not scanned from Seam & Crest fabric.
- One fit (size M) is shown for every size. The 1/2 zip-out lining is priced but not drawn in 3D.

## What would make it match the real jacket

1. Straight-on photos of one real jacket laid flat: front, back, both sides and inside, plus close-ups of collar, cuff, pocket and snap next to a ruler.
2. The full size M spec sheet or pattern: neck width and depth, armhole, bicep, cuff opening, waistband width and height, collar height, pocket position, size and angle, snap spacing and diameter. DXF or CLO files if they exist.
3. Flat scans of each fabric swatch, about 10 x 10 cm.
