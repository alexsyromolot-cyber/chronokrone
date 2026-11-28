/**
 * Pixel-Grafiken für das Kampf-Overlay: mittelalterlich mit einem Hauch Zeitreise.
 * Holztafeln mit Eisenbeschlag und Messing-Zahnrädern, ein Pergamentband für Titel,
 * Taschenuhr-Medaillons für Porträts, eine Sanduhr für die Wut, ein Beutel für die Beute.
 * Rahmen und Band sind 9-Slice-Bilder (CSS border-image), alles in 1:1-Pixeln.
 */
import { Pix, mix, ramp } from './lib.mjs';

// Dunkles, ruhiges Holz – der Text darauf muss gut lesbar bleiben.
const WOOD = ramp('#3e2716');
const IRON = ramp('#5d6274');
const BRASS = ramp('#c8963a');
const PARCH = ramp('#e8d8b0');
const LEATHER = ramp('#7a4a2a');
const GLASS = '#9ab4c8';
const SAND = ramp('#e8c070');

/** Pergamentfasern: pseudozufällig verteilt – regelmäßige Muster würden als Streifen auffallen. */
const fiber = (x, y) => ((Math.imul(x, 374761393) + Math.imul(y, 668265263)) >>> 0) % 31 === 0;

/** Kleines Messing-Zahnrad (7×7) mit Achse. */
function gear(p, cx, cy, on = true) {
  const r = on ? BRASS : IRON;
  for (const [dx, dy] of [
    [0, -3],
    [0, 3],
    [-3, 0],
    [3, 0],
    [-2, -2],
    [2, -2],
    [-2, 2],
    [2, 2],
  ])
    p.set(cx + dx, cy + dy, r[1]);
  p.ball(cx + 0.5, cy + 0.5, 2.6, 2.6, r);
  p.set(cx, cy, r[0]);
}

/** Holztafel 24×24, Ränder 8 px: Eisenband, Nieten, Zahnräder in den Ecken. */
function frame() {
  const p = new Pix(24, 24);
  // Bretter mit Maserung (waagrecht), nach innen gekachelt.
  for (let y = 0; y < 24; y++)
    for (let x = 0; x < 24; x++) {
      const plank = Math.floor(y / 6) % 2;
      const grain = (x * 5 + plank * 7) % 13 === 0 && y % 6 === 3;
      p.set(
        x,
        y,
        grain
          ? mix(WOOD[2], WOOD[1], 0.6)
          : y % 6 === 0
            ? mix(WOOD[1], WOOD[0], 0.5)
            : plank
              ? WOOD[2]
              : mix(WOOD[2], WOOD[1], 0.2),
      );
    }
  // Eisenband rundum.
  for (let i = 0; i < 24; i++) {
    for (const [x, y] of [
      [i, 0],
      [i, 1],
      [i, 22],
      [i, 23],
      [0, i],
      [1, i],
      [22, i],
      [23, i],
    ])
      p.set(x, y, IRON[2]);
    p.set(i, 0, IRON[3]);
    p.set(0, i, IRON[3]);
    p.set(i, 23, IRON[0]);
    p.set(23, i, IRON[0]);
    p.set(i, 2, mix(WOOD[0], '#000000', 0.3));
    p.set(2, i, mix(WOOD[0], '#000000', 0.3));
  }
  // Zahnräder in den Ecken: das Zeitmaschinen-Erbe des Königs.
  for (const [x, y] of [
    [4, 4],
    [19, 4],
    [4, 19],
    [19, 19],
  ])
    gear(p, x, y);
  // Nieten an den Kanten (in der Mitte der Ränder, kacheln mit).
  for (const [x, y] of [
    [12, 1],
    [12, 22],
    [1, 12],
    [22, 12],
  ]) {
    p.set(x, y, BRASS[3]);
    p.set(x + 1, y, BRASS[1]);
  }
  return p;
}

/** Pergamentband 32×12 (9-Slice mit 8 px links/rechts): eingerollte Enden. */
function banner() {
  const p = new Pix(32, 12);
  for (let y = 1; y < 11; y++)
    for (let x = 3; x < 29; x++)
      p.set(x, y, y === 1 ? PARCH[3] : y === 10 ? PARCH[1] : fiber(x, y) ? PARCH[1] : PARCH[2]);
  for (const x of [0, 29]) {
    p.cyl(x, 2, 3, 9, PARCH);
    p.set(x + 1, 6, PARCH[0]);
  }
  p.rect(3, 11, 26, 1, mix(PARCH[0], '#000000', 0.2));
  return p;
}

