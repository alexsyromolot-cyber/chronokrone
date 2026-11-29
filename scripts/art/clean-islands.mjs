// Entfernt kleine, freistehende Pixelinseln (Reste vom Ausschneiden), die nicht mit dem Hauptmotiv verbunden sind.
// Aufruf: node scripts/art/clean-islands.mjs <bild.png> [maxPixel=40]   (überschreibt die Datei)
import fs from 'node:fs';
import { PNG } from 'pngjs';
const [, , f, maxArg = '40'] = process.argv;
const p = PNG.sync.read(fs.readFileSync(f)); const W = p.width, H = p.height, d = p.data;
const lab = new Int32Array(W * H).fill(-1); const comps = [];
for (let s = 0; s < W * H; s++) {
  if (lab[s] >= 0 || !d[s * 4 + 3]) continue;
  const st = [s], px = []; lab[s] = comps.length;
  while (st.length) { const i = st.pop(); px.push(i); const x = i % W, y = (i / W) | 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const nx = x + dx, ny = y + dy, j = ny * W + nx;
      if (nx < 0 || ny < 0 || nx >= W || ny >= H || lab[j] >= 0 || !d[j * 4 + 3]) continue; lab[j] = comps.length; st.push(j); } }
  comps.push(px);
}
let rm = 0; for (const c of comps) if (c.length <= Number(maxArg)) { for (const i of c) d[i * 4 + 3] = 0; rm += c.length; }
fs.writeFileSync(f, PNG.sync.write(p));
if (rm) console.log(f, rm, 'Pixel entfernt');
