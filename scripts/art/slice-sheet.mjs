// Schneidet ein Icon-Blatt (mehrere Icons auf transparentem Grund) in Einzelbilder.
// Vorgehen: sichtbare Pixel (Alpha > 128) zu zusammenhängenden Flächen gruppieren – kleine Lücken bis
// MERGE px gelten als zusammenhängend, damit z. B. Funken oder Federn beim Icon bleiben. Winzige Flächen
// (< MIN Pixel) werden verworfen. Danach in Lesereihenfolge sortieren (Zeilen, dann Spalten) und mit den
// übergebenen Namen speichern.
// Aufruf: node scripts/art/slice-sheet.mjs <blatt.png> <zielordner> name1,name2,... [merge=6] [min=400]
// Rastermodus: als 4. Argument z. B. 'grid=4x3' – dann wird jede Rasterzelle als ein Icon genommen
// (sicher, wenn Funken, Striche oder Schrauben vom Hauptmotiv getrennt liegen).
import fs from 'node:fs';
import { PNG } from 'pngjs';

const [, , inF, outDir, namesArg, mergeArg = '6', minArg = '400'] = process.argv;
const names = namesArg.split(',');
const GRID = /^grid=([0-9]+)x([0-9]+)$/.exec(mergeArg);
const MERGE = GRID ? 6 : Number(mergeArg), MIN = Number(minArg);
const src = PNG.sync.read(fs.readFileSync(inF));
const { width: W, height: H, data: D } = src;
const solid = (x, y) => D[(y * W + x) * 4 + 3] > 128;

if (GRID) {
  const cols = Number(GRID[1]), rows = Number(GRID[2]), cw = W / cols, ch = H / rows;
  fs.mkdirSync(outDir, { recursive: true });
  let k = 0;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++, k++) {
    let x0 = W, y0 = H, x1 = -1, y1 = -1;
    for (let y = Math.floor(r * ch); y < Math.floor((r + 1) * ch); y++) for (let x = Math.floor(c * cw); x < Math.floor((c + 1) * cw); x++)
      if (solid(x, y)) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    if (x1 < 0 || !names[k]) continue;
    const P = 4, bx = Math.max(0, x0 - P), by = Math.max(0, y0 - P), w = Math.min(W, x1 + P + 1) - bx, h = Math.min(H, y1 + P + 1) - by;
    const out = new PNG({ width: w, height: h });
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const si = ((by + y) * W + bx + x) * 4;
      const inCell = bx + x >= c * cw && bx + x < (c + 1) * cw && by + y >= r * ch && by + y < (r + 1) * ch;
      if (!inCell || D[si + 3] <= 128) continue;
      const di = (y * w + x) * 4; D.copy(out.data, di, si, si + 4); out.data[di + 3] = 255;
    }
    fs.writeFileSync(`${outDir}/${names[k]}.png`, PNG.sync.write(out));
  }
  console.log(`Rastermodus ${cols}×${rows}: ${Math.min(k, names.length)} Icons`);
  process.exit(0);
}
// Flächen per Flutfüllung; Nachbarschaft = Quadrat mit Radius MERGE (überbrückt kleine Lücken)
const lab = new Int32Array(W * H).fill(-1);
const boxes = [];
for (let s = 0; s < W * H; s++) {
  if (lab[s] >= 0 || !solid(s % W, (s / W) | 0)) continue;
  const id = boxes.length, st = [s];
  lab[s] = id;
  let x0 = W, y0 = H, x1 = 0, y1 = 0, n = 0;
  while (st.length) {
    const i = st.pop(), x = i % W, y = (i / W) | 0;
    n++; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    for (let dy = -MERGE; dy <= MERGE; dy++) for (let dx = -MERGE; dx <= MERGE; dx++) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
      const j = ny * W + nx;
      if (lab[j] < 0 && solid(nx, ny)) { lab[j] = id; st.push(j); }
    }
  }
  boxes.push({ id, x0, y0, x1, y1, n });
}
const icons = boxes.filter((b) => b.n >= MIN);
// Lesereihenfolge: nach Mittelpunkt-y in Zeilen bündeln (Toleranz = halbe mittlere Höhe), dann nach x
const avgH = icons.reduce((s, b) => s + (b.y1 - b.y0), 0) / icons.length;
icons.sort((a, b) => ((a.y0 + a.y1) / 2 - (b.y0 + b.y1) / 2));
const rows = [];
for (const b of icons) {
  const cy = (b.y0 + b.y1) / 2;
  const row = rows.find((r) => Math.abs(r.cy - cy) < avgH / 2);
  if (row) row.items.push(b); else rows.push({ cy, items: [b] });
}
const ordered = rows.sort((a, b) => a.cy - b.cy).flatMap((r) => r.items.sort((a, b) => a.x0 - b.x0));
fs.mkdirSync(outDir, { recursive: true });
ordered.forEach((b, k) => {
  const name = names[k] ?? `extra_${k}`;
  const P = 4, x0 = Math.max(0, b.x0 - P), y0 = Math.max(0, b.y0 - P);
  const w = Math.min(W, b.x1 + P + 1) - x0, h = Math.min(H, b.y1 + P + 1) - y0;
  const out = new PNG({ width: w, height: h });
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const si = ((y0 + y) * W + x0 + x) * 4, di = (y * w + x) * 4;
    // nur Pixel dieser Fläche übernehmen (Nachbar-Icons, die in den Rahmen ragen, bleiben draußen)
    if (lab[(y0 + y) * W + x0 + x] !== b.id || D[si + 3] <= 128) continue;
    D.copy(out.data, di, si, si + 4);
    out.data[di + 3] = 255; // harte Kante statt Halbtransparenz
  }
  fs.writeFileSync(`${outDir}/${name}.png`, PNG.sync.write(out));
});
console.log(`${ordered.length} Icons ausgeschnitten (${names.length} Namen erwartet)`);