/** Taschenuhr-Medaillon 22×22 mit Stundenmarken; die Mitte bleibt frei fürs Porträt. */
function medallion() {
  const p = new Pix(22, 22);
  const c = 10.5;
  for (let y = 0; y < 22; y++)
    for (let x = 0; x < 22; x++) {
      const d = Math.hypot(x + 0.5 - c - 0.5, y + 0.5 - c - 0.5);
      if (d > 10.5 || d < 8.2) continue;
      const lit = x + y < 20;
      p.set(x, y, d > 9.6 ? BRASS[lit ? 3 : 1] : BRASS[lit ? 2 : 1]);
    }
  for (let h = 0; h < 12; h++) {
    const a = (h / 12) * Math.PI * 2;
    p.set(Math.round(11 + Math.cos(a) * 9), Math.round(11 + Math.sin(a) * 9), BRASS[0]);
  }
  // Aufzugskrone oben.
  p.rect(10, 0, 2, 2, BRASS[3]);
  return p;
}

/** Sanduhr 12×16 – level 0 (oben voll) bis 4 (abgelaufen). */
function hourglass(level, angry = false) {
  const p = new Pix(12, 16);
  const cap = angry ? ramp('#8a2a2a') : WOOD;
  p.slab(0, 0, 12, 2, cap);
  p.slab(0, 14, 12, 2, cap);
  // Glas: zwei Kegel.
  for (let y = 2; y < 14; y++) {
    const half =
      y < 8 ? Math.max(1, 5 - Math.floor((y - 2) * 0.8)) : Math.max(1, 1 + Math.floor((y - 8) * 0.8));
    for (let x = 6 - half; x < 6 + half; x++) p.set(x, y, mix(GLASS, '#1a2030', 0.55));
    p.set(6 - half, y, GLASS);
  }
  const top = 4 - level;
  const sand = angry ? ramp('#ff7a5a') : SAND;
  for (let y = 2; y < 8; y++) {
    if (y < 8 - top - 1) continue;
    const half = Math.max(1, 5 - Math.floor((y - 2) * 0.8)) - 1;
    for (let x = 6 - half; x < 6 + half; x++) p.set(x, y, sand[2]);
  }
  for (let y = 13; y > 13 - level - (level > 0 ? 1 : 0); y--) {
    const half = Math.max(1, 1 + Math.floor((y - 8) * 0.8)) - 1;
    for (let x = 6 - half; x <= 5 + half; x++) p.set(x, y, sand[y === 13 - level ? 3 : 2]);
  }
  if (level < 4) p.set(6, 8 + (level % 2), sand[3]);
  return p.outline(0.5);
}

/** Lederbeutel 12×12 mit Goldmünze. */
function pouch() {
  const p = new Pix(12, 12);
  p.ball(6, 7.5, 5, 4.5, LEATHER);
  p.rect(4, 2, 4, 2, LEATHER[1]);
  p.rect(3, 3, 6, 1, '#d8b070');
  p.ball(9, 9, 2.4, 2.4, BRASS);
  p.set(9, 9, BRASS[4]);
  return p.outline(0.5);
}

/** Zahnrad-Marke für die Wellen: an (Messing) / aus (Eisen). */
function wavePip(on) {
  const p = new Pix(9, 9);
  gear(p, 4, 4, on);
  return p.outline(0.5);
}

// ---------- Kopfleiste: schmale Leiste, Knöpfe, Zettel, Siegel ----------

/** Schmale Holzleiste 16×16, Ränder 5 px: für die Währungsleiste und die Knöpfe. */
function strip() {
  const p = new Pix(16, 16);
  for (let y = 0; y < 16; y++)
    for (let x = 0; x < 16; x++) p.set(x, y, y % 5 === 0 ? mix(WOOD[2], WOOD[1], 0.5) : WOOD[2]);
  for (let i = 0; i < 16; i++) {
    for (const [x, y] of [
      [i, 0],
      [i, 15],
      [0, i],
      [15, i],
    ])
      p.set(x, y, IRON[1]);
    p.set(i, 1, IRON[3]);
    p.set(1, i, IRON[3]);
    p.set(i, 14, IRON[0]);
    p.set(14, i, IRON[0]);
  }
  for (const [x, y] of [
    [2, 2],
    [13, 2],
    [2, 13],
    [13, 13],
  ])
    p.set(x, y, BRASS[3]);
  return p;
}

/** Pergamentzettel 24×24 (Ränder 8 px) mit leicht ausgefransten Kanten. */
function note() {
  const p = new Pix(24, 24);
  for (let y = 1; y < 23; y++)
    for (let x = 1; x < 23; x++) {
      const edge = x < 3 || y < 3 || x > 20 || y > 20;
      const fray = edge && (x * 7 + y * 13) % 5 === 0;
      if (fray) continue;
      p.set(x, y, edge ? PARCH[1] : fiber(x, y) ? PARCH[1] : PARCH[2]);
    }
  return p.outline(0.55);
}

