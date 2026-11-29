/**
 * Zerlegt eine Gruppen-Animation (2×2 Figuren in einem Bild, von SpriteCook gemeinsam animiert –
 * „Gruppen-Trick“: eine Animation kostet so viel wie eine einzelne Figur) in einen Bildstreifen je Figur.
 *
 *   node scripts/art/slice-group-anim.mjs <streifen.png> <bewegung> <oben-links> <oben-rechts> <unten-links> <unten-rechts>
 *
 * Der Streifen besteht aus quadratischen Einzelbildern nebeneinander. Jedes Einzelbild wird in vier
 * gleich große Felder geteilt (die Vorlage hatte gleiche Ränder, die Figuren bleiben in ihrem Feld).
 * Ergebnis: art/anim/<figur>/<bewegung>.png, wieder quadratische Einzelbilder nebeneinander.
 */
import fs from 'node:fs';
import path from 'node:path';
import pngjs from 'pngjs';

const { PNG } = pngjs;
const [, , file, anim, ...ids] = process.argv;
if (!file || !anim || ids.length !== 4) {
  console.error('Aufruf: slice-group-anim.mjs <streifen.png> <bewegung> <4 Figuren-IDs>');
  process.exit(1);
}
const strip = PNG.sync.read(fs.readFileSync(file));
const size = strip.height;
const frames = Math.floor(strip.width / size);
const cell = Math.floor(size / 2);
ids.forEach((id, q) => {
  if (id === '-') return; // leeres Feld
  const ox = (q % 2) * cell;
  const oy = Math.floor(q / 2) * cell;
  const out = new PNG({ width: cell * frames, height: cell });
  for (let f = 0; f < frames; f++) PNG.bitblt(strip, out, f * size + ox, oy, cell, cell, f * cell, 0);
  const dir = path.join('art', 'anim', id);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, `${anim}.png`), PNG.sync.write(out));
  console.log(`${id}/${anim}.png  ${frames} Bilder à ${cell} px`);
});
