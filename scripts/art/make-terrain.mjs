// Baut Gelände-Rauten aus einer Boden-Raute (make-tile.mjs) plus Deko:
//   wald  – mehrere Tannen (Preset-Sprites), von hinten nach vorn sortiert, mit Schatten
//   fels  – Felsbrocken-Gruppen und eine kleine Tanne
//   bach  – Bach quer über die Raute (Code): Wasser mit Strömungslinien, Eisrand, Ufersteine
// Alle Deko-Teile bleiben auf dem Grundstück (nicht auf dem Weg). Ausgabe ist höher als die Raute,
// weil Bäume nach oben herausragen; die Unterkante der Raute liegt unten im Bild.
// Aufruf: node scripts/art/make-terrain.mjs <art: wald|fels|bach> <boden.png> <aus.png> [seed=1]
import fs from 'node:fs';
import { PNG } from 'pngjs';

const [, , kind, baseF, outF, seedArg = '1'] = process.argv;
const read = (p) => PNG.sync.read(fs.readFileSync(p));
const base = read(baseF);
const TW = base.width, TH = TW / 2, EXTRA = 110; // Platz nach oben für Baumkronen
const W = TW, H = base.height + EXTRA;
const out = new PNG({ width: W, height: H });
PNG.bitblt(base, out, 0, 0, base.width, base.height, 0, EXTRA);