/** Rotes Wachssiegel 14×14 mit eingeprägter Krone. */
function seal() {
  const p = new Pix(14, 14);
  const wax = ramp('#a3262a');
  p.ball(7, 7, 6.2, 6, wax);
  for (const [x, y] of [
    [1, 9],
    [12, 4],
    [3, 2],
  ])
    p.set(x, y, wax[1]);
  const c = wax[0];
  p.rect(4, 8, 6, 1, c);
  for (const x of [4, 7, 9]) p.rect(x, 5, 1, 3, c);
  p.set(5, 7, c);
  p.set(8, 7, c);
  p.set(5, 5, wax[4]);
  return p.outline(0.5);
}

// ---------- Icons 12×12 (Rohstoffe und Knöpfe) ----------

const icon = (draw) => {
  const p = new Pix(12, 12);
  draw(p);
  return p.outline(0.55);
};

const ingot = (base) => (p) => {
  const r = ramp(base);
  p.poly(
    [
      [1, 9],
      [3, 5],
      [9, 5],
      [11, 9],
    ],
    r[2],
  );
  p.rect(3, 5, 6, 1, r[4]);
  p.rect(1, 9, 11, 1, r[1]);
};

const lump = (base, sparkle) => (p) => {
  p.ball(6, 7, 5, 4, ramp(base));
  if (sparkle)
    for (const [x, y] of [
      [4, 5],
      [7, 8],
      [8, 5],
    ])
      p.set(x, y, sparkle);
};

const RESOURCE_ICONS = {
  gold: (p) => {
    p.ball(5, 7, 3.6, 3.6, BRASS);
    p.ball(7.5, 5, 3.6, 3.6, BRASS);
    p.rect(7, 4, 1, 3, BRASS[4]);
  },
  wood: (p) => {
    p.cyl(1, 4, 10, 5, WOOD);
    p.ball(10.5, 6.5, 1.6, 2.6, ramp('#c8965a'));
    p.set(10, 6, WOOD[1]);
  },
  stone: lump('#9a9eae'),
  scrap: (p) => {
    const r = ramp('#6ee0c8');
    p.rect(2, 3, 8, 6, r[2]);
    p.rect(2, 3, 8, 1, r[4]);
    p.rect(4, 5, 4, 2, '#0b1b22');
    for (const x of [3, 5, 7, 9]) {
      p.set(x, 2, r[1]);
      p.set(x, 9, r[1]);
    }
  },
  knowledge: (p) => {
    const b = ramp('#3a5a9a');
    p.rect(1, 4, 10, 6, b[2]);
    p.rect(2, 3, 4, 6, PARCH[3]);
    p.rect(6, 3, 4, 6, PARCH[2]);
    p.set(6, 1, '#ffe66d');
    p.set(5, 0, '#ffe66d');
    p.set(7, 0, '#ffe66d');
  },
  ore: lump('#7a6a5a', '#e8c070'),
  herbs: (p) => {
    const g = ramp('#5aa04a');
    p.line(6, 11, 6, 3, g[1]);
    p.ball(4, 4, 2.4, 1.6, g);
    p.ball(8, 6, 2.4, 1.6, g);
    p.ball(4, 8, 2.2, 1.4, g);
  },
  planks: (p) => {
    for (const y of [3, 6, 9]) p.slab(1, y, 10, 3, ramp('#b07a42'));
  },
  iron: ingot('#8d93a6'),
  steel: ingot('#a8c0d8'),
  ink: (p) => {
    p.ball(6, 8, 4, 3, ramp('#2a2a4a'));
    p.rect(5, 3, 2, 3, ramp('#2a2a4a')[1]);
    p.line(8, 0, 6, 5, '#e8e2c8');
  },
  scrolls: (p) => {
    p.cyl(2, 3, 8, 7, PARCH);
    p.cyl(1, 2, 2, 9, ramp('#c8a870'));
    p.cyl(9, 2, 2, 9, ramp('#c8a870'));
    p.rect(4, 5, 4, 1, '#7a5a3a');
    p.rect(4, 7, 3, 1, '#7a5a3a');
  },
  chips: (p) => {
    const r = ramp('#2a7a6a');
    p.rect(3, 3, 6, 6, r[2]);
    p.rect(4, 4, 4, 4, '#9fe8f0');
    for (const k of [4, 6, 8]) {
      p.set(k - 1, 2, '#c8c8c8');
      p.set(k - 1, 9, '#c8c8c8');
      p.set(2, k - 1, '#c8c8c8');
      p.set(9, k - 1, '#c8c8c8');
    }
  },
  coal: lump('#2a2a30', '#5a5a68'),
  gears: (p) => gear(p, 6, 6, true),
  copper: ingot('#d9774a'),
  wire: (p) => {
    for (let k = 0; k < 4; k++) p.ball(3 + k * 2, 6, 1.8, 3.5, ramp('#e8c070'));
  },
  uranium: lump('#5aa03a', '#d8ff70'),
  fuelRods: (p) => {
    for (const x of [2, 5, 8]) p.cyl(x, 2, 2, 9, ramp('#c8f060'));
  },
  stardust: (p) => {
    for (const [x, y] of [
      [3, 3],
      [8, 5],
      [5, 8],
      [9, 9],
      [2, 7],
    ]) {
      p.set(x, y, '#e8d8ff');
      p.set(x + 1, y, '#c09aff');
      p.set(x, y + 1, '#c09aff');
    }
  },
  starglass: (p) =>
    p.poly(
      [
        [6, 1],
        [10, 5],
        [7, 11],
        [2, 6],
      ],
      ramp('#ff6ad5')[3],
    ),
};

