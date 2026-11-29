// Zeichnet eine isometrische Boden-Raute für den Bauplatz komplett im Code (keine KI):
// Wintergras in mehreren Tönen, Schneeflecken, Büschel, Steinchen, Halme – und ringsum ein schmaler
// Erdweg mit Schneeresten. Gleicher Seed = gleiche Kachel (deterministisch), andere Seeds = Varianten.
// Größe: Raute TW × TW/2 (Standard 224 × 112) plus SIDE px Erdkante unten (für den Rand des Bauplatzes).
// Aufruf: node scripts/art/make-tile.mjs <aus.png> [seed=1] [TW=224] [weg=12] [side=10]
import fs from 'node:fs';
import { PNG } from 'pngjs';

const [, , outF, seedArg = '1', twArg = '224', pathArg = '12', sideArg = '10'] = process.argv;
const TW = Number(twArg), TH = TW / 2, PATH = Number(pathArg), SIDE = Number(sideArg);
const W = TW, H = TH + SIDE;

// Kleiner deterministischer Zufallsgenerator (mulberry32), damit Varianten reproduzierbar sind.
let s = Number(seedArg) * 0x9e3779b9;
const rnd = () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// Glatter Wertrausch-Generator für Flecken (Schnee, hellere Grasinseln).
function makeNoise(cell) {
  const g = new Map();
  const at = (i, j) => { const k = i + ',' + j; if (!g.has(k)) g.set(k, rnd()); return g.get(k); };
  const sm = (t) => t * t * (3 - 2 * t);
  return (x, y) => {
    const i = Math.floor(x / cell), j = Math.floor(y / cell), fx = sm(x / cell - i), fy = sm(y / cell - j);
    const a = at(i, j), b = at(i + 1, j), c = at(i, j + 1), d = at(i + 1, j + 1);
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
  };
}
const snowN = makeNoise(14), tintN = makeNoise(9), fineN = makeNoise(3);

// Palette passend zu Gebäuden/Figuren (gedämpftes Wintergrün, warme Erde, kühler Schnee).
const C = {
  g0: [50, 66, 44], g1: [62, 80, 50], g2: [76, 94, 56], g3: [92, 108, 64], g4: [110, 122, 74],
  snow0: [150, 164, 182], snow1: [196, 208, 222], snow2: [226, 234, 242],
  dirt0: [78, 58, 42], dirt1: [98, 74, 52], dirt2: [120, 92, 64],
  stone0: [70, 72, 78], stone1: [112, 114, 120], stone2: [150, 152, 158],
  straw: [176, 146, 90], straw2: [138, 110, 64],
  edge: [34, 40, 30], side0: [74, 52, 36], side1: [56, 38, 26],
};
// STYLE=preset: heller, frostiger Look der Preset-Graskachel (Farben direkt aus ihr ausgelesen)
// und ein Weg mit Schneerand und zwei Fahrspuren statt eines einfachen Erdstreifens.
const PRESET = process.env.STYLE === 'preset';
if (PRESET)
  Object.assign(C, {
    g0: [107, 118, 100], g1: [117, 132, 111], g2: [130, 141, 112], g3: [136, 147, 116], g4: [147, 158, 127],
    snow0: [189, 208, 215], snow1: [222, 235, 243], snow2: [251, 252, 252],
    dirt0: [84, 60, 48], dirt1: [121, 87, 64], dirt2: [146, 116, 91],
    frost: [187, 197, 192], edge: [24, 22, 20], side0: [130, 96, 72], side1: [106, 75, 56],
  });

const out = new PNG({ width: W, height: H });
const put = (x, y, c) => { if (x < 0 || y < 0 || x >= W || y >= H) return; const i = (y * W + x) * 4; out.data[i] = c[0]; out.data[i + 1] = c[1]; out.data[i + 2] = c[2]; out.data[i + 3] = 255; };
const get = (x, y) => { const i = (y * W + x) * 4; return out.data[i + 3] ? [out.data[i], out.data[i + 1], out.data[i + 2]] : null; };

// Abstand eines Punkts zur Rautenkante in Pixeln entlang x (0 = Kante).
const halfAt = (y) => (y < TH / 2 ? (y + 0.5) * 2 : (TH - y - 0.5) * 2);
const inside = (x, y) => y >= 0 && y < TH && Math.abs(x + 0.5 - TW / 2) < halfAt(y);
const edgeDist = (x, y) => halfAt(y) - Math.abs(x + 0.5 - TW / 2);

