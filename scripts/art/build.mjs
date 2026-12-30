/**
 * `npm run art` – baut aus den abgenommenen Quellgrafiken in `art/` (SpriteCook, siehe ASSETS.md)
 * die schlanken Spieldateien in `src/assets/`. Deterministisch: gleiche Quellen → gleiche Dateien.
 *
 *   src/assets/sprites/figures-hd.png/.json  Figuren-Atlas (PixiJS-Format wie figures.json).
 *        Standbilder aus art/figures, echte Bewegungen (walk/attack/hit/death) aus art/anim/<figur>/;
 *        fehlt eine Bewegung, zeigt sie das Standbild.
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
// Standbild je Figur aus art/figures/. Liegen unter art/anim/<figur>/<bewegung>.png echte Bildstreifen
// (SpriteCook, quadratische Einzelbilder nebeneinander), kommen deren Bilder in den Atlas; sonst zeigt
// die Bewegung das Standbild. Jedes Einzelbild wird so verschoben, dass die untersten Pixel der ganzen
// Bewegung so weit über der Unterkante liegen wie beim Standbild (anteilig) – der Renderer verankert
// Figuren unten mittig, und schwebende Figuren (Drohne, Mutterschiff) bleiben so auf ihrer Höhe.
const FIGS = fs.readdirSync(A('figures')).filter((f) => f.endsWith('.png')).map((f) => f.slice(0, -4)).sort();
const ANIMS = ['idle', 'walk', 'attack', 'hit', 'death'];
{
  const cells = []; // { name, img }
  const animations = {};
  const lowest = (img, w = img.width) => {
    let b = 0;
    for (let y = 0; y < img.height; y++) for (let x = 0; x < w; x++) if (img.data[(y * img.width + x) * 4 + 3] > 100) b = Math.max(b, y);
    return b;
  };
  for (const id of FIGS) {
    const still = read(A(`figures/${id}.png`));
    const margin = (still.height - 1 - lowest(still)) / still.height;
    cells.push({ name: `${id}_still`, img: still });
    for (const anim of ANIMS) {
      const file = A(`anim/${id}/${anim}.png`);
      if (!fs.existsSync(file)) { animations[`${id}_${anim}`] = [`${id}_still`]; continue; }
      const strip = read(file);
      const size = strip.height, n = Math.floor(strip.width / size);
      const shift = Math.max(0, size - 1 - Math.round(margin * size) - lowest(strip));
      const names = [];
      for (let i = 0; i < n; i++) {
        const img = new PNG({ width: size, height: size });
        for (let y = 0; y + shift < size; y++) strip.data.copy(img.data, ((y + shift) * size) * 4, (y * strip.width + i * size) * 4, (y * strip.width + i * size + size) * 4);
        const name = `${id}_${anim}_${i}`;
        cells.push({ name, img });
        names.push(name);
      }
      animations[`${id}_${anim}`] = names;
    }
  }
  // Einfaches Regal-Packen: Reihen bis 1024 px Breite, 1 px Abstand gegen Ausbluten.
  const W = 1024; let x = 0, y = 0, rowH = 0; const rects = {};
  for (const { name, img } of cells) {
    if (x + img.width > W) { x = 0; y += rowH + 1; rowH = 0; }
    rects[name] = { x, y, w: img.width, h: img.height };
    x += img.width + 1; rowH = Math.max(rowH, img.height);
  }
  const sheet = new PNG({ width: W, height: y + rowH });
  for (const { name, img } of cells) PNG.bitblt(img, sheet, 0, 0, img.width, img.height, rects[name].x, rects[name].y);
  write(OUT('sprites/figures-hd.png'), sheet);
  const frames = {};
  for (const [name, r] of Object.entries(rects)) frames[name] = { frame: { x: r.x, y: r.y, w: r.w, h: r.h }, sourceSize: { w: r.w, h: r.h }, spriteSourceSize: { x: 0, y: 0, w: r.w, h: r.h } };
  fs.writeFileSync(OUT('sprites/figures-hd.json'), JSON.stringify({ frames, animations, meta: { image: 'figures-hd.png', size: { w: W, h: y + rowH }, scale: 1 } }));
  const animated = FIGS.filter((id) => fs.existsSync(A(`anim/${id}`)));
  console.log(`figures-hd: ${FIGS.length} Figuren, animiert: ${animated.join(', ') || 'keine'}`);
}

// ---------- Schlachtfeld ----------
write(OUT('battle/back.png'), boxScale(read(A('battle/back.png')), 640, 360));
write(OUT('battle/ground.png'), boxScale(read(A('battle/ground.png')), 640, 360));
// Mauer: 202×244 aus SpriteCook, auf 200 px Höhe (im Spiel ½ = 100 Logik-Pixel).
write(OUT('battle/wall.png'), boxScale(read(A('battle/wall.png')), 166, 200));
// Übergänge
write(OUT('scenes/gate.png'), boxScale(read(A('battle/gate.png')), 960, 540));
write(OUT('scenes/panorama.png'), boxScale(read(A('battle/panorama.png')), 960, 540));
// Dorf-Hintergrund und Erzähler: klein und grob gepixelt, das Spiel skaliert sie mit image-rendering: pixelated.
fs.copyFileSync(A('village/back.png'), OUT('scenes/village.png'));
fs.copyFileSync(A('ui/narrator.png'), OUT('ui-hd/narrator.png'));
// Bäume und Felsen im Vorfeld der Belagerung (render/town-art.ts).
for (const n of ['pine-a', 'pine-b', 'rock-a', 'rock-b'])
  fs.copyFileSync(A(`deko/preset-${n}.png`), OUT(`battle/deko-${n}.png`));
console.log('Schlachtfeld, Übergänge, Dorf');

// Kampfeffekte (SpriteCook, Gruppen-Trick): je ein Bildstreifen aus quadratischen Einzelbildern.
fs.mkdirSync(OUT('fx'), { recursive: true });
for (const n of ['magic', 'slash', 'slime', 'crit']) fs.copyFileSync(A(`fx/${n}.png`), OUT(`fx/${n}.png`));

// ---------- Figuren als Einzelbilder und Porträts ----------
// Für die Oberfläche (Bestiarium, Zeitmaschine, Medaillons): jede abgenommene Figur einzeln, dazu ein
// quadratischer Kopfausschnitt. Der Kopf wird gefunden als Mitte der Pixel im oberen Drittel der Figur.
{
  const dir = OUT('figures');
  fs.mkdirSync(dir, { recursive: true });
  for (const f of fs.readdirSync(A('figures')).filter((f) => f.endsWith('.png'))) {
    const img = read(A(`figures/${f}`));
    fs.copyFileSync(A(`figures/${f}`), path.join(dir, f));
    const op = (x, y) => img.data[(y * img.width + x) * 4 + 3] > 100;
    let x0 = img.width, y0 = img.height, x1 = 0, y1 = 0;
    for (let y = 0; y < img.height; y++) for (let x = 0; x < img.width; x++) if (op(x, y)) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const h = y1 - y0 + 1;
    let sum = 0, n = 0;
    for (let y = Math.round(y0 + h * 0.15); y < y0 + h * 0.35; y++) for (let x = x0; x <= x1; x++) if (op(x, y)) { sum += x; n++; }
    const size = Math.max(20, Math.round(h * 0.5));
    const cx = Math.round(sum / Math.max(1, n));
    const out = new PNG({ width: size, height: size });
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const sx = cx - Math.floor(size / 2) + x, sy = y0 - 1 + y;
      if (sx < 0 || sy < 0 || sx >= img.width || sy >= img.height) continue;
      img.data.copy(out.data, (y * size + x) * 4, (sy * img.width + sx) * 4, (sy * img.width + sx) * 4 + 4);
    }
    write(path.join(dir, `portrait-${f}`), out);
  }
  console.log('Figuren-Einzelbilder und Porträts');
}

// ---------- Bauplatz ----------
{
  const dir = OUT('iso-hd');
  fs.mkdirSync(dir, { recursive: true });
  // Gebäude „einblenden“ (Designbibel): Schneewehen an der Unterkante ins Bild backen, dazu je ein
  // Sockelbild mit Schatten und Trittfläche. anchors.json sagt dem Spiel, wo die Grundfläche liegt,
  // damit jedes Gebäude optisch mittig auf seiner Raute steht.
  const hash = (x, y) => { let h = (x * 374761393 + y * 668265263) ^ 0x5bd1e995; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const smooth = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy); const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1); return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy; };
  const SNOW = { 2: [244, 248, 250], 1: [222, 235, 243], 0: [189, 208, 215] };
  const DIRT = { 1: [121, 87, 64], 2: [146, 116, 91] };
  const anchors = {};
  for (const f of fs.readdirSync(A('buildings')).filter((f) => f.endsWith('.png'))) {
    const name = f.slice(0, -4);
    const img = read(A(`buildings/${f}`));
    const W = img.width, H = img.height, alpha = (x, y) => img.data[(y * W + x) * 4 + 3] > 128;
    let bx0 = W, bx1 = 0, by = 0;
    for (let y = Math.floor(H * 0.6); y < H; y++) for (let x = 0; x < W; x++) if (alpha(x, y)) { bx0 = Math.min(bx0, x); bx1 = Math.max(bx1, x); by = Math.max(by, y); }
    let fsum = 0, fn = 0;
    for (let y = by - 2; y <= by; y++) for (let x = 0; x < W; x++) if (alpha(x, y)) { fsum += x; fn++; }
    const ax = Math.round(0.5 * (fn ? fsum / fn : (bx0 + bx1) / 2) + 0.5 * ((bx0 + bx1) / 2));
    // Schneewehen: unterste Wandreihe je Spalte 1–3 px überdecken
    for (let x = 0; x < W; x++) {
      let yb = -1;
      for (let y = H - 1; y >= 0; y--) if (alpha(x, y)) { yb = y; break; }
      if (yb < H * 0.6) continue;
      const h = 1 + Math.floor(hash(x, 7) * 3 * (0.5 + 0.5 * Math.sin(x * 0.35)));
      for (let k = 0; k < h; k++) img.data.set([...(k === h - 1 ? SNOW[2] : k === 0 ? SNOW[0] : SNOW[1]), 255], ((yb - k) * W + x) * 4);
    }
    write(path.join(dir, f), img);
    // Sockel: Schatten (halbtransparent, nach rechts unten) + Trittfläche (gerasterter Rand)
    const rx = (bx1 - bx0 + 1) * 0.44, ry = rx / 2, bw = Math.ceil(rx * 2.8), bh = Math.ceil(ry * 3.2);
    const base = new PNG({ width: bw, height: bh });
    const cx = bw / 2 - rx * 0.2, cy = bh / 2 - ry * 0.3, sxc = cx + rx * 0.35, syc = cy + ry * 0.45;
    for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) {
      const o = (y * bw + x) * 4;
      const es = ((x - sxc) / (rx * 1.2)) ** 2 + ((y - syc) / (ry * 1.2)) ** 2 + (hash(x >> 1, y) - 0.5) * 0.12;
      if (es <= 1) base.data.set([12, 18, 38, es > 0.7 ? 70 : 105], o);
      const e = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 + (smooth(x / 5, y / 2.5) - 0.5) * 0.45;
      if (e > 1 || (e > 0.72 && (x + y) % 2)) continue;
      const n = smooth(x / 4 + 31, y / 2 + 17);
      base.data.set([...(n > 0.78 ? DIRT[1] : n > 0.66 ? DIRT[2] : n < 0.28 ? SNOW[1] : SNOW[0]), 255], o);
    }
    write(path.join(dir, `${name}-base.png`), base);
    // Fußpunkt im Bild (ax|by) und Mitte der Trittfläche im Sockelbild (Pixel)
    anchors[name] = { w: W, h: H, ax, ay: by, base: { w: bw, h: bh, cx: Math.round(cx), cy: Math.round(cy + ry * 0.55) } };
  }
  fs.writeFileSync(path.join(dir, 'anchors.json'), JSON.stringify(anchors));
  // Boden-Rauten (Preset-Look per Code) und Gelände – Skripte in scripts/art/
  const node = (...args) => execFileSync('node', args, { cwd: root, env: { ...process.env, STYLE: 'preset' } });
  for (const s of [1, 2, 3]) node('scripts/art/make-tile.mjs', path.join(dir, `tile-${s}.png`), String(s), '224', '16');
  node('scripts/art/make-terrain.mjs', 'wald', path.join(dir, 'tile-1.png'), path.join(dir, 'terrain-wald.png'), '1');
  node('scripts/art/make-terrain.mjs', 'fels', path.join(dir, 'tile-2.png'), path.join(dir, 'terrain-fels.png'), '1');
  node('scripts/art/make-terrain.mjs', 'bach', path.join(dir, 'tile-3.png'), path.join(dir, 'terrain-bach.png'), '1');
  console.log('Bauplatz: Gebäude, Rauten, Gelände');
}

// ---------- Oberfläche ----------
// Rahmen, Bänder und Knöpfe aus dem UI-Kit auf die Hälfte verkleinert (die Bögen sind 2K groß);
// Icons auf 64 px. Der Code findet sie über den Namen (src/ui/ui-icons.ts, src/ui-hd.css).
{
  const dir = OUT('ui-hd');
  fs.mkdirSync(dir, { recursive: true });
  const KIT = {
    // Name im Spiel: [Kit-Teil, Faktor]
    'panel-wood': ['wooden_menu_panel', 0.5],
    'panel-dark': ['snowy_dark_panel', 0.5],
    'panel-parch': ['snowy_parchment_panel', 0.5],
    'note-parch': ['small_parchment_frame', 0.5],
    'header-wood': ['snowy_wood_header', 0.5],
    'strip-dark': ['snowy_dark_strip', 0.5],
    'frame-wide': ['wide_wood_frame', 0.5],
    'chip-dark': ['dark_strip_panel', 0.5],
    'btn-wood': ['wood_button_brown', 0.5],
    'btn-gold': ['wood_button_gold', 0.5],
    'btn-gray': ['wood_button_gray', 0.5],
    'sign-wall': ['hanging_wood_sign', 0.5],
    seal: ['red_seal_medallion', 0.4],
    'kit-settings': ['settings_button', 0.5],
    'kit-save': ['save_button', 0.5],
    'kit-fullscreen': ['expand_button', 0.5],
    'kit-menu': ['menu_button', 0.5],
    'tab-bau': ['tools_icon', 0.5],
    'tab-uebung': ['target_icon', 0.5],
    'tab-bibliothek': ['book_icon', 0.5],
    'tab-werkstatt': ['gear_icon', 0.5],
    'tab-markt': ['balance_icon', 0.5],
    'tab-schatzkammer': ['chest_icon', 0.5],
    'tab-thronsaal': ['crown_icon', 0.5],
    'meter-track': ['green_meter_track', 0.5],
    'meter-fill': ['green_meter_fill_small', 0.5],
    hourglass: ['hourglass_icon', 0.5],
    lock: ['lock_icon', 0.4],
    // Übergänge: Raumschild und Banner am Ergebnisfenster
    'sign-room': ['large_hanging_dark_sign', 0.5],
    'banner-blue': ['blue_long_banner', 0.5],
    'banner-red': ['red_long_banner', 0.5],
    // Rahmen für Porträt-Medaillons (normal / ausgewählt)
    'frame-medal': ['snowy_frame', 0.35],
    'frame-medal-gold': ['gold_wood_frame', 0.35],
  };
  for (const [name, [src, f]] of Object.entries(KIT)) {
    const img = read(A(`ui/kit/${src}.png`));
    write(path.join(dir, `${name}.png`), boxScale(img, Math.round(img.width * f), Math.round(img.height * f)));
  }
  // Icons (gleiche Namen wie die alten in src/assets/ui) und Ressourcen aus dem Kit
  const ICON = 64;
  const icon = (srcFile, name) => {
    const img = read(srcFile);
    const s = ICON / Math.max(img.width, img.height);
    write(path.join(dir, `${name}.png`), boxScale(img, Math.max(1, Math.round(img.width * s)), Math.max(1, Math.round(img.height * s))));
  };
  for (const f of fs.readdirSync(A('ui/icons')).filter((f) => f.endsWith('.png'))) icon(A(`ui/icons/${f}`), f.slice(0, -4));
  const RES = { 'res-gold': 'gold_coin_icon', 'res-wood': 'wood_icon', 'res-stone': 'stone_icon', 'res-iron': 'iron_bar_icon', 'res-scrap': 'gear_scrap_icon' };
  for (const [name, src] of Object.entries(RES)) icon(A(`ui/kit/${src}.png`), name);
  console.log('Oberfläche: Kit-Teile und Icons');
}