const BUTTON_ICONS = {
  // Speichern: Siegelring auf einer Urkunde.
  save: (p) => {
    p.cyl(1, 2, 9, 8, PARCH);
    p.rect(3, 4, 5, 1, '#7a5a3a');
    p.rect(3, 6, 4, 1, '#7a5a3a');
    p.ball(9, 9, 2.6, 2.6, ramp('#a3262a'));
  },
  settings: (p) => {
    const r = BRASS;
    for (const [dx, dy] of [
      [0, -5],
      [0, 5],
      [-5, 0],
      [5, 0],
      [-4, -4],
      [4, -4],
      [-4, 4],
      [4, 4],
    ])
      p.rect(6 + dx - (dx > 0 ? 1 : 0), 6 + dy - (dy > 0 ? 1 : 0), 2, 2, r[1]);
    p.ball(6, 6, 4, 4, r);
    p.ball(6, 6, 1.6, 1.6, ramp('#3e2716'));
  },
  fullscreen: (p) => {
    const c = IRON[3];
    for (const [x, y, dx, dy] of [
      [1, 1, 1, 1],
      [10, 1, -1, 1],
      [1, 10, 1, -1],
      [10, 10, -1, -1],
    ]) {
      p.rect(Math.min(x, x + dx * 3), y, 4, 1, c);
      p.rect(x, Math.min(y, y + dy * 3), 1, 4, c);
    }
  },
};

/** Info-Icons für die Gebäudekarte im Bauplatz (Boni statt langer Texte). */
const INFO_ICONS = {
  // Gelände: Tanne auf einem Fels.
  terrain: (p) => {
    p.ball(7, 9, 4, 2.5, ramp('#8a8a94'));
    const g = ramp('#3f7a3a');
    p.poly(
      [
        [4, 1],
        [8, 8],
        [0, 8],
      ],
      g[2],
    );
    p.line(4, 1, 0, 8, g[3]);
    p.rect(3, 8, 2, 2, '#5a3a22');
  },
  // Nachbarn: zwei Häuschen nebeneinander.
  neighbor: (p) => {
    for (const x of [0, 6]) {
      p.rect(x + 1, 6, 5, 5, PARCH[2]);
      p.poly(
        [
          [x, 6],
          [x + 3.5, 2],
          [x + 7, 6],
        ],
        ramp('#a3423a')[2],
      );
      p.rect(x + 3, 8, 1, 3, '#5a3a22');
    }
  },
  // Arbeiter: kleine Figur mit Hacke.
  worker: (p) => {
    p.ball(5, 3, 2.2, 2.2, ramp('#e8b48a'));
    p.cyl(3, 5, 4, 4, ramp('#4f7d45'));
    p.rect(3, 9, 1, 2, '#3a2a1a');
    p.rect(6, 9, 1, 2, '#3a2a1a');
    p.line(8, 2, 8, 9, '#9a6a3a');
    p.rect(7, 2, 3, 1, '#c8c8d0');
  },
  // Skills: aufgeschlagenes Buch mit Stern.
  skills: (p) => {
    p.rect(1, 4, 10, 6, ramp('#3a5a9a')[2]);
    p.rect(2, 3, 4, 6, PARCH[3]);
    p.rect(6, 3, 4, 6, PARCH[2]);
    p.set(6, 0, '#ffe66d');
    p.rect(5, 1, 3, 1, '#ffe66d');
    p.set(6, 2, '#ffe66d');
  },
  tavern: (p) => {
    p.cyl(2, 3, 6, 8, ramp('#c89050'));
    p.rect(2, 2, 6, 2, '#f8f0e0');
    p.rect(8, 5, 2, 4, ramp('#c89050')[1]);
  },
  // Meilenstein: goldener Stern.
  milestone: (p) => {
    p.poly(
      [
        [6, 0],
        [8, 4],
        [12, 4],
        [9, 7],
        [10, 11],
        [6, 9],
        [2, 11],
        [3, 7],
        [0, 4],
        [4, 4],
      ],
      BRASS[3],
    );
    p.set(5, 4, BRASS[4]);
  },
  // Ausbauen: Pfeil nach oben.
  upgrade: (p) => {
    p.poly(
      [
        [6, 1],
        [11, 6],
        [8, 6],
        [8, 11],
        [4, 11],
        [4, 6],
        [1, 6],
      ],
      '#7ed37e',
    );
    p.line(6, 1, 1, 6, '#c8f0c0');
  },
  power: (p) =>
    p.poly(
      [
        [7, 0],
        [2, 7],
        [6, 7],
        [4, 12],
        [10, 4],
        [6, 4],
      ],
      '#ffd36a',
    ),
};