let s = Number(seedArg) * 2654435761;
const rnd = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const cx = TW / 2, cy = EXTRA + TH / 2; // Rautenmitte im Ausgabebild
// Weiches Wertrauschen (deterministisch), für Bachbreite, Uferkanten, Strömung
const hsh = (a, b) => { let h = (Math.floor(a) * 374761393 + Math.floor(b) * 668265263 + Number(seedArg) * 97) ^ 0x5bd1e995; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const vnoise = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy); const a = hsh(xi, yi), b = hsh(xi + 1, yi), c = hsh(xi, yi + 1), d = hsh(xi + 1, yi + 1); return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy; };
const inPlot = (x, y, m = 0.72) => Math.abs(x - cx) / (TW / 2) + Math.abs(y - cy) / (TH / 2) <= m;
const get = (x, y) => { const i = (y * W + x) * 4; return [out.data[i], out.data[i + 1], out.data[i + 2], out.data[i + 3]]; };
const put = (x, y, c) => { if (x < 0 || y < 0 || x >= W || y >= H) return; const i = (y * W + x) * 4; out.data[i] = c[0]; out.data[i + 1] = c[1]; out.data[i + 2] = c[2]; out.data[i + 3] = 255; };
function sprite(img, footX, footY) {
  // Schatten nach rechts unten (flache Ellipse), dann das Sprite mit Fußpunkt unten-mitte
  const rx = img.width * 0.42, ry = rx / 2.2;
  for (let y = Math.floor(footY - ry); y <= footY + ry; y++) for (let x = Math.floor(footX - rx); x <= footX + rx + 6; x++) {
    const e = ((x - footX - 5) / rx) ** 2 + ((y - footY - 1) / ry) ** 2;
    if (e > 1 || !inPlot(x, y, 0.8)) continue;
    const g = get(x, y); const snow = g[0] + g[1] + g[2] > 540;
    put(x, y, snow ? [g[0] * 0.74, g[1] * 0.82, g[2] * 0.94] : [g[0] * 0.68, g[1] * 0.68, g[2] * 0.72]);
  }
  let bottom = 0;
  for (let y = 0; y < img.height; y++) for (let x = 0; x < img.width; x++) if (img.data[(y * img.width + x) * 4 + 3]) bottom = y;
  const L = Math.round(footX - img.width / 2), T = Math.round(footY - bottom);
  for (let y = 0; y < img.height; y++) for (let x = 0; x < img.width; x++) {
    const i = (y * img.width + x) * 4;
    if (img.data[i + 3] > 128) put(L + x, T + y, [img.data[i], img.data[i + 1], img.data[i + 2]]);
  }
}
// Punkte auf dem Grundstück streuen (mit Mindestabstand), dann von hinten nach vorn zeichnen
function scatter(n, minDist, m) {
  const pts = [];
  for (let tries = 0; pts.length < n && tries < 2000; tries++) {
    const x = cx + (rnd() - 0.5) * TW * 0.8, y = cy + (rnd() - 0.5) * TH * 0.8;
    if (!inPlot(x, y, m)) continue;
    if (pts.some((p) => Math.hypot(p.x - x, (p.y - y) * 2) < minDist)) continue;
    pts.push({ x, y });
  }
  return pts.sort((a, b) => a.y - b.y);
}
const D = 'art/deko/';
if (kind === 'wald') {
  const trees = ['preset-pine-a', 'preset-pine-b'].map((n) => read(D + n + '.png'));
  scatter(6, 36, 0.66).forEach((p, k) => sprite(trees[(k + Number(seedArg)) % trees.length], p.x, p.y));
} else if (kind === 'fels') {
  const rocks = ['preset-rock-a', 'preset-rock-b'].map((n) => read(D + n + '.png'));
  const tree = read(D + 'preset-pine-a.png');
  const pts = scatter(3, 60, 0.6);
  pts.forEach((p, k) => (k === 0 && Number(seedArg) % 2 ? sprite(tree, p.x, p.y) : sprite(rocks[k % 2], p.x, p.y)));
} else if (kind === 'bach') {
  // Bach entlang der Raute von links oben nach rechts unten (parallel zu einer Rautenachse),
  // leicht geschlängelt. Breite ~18 px, Ränder aus Eis, Strömungslinien in hellem Blau.
  const water = [[38, 62, 84], [52, 84, 110], [70, 108, 136]], ice = [[200, 222, 236], [232, 242, 250]], foam = [196, 222, 238];
  for (let y = EXTRA; y < EXTRA + TH; y++) for (let x = 0; x < TW; x++) {
    if (!inPlot(x, y, 0.92)) continue;
    // Koordinate entlang (u) und quer (v) zur Bachachse; Achse = Richtung (2, 1) in Bildpixeln
    const u = ((x - cx) + (y - cy) * 2) / 2, v = ((x - cx) - (y - cy) * 2) / 2;
    // Verlauf schlängelt sich, und die Breite schwankt (Rauschen), damit es nicht wie ein Rohr aussieht
    const wob = Math.sin(u / 16 + Number(seedArg)) * 6 + (vnoise(u / 7, 3) - 0.5) * 4;
    const half = 8 + (vnoise(u / 9, 11) - 0.5) * 5;
    const sv = v - wob, d = Math.abs(sv);
    const bank = half + 2 + (vnoise(u / 3, sv > 0 ? 5 : 9) - 0.3) * 3; // ausgefranster Schneerand
    if (d > bank + 1.5) continue;
    let c;
    if (d > bank) c = (x + y) % 2 ? ice[1] : ice[0];                      // Schnee-/Eiskante, ausgefranst
    else if (d > half) c = sv < 0 ? [26, 34, 42] : ice[0];                // hinteres Ufer dunkel (Schattenkante), vorderes Eis
    else {
      // Tiefe: Mitte dunkel, Ränder heller (flacheres Wasser); hinten ein Streifen Spiegelung
      const t = d / half;
      c = t < 0.35 ? water[0] : t < 0.75 ? water[1] : water[2];
      if (sv < 0 && t > 0.6 && t < 0.8) c = [92, 132, 158];               // Lichtreflex am hinteren Rand
      // Strömung: kurze helle Striche an zufälligen Stellen statt eines regelmäßigen Musters
      if (t < 0.7 && vnoise(u / 2.2, sv * 1.3 + 40) > 0.8 && (x % 3 !== 0)) c = foam;
      // treibende Eisschollen
      if (vnoise(u / 5 + 70, sv / 3 + 70) > 0.86) c = (x + y) % 2 ? ice[1] : [214, 230, 242];
    }
    put(x, y, c);
  }
  // ein paar Ufersteine
  const rock = read(D + 'preset-rock-b.png');
  sprite(rock, cx + TW * 0.16, cy - TH * 0.14); // neben den Bach, nicht darauf
}
fs.writeFileSync(outF, PNG.sync.write(out));
console.log(outF, W + '×' + H);