// 1. Fläche: Gras mit Tonwechseln, Schnee nach Rauschen, Weg am Rand.
for (let y = 0; y < TH; y++)
  for (let x = 0; x < TW; x++) {
    if (!inside(x, y)) continue;
    const d = edgeDist(x, y) / 2; // /2: Kante verläuft 2:1, so wird der Weg überall gleich „breit“
    const n = tintN(x, y * 2) * 0.7 + fineN(x, y * 2) * 0.3;
    // Dither: im Schachbrett leicht verschoben, damit die Fläche wie gepixelt statt glatt wirkt
    const dn = n + ((x + y) % 2 ? 0.06 : -0.06);
    let c = dn < 0.3 ? C.g0 : dn < 0.46 ? C.g1 : dn < 0.62 ? C.g2 : dn < 0.78 ? C.g3 : C.g4;
    const sn = snowN(x, y * 2), snBelow = snowN(x, (y + 2) * 2);
    const ST = PRESET ? 0.73 : 0.76;
    if (sn > ST) c = snBelow <= ST ? C.snow0 : sn > 0.83 ? C.snow2 : C.snow1; // unterer Rand = Schatten
    if (PRESET && d < PATH / 2 + 3) {
      // Preset-Weg von außen nach innen: Schneerand, Erde mit zwei dunklen Fahrspuren, Schneerand
      const band = d; // 0 … PATH/2+3
      const o = PATH / 2 + 3;
      if (band < 1.5) c = sn > 0.5 ? C.snow2 : C.snow1;
      else if (band > o - 1.5) c = (x + y) % 3 ? C.snow1 : C.snow0;
      else {
        const mid = (o) / 2, rel = band - mid;
        c = Math.abs(Math.abs(rel) - 1.4) < 0.5 ? C.dirt0 : fineN(x * 2, y * 4) < 0.5 ? C.dirt1 : C.dirt2;
        if (rnd() < 0.05) c = C.snow2;
      }
    } else if (!PRESET && d < PATH / 2) {
      // Weg: Erde in drei Tönen, dazwischen Schneereste und kleine Kiesel
      const p = fineN(x * 1.7, y * 3.1);
      c = p < 0.35 ? C.dirt0 : p < 0.7 ? C.dirt1 : C.dirt2;
      if (rnd() < 0.035) c = C.snow1;
      if (rnd() < 0.02) c = C.stone1;
    } else if (!PRESET && d < PATH / 2 + 1) c = C.edge; // dunkle Kante zwischen Weg und Grundstück
    put(x, y, c);
  }

// 2. Kleinkram auf dem Grundstück: Grasbüschel, Steinchen, trockene Halme (nur auf Gras, nicht im Schnee).
const onGrass = (x, y) => {
  if (!inside(x, y) || edgeDist(x, y) / 2 < PATH / 2 + 4) return false;
  const c = get(x, y);
  return c && c[1] > c[0] && c[1] > c[2];
};
// Büschel: 5 px hoch, dunkle Basis, helle Spitzen – wie die Grasbüschel in den Gebäudebildern
const tuft = (x, y) => { [[0, 0], [-1, 0], [1, 0], [-1, -1], [1, -1], [0, -1], [-2, -2], [0, -2], [2, -2], [-2, -3], [1, -3], [-3, -4], [2, -4]].forEach(([dx, dy], k) => put(x + dx, y + dy, k < 3 ? C.g0 : k < 6 ? C.g2 : k < 9 ? (PRESET ? C.frost : C.g3) : (PRESET ? C.snow1 : C.g4))); };
const stone = (x, y) => {
  for (let dy = -2; dy <= 0; dy++) for (let dx = -2; dx <= 2; dx++) if (Math.abs(dx) + Math.abs(dy) < 3) put(x + dx, y + dy, dy === 0 || dx === 2 ? C.stone0 : C.stone1);
  put(x - 1, y - 2, C.stone2); put(x, y - 2, C.stone2); put(x - 2, y + 1, C.edge); put(x - 1, y + 1, C.edge); put(x, y + 1, C.edge);
};
const straw = (x, y) => { for (let k = 0; k < 4; k++) put(x + (k > 2 ? 1 : 0), y - k, k % 2 ? C.straw : C.straw2); put(x + 1, y - 2, C.straw); };
for (let k = 0; k < 110; k++) { const x = Math.floor(rnd() * TW), y = Math.floor(rnd() * TH); if (onGrass(x, y)) tuft(x, y); }
for (let k = 0; k < 16; k++) { const x = Math.floor(rnd() * TW), y = Math.floor(rnd() * TH); if (onGrass(x, y)) stone(x, y); }
for (let k = 0; k < 22; k++) { const x = Math.floor(rnd() * TW), y = Math.floor(rnd() * TH); if (onGrass(x, y)) straw(x, y); }

// 3. Erdkante unten (sichtbar am Rand des Bauplatzes) und dunkler Außenumriss.
for (let x = 0; x < TW; x++) {
  let yb = -1;
  for (let y = TH - 1; y >= 0; y--) if (inside(x, y)) { yb = y; break; }
  if (yb < TH / 2) continue;
  for (let k = 1; k <= SIDE; k++) put(x, yb + k, k === SIDE ? C.edge : x < TW / 2 ? C.side0 : C.side1);
}
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  if (!get(x, y)) continue;
  const n = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => x + dx < 0 || y + dy < 0 || x + dx >= W || y + dy >= H || !get(x + dx, y + dy));
  if (n) put(x, y, C.edge);
}
fs.writeFileSync(outF, PNG.sync.write(out));
console.log(`${outF} ${W}×${H} (Seed ${seedArg})`);