// ---------- Skill-Arten und Ausrüstung (Übungsplatz, Kaserne) ----------

const blade = (p) => {
  p.line(2, 10, 9, 3, STEEL_LIGHT);
  p.line(3, 10, 10, 3, '#8d93a6');
  p.line(1, 8, 4, 11, '#c8963a');
  p.set(1, 11, '#5a3a22');
};
const STEEL_LIGHT = '#e8ecf8';

const SKILL_ICONS = {
  damageMult: blade,
  attackSpeed: (p) => {
    for (const y of [3, 6, 9]) {
      p.line(1, y, 8, y, '#e8ecf8');
      p.poly(
        [
          [8, y - 2],
          [11, y],
          [8, y + 2],
        ],
        '#e8ecf8',
      );
    }
  },
  critChance: (p) => {
    p.poly(
      [
        [6, 0],
        [7, 4],
        [11, 3],
        [8, 6],
        [11, 9],
        [7, 8],
        [6, 12],
        [5, 8],
        [1, 9],
        [4, 6],
        [1, 3],
        [5, 4],
      ],
      '#ff7a6b',
    );
    p.ball(6, 6, 1.6, 1.6, ramp('#ffe66d'));
  },
  enemySlow: (p) => {
    p.ball(7, 6, 3.5, 3.5, ramp('#c8963a'));
    p.set(7, 6, '#5a3a1a');
    p.rect(1, 9, 10, 2, ramp('#7ed37e')[2]);
    p.line(1, 9, 1, 6, '#7ed37e');
  },
  wallHpMult: (p) => {
    const s = ramp('#8d93a6');
    p.poly(
      [
        [1, 1],
        [11, 1],
        [11, 6],
        [6, 11],
        [1, 6],
      ],
      s[2],
    );
    p.rect(2, 2, 2, 4, s[4]);
    p.rect(6, 2, 1, 8, '#e8c070');
  },
  wallRegen: (p) => {
    p.ball(4, 5, 2.5, 2.5, ramp('#ff6a7a'));
    p.ball(8, 5, 2.5, 2.5, ramp('#ff6a7a'));
    p.poly(
      [
        [2, 6],
        [10, 6],
        [6, 11],
      ],
      ramp('#ff6a7a')[2],
    );
  },
  productionMult: (p) => {
    p.rect(2, 2, 8, 3, '#8d93a6');
    p.rect(2, 2, 8, 1, STEEL_LIGHT);
    p.line(6, 5, 6, 11, '#9a6a3a');
    p.line(7, 5, 7, 11, '#7a4a24');
  },
  terrainBonusMult: (p) => {
    const g = ramp('#3f7a3a');
    p.poly(
      [
        [6, 0],
        [11, 8],
        [1, 8],
      ],
      g[2],
    );
    p.line(6, 0, 1, 8, g[4]);
    p.rect(5, 8, 2, 3, '#5a3a22');
  },
  xpMult: (p) => {
    p.rect(1, 3, 10, 7, ramp('#7a2a2a')[2]);
    p.rect(2, 2, 4, 7, PARCH[3]);
    p.rect(6, 2, 4, 7, PARCH[2]);
    p.line(3, 4, 5, 4, '#7a5a3a');
    p.line(7, 4, 9, 4, '#7a5a3a');
  },
  lootGold: (p) => {
    p.ball(6, 7.5, 5, 4, ramp('#7a4a2a'));
    p.rect(4, 2, 4, 2, '#d8b070');
    p.ball(8, 8, 2.4, 2.4, BRASS);
  },
  scrapChance: (p) => {
    const r = ramp('#6ee0c8');
    p.rect(2, 3, 8, 6, r[2]);
    p.rect(2, 3, 8, 1, r[4]);
    p.rect(4, 5, 4, 2, '#0b1b22');
  },
  recipeMult: (p) => {
    const f = ramp('#7ed37e');
    p.rect(5, 0, 2, 4, '#c8d8e8');
    p.ball(6, 8, 4, 3.5, f);
    p.set(5, 7, '#ffffff');
  },
  spellPower: (p) => {
    p.line(2, 11, 8, 3, '#9a6a3a');
    p.ball(9, 2.5, 2, 2, ramp('#9ad8ff'));
    for (const [x, y] of [
      [4, 2],
      [11, 6],
      [7, 0],
    ])
      p.set(x, y, '#ffe66d');
  },
  clickMult: (p) => {
    const s = ramp('#e8b48a');
    p.rect(4, 1, 2, 7, s[2]);
    p.rect(6, 4, 2, 5, s[2]);
    p.rect(8, 5, 2, 4, s[2]);
    p.rect(3, 7, 8, 4, s[2]);
    p.rect(4, 1, 1, 6, s[4]);
  },
  splashMult: (p) => {
    p.poly(
      [
        [6, 0],
        [8, 4],
        [12, 6],
        [8, 8],
        [6, 12],
        [4, 8],
        [0, 6],
        [4, 4],
      ],
      '#ffb84d',
    );
    p.ball(6, 6, 2, 2, ramp('#ffe66d'));
  },
  rangeAdd: (p) => {
    for (let j = -5; j <= 5; j++) p.set(3 + Math.round((j * j) / 10), 6 + j, '#9a6a3a');
    p.line(3, 1, 3, 11, '#e8e2c8');
    p.line(3, 6, 11, 6, '#c8c8d0');
    p.poly(
      [
        [11, 4],
        [11, 8],
        [12, 6],
      ],
      '#c8c8d0',
    );
  },
  goldPerSecond: (p) => {
    p.ball(6, 6, 5, 5, BRASS);
    p.rect(5, 3, 2, 6, BRASS[4]);
  },
};

