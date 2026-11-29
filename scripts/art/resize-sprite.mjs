// Ändert die Größe eines fertigen Pixelart-Sprites, ohne dass es weich wird:
// erst nearest-neighbor ×8 hochrechnen, dann mit pixelate.mjs (Modus „scharf“: häufigste Farbe je Block)
// auf die Zielbreite bringen. Funktioniert für Vergrößern und Verkleinern.
// Aufruf: node scripts/art/resize-sprite.mjs <ein.png> <aus.png> <zielbreite> [farben=40]
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { PNG } from 'pngjs';
const [, , inF, outF, wArg, kArg = '40'] = process.argv;
const s = PNG.sync.read(fs.readFileSync(inF));
const Z = 8, o = new PNG({ width: s.width * Z, height: s.height * Z });
for (let y = 0; y < o.height; y++) for (let x = 0; x < o.width; x++) {
  const si = (((y / Z) | 0) * s.width + ((x / Z) | 0)) * 4;
  s.data.copy(o.data, (y * o.width + x) * 4, si, si + 4);
}
const tmp = path.join(os.tmpdir(), `resize-${process.pid}.png`);
fs.writeFileSync(tmp, PNG.sync.write(o));
execFileSync('node', ['scripts/art/pixelate.mjs', tmp, outF, wArg, kArg, 'scharf'], { stdio: 'inherit' });
fs.unlinkSync(tmp);
