/**
 * `npm run art` – baut aus den abgenommenen Quellgrafiken in `art/` (SpriteCook, siehe ASSETS.md)
 * die schlanken Spieldateien in `src/assets/`. Deterministisch: gleiche Quellen → gleiche Dateien.
 *
 *   src/assets/sprites/figures-hd.png/.json  Figuren-Atlas (PixiJS-Format wie figures.json).
 *        Es gibt bisher nur Standbilder: jede Animation (idle/walk/attack/hit) zeigt dasselbe Bild,
 *        die Bewegung macht der Code (battle-scene.ts). Echte Animationen ersetzen später nur den Atlas.
 *   src/assets/battle/   Kulisse in Schlachtfeld-Auflösung (640×360 = Logik 320×180 ×2), Mauer.
 *   src/assets/scenes/   Burgtor und Panorama für die Übergänge (960×540).
 *   src/assets/iso-hd/   Gebäude (3 Stufen), Boden-Rauten und Gelände für den Bauplatz.
 *   src/assets/ui-hd/    Rahmen, Knöpfe und Icons der Oberfläche (verkleinert).
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import pngjs from 'pngjs';

const { PNG } = pngjs;
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const A = (p) => path.join(root, 'art', p);
const OUT = (p) => path.join(root, 'src/assets', p);
const read = (f) => PNG.sync.read(fs.readFileSync(f));
const write = (f, png) => {
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, PNG.sync.write(png, { colorType: 6 }));
};

/** Flächenmittelnd verkleinern (für gemalte Bilder wie Kulisse und Rahmen). */
export function boxScale(src, w, h) {
  const out = new PNG({ width: w, height: h });
  const fx = src.width / w, fy = src.height / h;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let r = 0, g = 0, b = 0, a = 0, n = 0;
      for (let yy = Math.floor(y * fy); yy < Math.max(Math.floor(y * fy) + 1, Math.floor((y + 1) * fy)); yy++)
        for (let xx = Math.floor(x * fx); xx < Math.max(Math.floor(x * fx) + 1, Math.floor((x + 1) * fx)); xx++) {
          const i = (yy * src.width + xx) * 4, al = src.data[i + 3] / 255;
          r += src.data[i] * al; g += src.data[i + 1] * al; b += src.data[i + 2] * al; a += al; n++;
        }
      const o = (y * w + x) * 4;
      if (a > 0) { out.data[o] = r / a; out.data[o + 1] = g / a; out.data[o + 2] = b / a; }
      out.data[o + 3] = Math.round((a / n) * 255);
    }
  return out;
}

// ---------- Figuren-Atlas ----------
const FIGS = fs.readdirSync(A('figures')).filter((f) => f.endsWith('.png')).map((f) => f.slice(0, -4)).sort();
const ANIMS = ['idle', 'walk', 'attack', 'hit'];
{
  const imgs = FIGS.map((id) => ({ id, img: read(A(`figures/${id}.png`)) }));
  // Einfaches Regal-Packen: Reihen bis 1024 px Breite, 1 px Abstand gegen Ausbluten.
  const W = 1024; let x = 0, y = 0, rowH = 0; const rects = {};
  for (const { id, img } of imgs) {
    if (x + img.width > W) { x = 0; y += rowH + 1; rowH = 0; }
    rects[id] = { x, y, w: img.width, h: img.height };
    x += img.width + 1; rowH = Math.max(rowH, img.height);
  }
  const sheet = new PNG({ width: W, height: y + rowH });
  for (const { id, img } of imgs) PNG.bitblt(img, sheet, 0, 0, img.width, img.height, rects[id].x, rects[id].y);
  write(OUT('sprites/figures-hd.png'), sheet);
  const frames = {}, animations = {};
  for (const id of FIGS) {
    const r = rects[id];
    const frame = { frame: { x: r.x, y: r.y, w: r.w, h: r.h }, sourceSize: { w: r.w, h: r.h }, spriteSourceSize: { x: 0, y: 0, w: r.w, h: r.h } };
    for (const anim of ANIMS) { frames[`${id}_${anim}_0`] = frame; animations[`${id}_${anim}`] = [`${id}_${anim}_0`]; }
  }
  fs.writeFileSync(OUT('sprites/figures-hd.json'), JSON.stringify({ frames, animations, meta: { image: 'figures-hd.png', size: { w: W, h: y + rowH }, scale: 1 } }));
  console.log(`figures-hd: ${FIGS.length} Figuren`);
}

// ---------- Schlachtfeld ----------
write(OUT('battle/back.png'), boxScale(read(A('battle/back.png')), 640, 360));
write(OUT('battle/ground.png'), boxScale(read(A('battle/ground.png')), 640, 360));
fs.copyFileSync(A('battle/wall.png'), OUT('battle/wall.png'));
// Übergänge
write(OUT('scenes/gate.png'), boxScale(read(A('battle/gate.png')), 960, 540));
write(OUT('scenes/panorama.png'), boxScale(read(A('battle/panorama.png')), 960, 540));
console.log('Schlachtfeld und Übergänge');

// ---------- Bauplatz ----------
{
  const dir = OUT('iso-hd');
  fs.mkdirSync(dir, { recursive: true });
  for (const f of fs.readdirSync(A('buildings')).filter((f) => f.endsWith('.png'))) fs.copyFileSync(A(`buildings/${f}`), path.join(dir, f));
  // Boden-Rauten (Preset-Look per Code) und Gelände – Skripte in scripts/art/
  const node = (...args) => execFileSync('node', args, { cwd: root, env: { ...process.env, STYLE: 'preset' } });
  for (const s of [1, 2, 3]) node('scripts/art/make-tile.mjs', path.join(dir, `tile-${s}.png`), String(s), '224', '16');
  node('scripts/art/make-terrain.mjs', 'wald', path.join(dir, 'tile-1.png'), path.join(dir, 'terrain-wald.png'), '1');
  node('scripts/art/make-terrain.mjs', 'fels', path.join(dir, 'tile-2.png'), path.join(dir, 'terrain-fels.png'), '1');
  node('scripts/art/make-terrain.mjs', 'bach', path.join(dir, 'tile-3.png'), path.join(dir, 'terrain-bach.png'), '1');
  console.log('Bauplatz: Gebäude, Rauten, Gelände');
}