const EQ_ICONS = {
  weapon: blade,
  armor: (p) => {
    const s = ramp('#8d93a6');
    p.poly(
      [
        [2, 1],
        [10, 1],
        [11, 5],
        [9, 11],
        [3, 11],
        [1, 5],
      ],
      s[2],
    );
    p.rect(3, 2, 2, 7, s[4]);
    p.rect(5, 1, 2, 3, '#3a3d50');
  },
  talisman: (p) => {
    p.line(3, 0, 6, 4, '#c8963a');
    p.line(9, 0, 6, 4, '#c8963a');
    p.ball(6, 7.5, 3.5, 3.5, ramp('#9a5ad8'));
    p.set(5, 6, '#ffffff');
  },
};

// ---------- Schatzkammer: Begleiter, Relikte, Kapitel des Buchs ----------

const COMPANION_ICONS = {
  // Kampfgans mit Helm.
  battleGoose: (p) => {
    p.ball(6, 8, 4.5, 3, ramp('#f0f0f0'));
    p.cyl(7, 2, 2, 6, ramp('#f0f0f0'));
    p.ball(8, 2.5, 2, 2, ramp('#8d93a6'));
    p.rect(10, 3, 2, 1, '#f0a030');
    p.set(8, 3, '#202020');
    p.rect(4, 11, 1, 1, '#f0a030');
    p.rect(7, 11, 1, 1, '#f0a030');
  },
  // Roboterkatze: eckiger Kopf mit Ohren und Leuchtaugen.
  robotCat: (p) => {
    const m = ramp('#8d93a6');
    p.poly(
      [
        [2, 1],
        [4, 4],
        [2, 4],
      ],
      m[2],
    );
    p.poly(
      [
        [10, 1],
        [10, 4],
        [8, 4],
      ],
      m[2],
    );
    p.rect(2, 4, 8, 6, m[2]);
    p.rect(2, 4, 8, 1, m[3]);
    p.rect(4, 6, 1, 1, '#7ef0ff');
    p.rect(7, 6, 1, 1, '#7ef0ff');
    p.rect(5, 8, 2, 1, m[0]);
    p.line(0, 7, 2, 7, m[3]);
    p.line(10, 7, 11, 7, m[3]);
  },
  // Dampfpony: Kopf mit Messing-Schornstein.
  steamPony: (p) => {
    const b = ramp('#8a5a3a');
    p.poly(
      [
        [3, 3],
        [8, 3],
        [10, 9],
        [6, 11],
        [4, 7],
      ],
      b[2],
    );
    p.rect(3, 3, 5, 1, b[3]);
    p.rect(2, 1, 3, 3, '#3a2410');
    p.cyl(8, 0, 2, 4, BRASS);
    p.set(9, 0, '#d0d0d0');
    p.set(6, 5, '#202020');
  },
  // Grubenkanarienvogel.
  mineCanary: (p) => {
    p.ball(6, 7, 4, 3.5, ramp('#f0d040'));
    p.ball(7, 4, 2.5, 2.5, ramp('#f0d040'));
    p.rect(9, 4, 2, 1, '#f08030');
    p.set(7, 3, '#202020');
    p.rect(1, 6, 2, 2, ramp('#f0d040')[1]);
    p.rect(5, 1, 3, 1, ramp('#c8963a')[3]);
  },
  // Professoren-Eule mit Brille.
  owlProfessor: (p) => {
    const o = ramp('#8a6a4a');
    p.ball(6, 6.5, 5, 5, o);
    p.poly(
      [
        [1, 1],
        [3, 3],
        [1, 3],
      ],
      o[2],
    );
    p.poly(
      [
        [11, 1],
        [11, 3],
        [9, 3],
      ],
      o[2],
    );
    p.ball(4, 5, 1.8, 1.8, ramp('#f0f0e0'));
    p.ball(8, 5, 1.8, 1.8, ramp('#f0f0e0'));
    p.set(4, 5, '#202020');
    p.set(8, 5, '#202020');
    p.line(5, 5, 7, 5, BRASS[3]);
    p.rect(6, 7, 1, 2, '#f0a030');
  },
  // Kröten-Vertrauter mit Krone.
  toadFamiliar: (p) => {
    p.ball(6, 8, 5, 3.5, ramp('#5a9a4a'));
    p.ball(3.5, 4.5, 1.8, 1.8, ramp('#5a9a4a'));
    p.ball(8.5, 4.5, 1.8, 1.8, ramp('#5a9a4a'));
    p.set(3, 4, '#202020');
    p.set(8, 4, '#202020');
    p.line(3, 9, 9, 9, '#2a4a20');
    p.rect(5, 1, 3, 2, BRASS[3]);
    p.set(5, 0, BRASS[4]);
    p.set(7, 0, BRASS[4]);
  },
  // Falke, Flügel gespreizt.
  hawk: (p) => {
    const h = ramp('#7a5a3a');
    p.poly(
      [
        [0, 3],
        [6, 6],
        [12, 3],
        [9, 8],
        [3, 8],
      ],
      h[2],
    );
    p.ball(6, 6, 2, 3, h);
    p.ball(6, 3, 1.6, 1.6, ramp('#d8c8a8'));
    p.set(7, 3, '#f0c030');
    p.rect(5, 9, 2, 2, h[1]);
  },
  // Kohlenmaulwurf mit Grubenlampe.
  coalMole: (p) => {
    p.ball(6, 7, 5, 4, ramp('#4a4050'));
    p.ball(9, 8, 1.5, 1.2, ramp('#e89a9a'));
    p.rect(3, 2, 6, 2, ramp('#c8963a')[2]);
    p.rect(5, 1, 2, 2, '#ffe66d');
    p.rect(2, 10, 2, 1, '#e89a9a');
    p.rect(7, 10, 2, 1, '#e89a9a');
  },
};

