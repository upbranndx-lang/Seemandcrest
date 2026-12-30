// Rebuilds the 3D jacket and puts it in web/public/3d.  node 3d/build.mjs [--textures] [--drape] [--render]
// Needs Blender 5.3; set BLENDER if it is somewhere else.
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const sharp = createRequire(here('../web/package.json'))('sharp');
const blender = process.env.BLENDER || 'D:/blender-5.3.1/blender-5.3.1-windows-x64/blender.exe';
const args = process.argv.slice(2), run = (cmd, a, o) => execFileSync(cmd, a, { stdio: 'inherit', ...o });
if (args.includes('--textures')) run(process.execPath, [here('make-textures.mjs')]);
run(blender, ['-b', '--factory-startup', '--python-exit-code', '1', '-P', here('build_jacket.py'), '--', '--bake', ...args.filter((a) => a === '--drape')]);
for (const f of readdirSync(here('build')).filter((x) => x.endsWith('.raw.glb'))) {
  const out = here('../web/public/3d/' + f.replace('.raw', ''));
  run('npx', ['--yes', '@gltf-transform/cli@4.5.1', 'meshopt', `"${here('build/' + f)}"`, `"${out}"`, '--level', 'medium'], { shell: true });
  console.log(f, Math.round(statSync(out).size / 1024) + ' KB');
}
await sharp(here('build/jacket-ao.png')).blur(1.2).webp({ quality: 82 }).toFile(here('../web/public/3d/jacket-ao.webp'));
if (args.includes('--render')) for (let i = 0; i < 5; i++) run(blender, ['-b', here('varsity-jacket.blend'), '--python-exit-code', '1', '-P', here('build_jacket.py'), '--', '--render', String(i)]);
