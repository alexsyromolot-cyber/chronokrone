// Stufen 0/1 aus einem Stufen-Blatt (links Stufe 0, rechts Stufe 1) ausschneiden und scharf auf das Pixelraster
// der fertigen Stufe 2 bringen: Stufe 0 höchstens 60 %, Stufe 1 höchstens 80 % von Stufe 2 – in Breite UND Höhe
// (sonst wird z. B. ein schmaler halber Turm höher als der fertige Turm).
// Aufruf: node scripts/art/make-stages.mjs <gebäude> [faktor0=0.6] [faktor1=0.8]
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { PNG } from 'pngjs';
const [, , id, f0 = '0.6', f1 = '0.8'] = process.argv;
const S = 'art-probe/buildings/stufen'; // Arbeitsordner mit den Stufen-Blättern (nicht im Repo)
const s2 = PNG.sync.read(fs.readFileSync(`art/buildings/${id}.png`));
const vis = (p) => { let x0 = p.width, x1 = 0, y0 = p.height, y1 = 0;
  for (let y = 0; y < p.height; y++) for (let x = 0; x < p.width; x++) if (p.data[(y * p.width + x) * 4 + 3] > 128) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  return [x1 - x0 + 1, y1 - y0 + 1]; };
const [w2, h2] = vis(s2);
execFileSync('node', ['scripts/art/slice-sheet.mjs', `${S}/${id}-blatt.png`, `${S}/raw`, `${id}_0,${id}_1`, 'grid=2x1']);
const out = [];
for (const [st, f] of [[0, Number(f0)], [1, Number(f1)]]) {
  const [w, h] = vis(PNG.sync.read(fs.readFileSync(`${S}/raw/${id}_${st}.png`)));
  const tw = Math.round(Math.min(w2 * f, (w * h2 * f) / h)); // Breite so, dass auch die Höhe ≤ f · Höhe(Stufe 2)
  execFileSync('node', ['scripts/art/pixelate.mjs', `${S}/raw/${id}_${st}.png`, `${S}/${id}_${st}.png`, String(tw), '36', 'scharf']);
  out.push(tw);
}
console.log(id, 'Stufe 2', w2 + '×' + h2, '→ Breiten', out.join(' / '));