const RELIC_ICONS = {
  // Bleischürze.
  leadApron: (p) => {
    const l = ramp('#6a7080');
    p.poly(
      [
        [3, 2],
        [9, 2],
        [10, 11],
        [2, 11],
      ],
      l[2],
    );
    p.rect(3, 2, 6, 1, l[3]);
    p.line(3, 2, 1, 0, '#3a3a40');
    p.line(9, 2, 11, 0, '#3a3a40');
    p.ball(6, 7, 2, 2, ramp('#f0d040'));
    p.set(6, 7, '#202020');
  },
  // Gesprungene Sanduhr.
  crackedHourglass: (p) => {
    p.rect(2, 0, 8, 1, WOOD[3]);
    p.rect(2, 11, 8, 1, WOOD[3]);
    p.poly(
      [
        [3, 1],
        [9, 1],
        [6, 6],
      ],
      GLASS,
    );
    p.poly(
      [
        [6, 6],
        [9, 11],
        [3, 11],
      ],
      GLASS,
    );
    p.poly(
      [
        [4, 8],
        [8, 8],
        [9, 11],
        [3, 11],
      ],
      SAND[3],
    );
    p.line(7, 2, 5, 5, '#f8f8ff');
    p.line(5, 5, 7, 7, '#f8f8ff');
  },
  // Goldene Waage.
  goldenScale: (p) => {
    p.line(6, 1, 6, 10, BRASS[3]);
    p.rect(3, 10, 7, 1, BRASS[2]);
    p.line(1, 3, 11, 3, BRASS[4]);
    p.line(1, 3, 0, 7, BRASS[2]);
    p.line(1, 3, 3, 7, BRASS[2]);
    p.rect(0, 7, 4, 1, BRASS[3]);
    p.line(11, 3, 9, 6, BRASS[2]);
    p.rect(8, 6, 4, 1, BRASS[3]);
  },
  // Glücks-Isotop: leuchtendes Kleeblatt.
  luckyIsotope: (p) => {
    const g = ramp('#6af06a');
    p.ball(4, 4, 2.2, 2.2, g);
    p.ball(8, 4, 2.2, 2.2, g);
    p.ball(4, 8, 2.2, 2.2, g);
    p.ball(8, 8, 2.2, 2.2, g);
    p.ball(6, 6, 1.4, 1.4, ramp('#f0f0a0'));
    p.line(8, 9, 11, 11, '#3a8a3a');
  },
  // Doppelschlag: zwei gekreuzte Klingen.
  twinStrike: (p) => {
    p.line(1, 10, 10, 1, '#e8ecf8');
    p.line(2, 1, 11, 10, '#c8ccd8');
    p.line(0, 8, 3, 11, BRASS[3]);
    p.line(9, 11, 11, 8, BRASS[3]);
  },
  // Spiegelschild.
  mirrorShield: (p) => {
    p.poly(
      [
        [1, 1],
        [11, 1],
        [10, 7],
        [6, 11],
        [2, 7],
      ],
      BRASS[2],
    );
    p.poly(
      [
        [2, 2],
        [10, 2],
        [9, 7],
        [6, 10],
        [3, 7],
      ],
      ramp('#b8d8f0')[3],
    );
    p.line(4, 3, 7, 6, '#ffffff');
  },
  // Brennender Kelch.
  burningChalice: (p) => {
    p.poly(
      [
        [2, 4],
        [10, 4],
        [8, 7],
        [4, 7],
      ],
      BRASS[3],
    );
    p.rect(5, 7, 2, 3, BRASS[2]);
    p.rect(3, 10, 6, 1, BRASS[3]);
    p.poly(
      [
        [3, 4],
        [5, 0],
        [6, 2],
        [8, 0],
        [9, 4],
      ],
      '#f07a30',
    );
    p.poly(
      [
        [5, 4],
        [6, 1],
        [7, 4],
      ],
      '#ffe66d',
    );
  },
  // Schatzkarte mit rotem Kreuz.
  treasureMap: (p) => {
    p.rect(1, 2, 10, 8, PARCH[3]);
    p.rect(1, 2, 1, 8, PARCH[1]);
    p.rect(10, 2, 1, 8, PARCH[1]);
    p.line(3, 8, 6, 5, '#8a6a4a');
    p.line(6, 5, 8, 6, '#8a6a4a');
    p.line(7, 4, 9, 6, '#c03030');
    p.line(9, 4, 7, 6, '#c03030');
  },
};

