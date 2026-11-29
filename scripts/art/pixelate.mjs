// Bringt ein großes KI-Bild (z. B. 1024 px) auf das grobe Pixelraster der Figuren:
//   1. flächenmittelnd verkleinern (jeder Zielpixel = Mittel seiner Quellpixel, keine Zufallspixel),
//   2. Farben auf eine kleine Palette reduzieren (k-Means), damit es wie handgepixelt wirkt,
//   3. dunklen 1-px-Umriss an der Außenkante setzen – wie bei den Figuren.
// Aufruf: node scripts/art/pixelate.mjs <eingabe.png> <ausgabe.png> [breite=64] [farben=24] [scharf]
import fs from 'node:fs';
import { PNG } from 'pngjs';

const [, , inFile, outFile, wArg = '64', kArg = '24'] = process.argv;
const src = PNG.sync.read(fs.readFileSync(inFile));

// Nur den sichtbaren Bereich verwenden, damit die Zielbreite dem Gebäude entspricht.
let x0 = src.width, x1 = 0, y0 = src.height, y1 = 0;
for (let y = 0; y < src.height; y++)
  for (let x = 0; x < src.width; x++)
    if (src.data[(y * src.width + x) * 4 + 3] > 128) {
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    }
const W = Number(wArg), f = (x1 - x0 + 1) / W, H = Math.round((y1 - y0 + 1) / f);

// 1. Verkleinern
const px = [];
for (let y = 0; y < H; y++)
  for (let x = 0; x < W; x++) {
    let r = 0, g = 0, b = 0, a = 0, n = 0;
    for (let yy = Math.floor(y0 + y * f); yy < Math.floor(y0 + (y + 1) * f); yy++)
      for (let xx = Math.floor(x0 + x * f); xx < Math.floor(x0 + (x + 1) * f); xx++) {
        const i = (yy * src.width + xx) * 4, al = src.data[i + 3] / 255;
        r += src.data[i] * al; g += src.data[i + 1] * al; b += src.data[i + 2] * al; a += al; n++;
      }
    px.push(a / n > 0.5 ? [r / a, g / a, b / a] : null);
  }

// Modus „scharf“: Palette aus echten Originalpixeln statt aus Mittelwerten (so bleiben Glanzpunkte und
// tiefe Schatten erhalten), und jeder Zielpixel bekommt die HÄUFIGSTE Palettenfarbe seines Blocks
// statt des Durchschnitts → harte Kanten wie bei direkt gezeichneter Pixelart.
const SHARP = process.argv[6] === 'scharf';
const sample = [];
if (SHARP)
  for (let y = y0; y <= y1; y += 3)
    for (let x = x0; x <= x1; x += 3) {
      const i = (y * src.width + x) * 4;
      if (src.data[i + 3] > 128) sample.push([src.data[i], src.data[i + 1], src.data[i + 2]]);
    }

// 2. Palette per k-Means (deterministisch gestartet: gleichmäßig über die Pixel verteilt)
const opaque = SHARP ? sample : px.filter(Boolean);
const K = Math.min(Number(kArg), opaque.length);
let centers = Array.from({ length: K }, (_, i) => [...opaque[Math.floor((i * opaque.length) / K)]]);
const dist = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
const nearest = (c) => centers.reduce((best, ct, i) => (dist(c, ct) < dist(c, centers[best]) ? i : best), 0);
for (let it = 0; it < 12; it++) {
  const sum = centers.map(() => [0, 0, 0, 0]);
  for (const c of opaque) { const s = sum[nearest(c)]; s[0] += c[0]; s[1] += c[1]; s[2] += c[2]; s[3]++; }
  centers = sum.map((s, i) => (s[3] ? [s[0] / s[3], s[1] / s[3], s[2] / s[3]] : centers[i]));
}

// 3. Ausgabe mit Umriss: sichtbarer Pixel am Rand → stark abgedunkelt.
const out = new PNG({ width: W, height: H });
const at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? null : px[y * W + x]);
for (let y = 0; y < H; y++)
  for (let x = 0; x < W; x++) {
    const c = at(x, y);
    if (!c) continue;
    let col = centers[nearest(c)];
    if (SHARP) {
      // häufigste Palettenfarbe im Quellblock (jeder 2. Pixel reicht, Blöcke sind ~16×16)
      const votes = new Map();
      for (let yy = Math.floor(y0 + y * f); yy < Math.floor(y0 + (y + 1) * f); yy += 2)
        for (let xx = Math.floor(x0 + x * f); xx < Math.floor(x0 + (x + 1) * f); xx += 2) {
          const i = (yy * src.width + xx) * 4;
          if (src.data[i + 3] < 128) continue;
          const k = nearest([src.data[i], src.data[i + 1], src.data[i + 2]]);
          votes.set(k, (votes.get(k) ?? 0) + 1);
        }
      if (votes.size) col = centers[[...votes.entries()].sort((a, b) => b[1] - a[1])[0][0]];
    }
    const edge = !at(x - 1, y) || !at(x + 1, y) || !at(x, y - 1) || !at(x, y + 1);
    if (edge) col = col.map((v) => v * 0.28);
    const i = (y * W + x) * 4;
    out.data[i] = Math.round(col[0]); out.data[i + 1] = Math.round(col[1]); out.data[i + 2] = Math.round(col[2]);
    out.data[i + 3] = 255;
  }
fs.writeFileSync(outFile, PNG.sync.write(out));
console.log(`${outFile} ${W}×${H}, ${K} Farben`);
