/**
 * Geometrie des Schlachtfelds rund um die Stadt und schnelle Nachbarsuche.
 * Koordinaten: Bergfried = (0, 0), ein Kartenfeld = SIEGE.tile Einheiten (data/siege.ts).
 */
import { SIEGE } from '../data/siege';
import { surveyBounds } from './research';
import type { BattleState, Enemy, GameState, Tile } from './state';

/** Rechteck der Stadtmauer: außen um den erschließbaren Bereich der Karte. */
export interface Town {
  /** Kartenfeld des Bergfrieds. */
  kx: number;
  ky: number;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

export function townOf(state: GameState): Town {
  const keep = state.tiles.find((t) => t.building === 'keep') ?? state.tiles[0]!;
  const b = surveyBounds(state);
  const edge = (v: number, k: number) => (v - k) * SIEGE.tile;
  return {
    kx: keep.x,
    ky: keep.y,
    x0: edge(b.min - 0.5, keep.x),
    y0: edge(b.min - 0.5, keep.y),
    x1: edge(b.max + 0.5, keep.x),
    y1: edge(b.max + 0.5, keep.y),
  };
}

export function tileCenter(town: Town, tile: Pick<Tile, 'x' | 'y'>): { x: number; y: number } {
  return { x: (tile.x - town.kx) * SIEGE.tile, y: (tile.y - town.ky) * SIEGE.tile };
}

/** Abstand zur Mauer: > 0 außerhalb, ≤ 0 innerhalb der Stadt. */
export function outside(t: Town, x: number, y: number): number {
  return Math.max(t.x0 - x, x - t.x1, t.y0 - y, y - t.y1);
}

/** Punkt auf der Startlinie in Richtung `angle` (Mauer + Abstand). */
export function spawnPoint(t: Town, angle: number): { x: number; y: number } {
  const cx = (t.x0 + t.x1) / 2;
  const cy = (t.y0 + t.y1) / 2;
  const hx = (t.x1 - t.x0) / 2 + SIEGE.spawnGap;
  const hy = (t.y1 - t.y0) / 2 + SIEGE.spawnGap;
  const dx = Math.cos(angle);
  const dy = Math.sin(angle);
  const k = Math.min(hx / Math.max(1e-6, Math.abs(dx)), hy / Math.max(1e-6, Math.abs(dy)));
  // Ecken etwas abrunden, sonst müssten Aliens aus der Diagonale viel weiter laufen.
  const r = Math.min(k, Math.max(hx, hy) * 1.15);
  return { x: cx + dx * r, y: cy + dy * r };
}

/** Zellengröße des Suchrasters. */
const CELL = 40;
const key = (cx: number, cy: number) => (cx + 500) * 1000 + cy + 500;

/** Suchraster über alle Aliens – einmal pro Tick gebaut, nie gespeichert. */
export class EnemyGrid {
  private readonly cells = new Map<number, Enemy[]>();
  readonly byId = new Map<number, Enemy>();

  constructor(enemies: Enemy[]) {
    for (const e of enemies) this.add(e);
  }

  add(e: Enemy): void {
    const k = key(Math.floor(e.x / CELL), Math.floor(e.y / CELL));
    const cell = this.cells.get(k);
    if (cell) cell.push(e);
    else this.cells.set(k, [e]);
    this.byId.set(e.id, e);
  }

  /** Alle lebenden Aliens im Umkreis r. */
  near(x: number, y: number, r: number, visit: (e: Enemy, dist2: number) => void): void {
    const r2 = r * r;
    const x1 = Math.floor((x + r) / CELL);
    const y1 = Math.floor((y + r) / CELL);
    for (let cx = Math.floor((x - r) / CELL); cx <= x1; cx++) {
      for (let cy = Math.floor((y - r) / CELL); cy <= y1; cy++) {
        const cell = this.cells.get(key(cx, cy));
        if (!cell) continue;
        for (const e of cell) {
          if (e.hp <= 0) continue;
          const d2 = (e.x - x) ** 2 + (e.y - y) ** 2;
          if (d2 <= r2) visit(e, d2);
        }
      }
    }
  }

  /** Nächstes lebendes Alien; `cost` kann Ziele unattraktiver machen (z. B. schon gejagte). */
  nearest(x: number, y: number, r: number, cost?: (e: Enemy) => number): Enemy | undefined {
    let best: Enemy | undefined;
    let bd = Infinity;
    this.near(x, y, r, (e, d2) => {
      const d = Math.sqrt(d2) + (cost ? cost(e) : 0);
      if (d < bd) {
        bd = d;
        best = e;
      }
    });
    return best;
  }
}

const grids = new WeakMap<BattleState, EnemyGrid>();

export function rebuildGrid(b: BattleState): EnemyGrid {
  const g = new EnemyGrid(b.enemies);
  grids.set(b, g);
  return g;
}

/** Raster des laufenden Ticks (Klicks und Zauber kommen zwischen zwei Ticks). */
export function gridOf(b: BattleState): EnemyGrid {
  return grids.get(b) ?? rebuildGrid(b);
}