const BOOK_ICONS = {
  // Bestiarium: Alien-Kopf.
  beasts: (p) => {
    p.ball(6, 5, 5, 4.5, ramp('#9ad1d4'));
    p.ball(4, 5, 1.4, 1.8, ramp('#202030'));
    p.ball(8, 5, 1.4, 1.8, ramp('#202030'));
    p.line(3, 9, 2, 11, '#6a9a9c');
    p.line(6, 9, 6, 11, '#6a9a9c');
    p.line(9, 9, 10, 11, '#6a9a9c');
  },
  companions: (p) => COMPANION_ICONS.battleGoose(p),
  relics: (p) => RELIC_ICONS.burningChalice(p),
  // Vollendung: Krone.
  completion: (p) => {
    p.poly(
      [
        [1, 3],
        [4, 6],
        [6, 1],
        [8, 6],
        [11, 3],
        [10, 10],
        [2, 10],
      ],
      BRASS[3],
    );
    p.rect(2, 9, 9, 1, BRASS[2]);
    p.set(6, 6, '#c03030');
  },
  // Erfolge: Wachssiegel.
  achievements: (p) => {
    p.ball(6, 6, 5, 5, ramp('#a3423a'));
    p.poly(
      [
        [6, 3],
        [7, 5],
        [9, 5],
        [7.5, 7],
        [8, 9],
        [6, 8],
        [4, 9],
        [4.5, 7],
        [3, 5],
        [5, 5],
      ],
      ramp('#a3423a')[4],
    );
  },
};

export function drawUi() {
  return {
    ...Object.fromEntries(Object.entries(SKILL_ICONS).map(([id, draw]) => [`sk-${id}`, icon(draw)])),
    ...Object.fromEntries(Object.entries(COMPANION_ICONS).map(([id, draw]) => [`co-${id}`, icon(draw)])),
    ...Object.fromEntries(Object.entries(RELIC_ICONS).map(([id, draw]) => [`re-${id}`, icon(draw)])),
    ...Object.fromEntries(Object.entries(BOOK_ICONS).map(([id, draw]) => [`bk-${id}`, icon(draw)])),
    ...Object.fromEntries(Object.entries(EQ_ICONS).map(([id, draw]) => [`eq-${id}`, icon(draw)])),
    ...Object.fromEntries(Object.entries(INFO_ICONS).map(([id, draw]) => [`ic-${id}`, icon(draw)])),
    strip: strip(),
    note: note(),
    seal: seal(),
    ...Object.fromEntries(Object.entries(RESOURCE_ICONS).map(([id, draw]) => [`res-${id}`, icon(draw)])),
    ...Object.fromEntries(Object.entries(BUTTON_ICONS).map(([id, draw]) => [`btn-${id}`, icon(draw)])),
    frame: frame(),
    banner: banner(),
    medallion: medallion(),
    pouch: pouch(),
    'gear-on': wavePip(true),
    'gear-off': wavePip(false),
    ...Object.fromEntries([0, 1, 2, 3, 4].map((l) => [`hourglass-${l}`, hourglass(l)])),
    'hourglass-angry': hourglass(4, true),
  };
}
