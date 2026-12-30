/**
 * Gebäude in der Schlacht und ihre Schäden danach (Zahlen: SIEGE und DAMAGE in data/siege.ts).
 * Im Kampf: `battle.structures` (Feld „x,y“ → LP). Danach: `tile.damage` (0 = heil, 1 = Ruine).
 */
import { BUILDINGS } from '../data/buildings';
import { DAMAGE, SIEGE } from '../data/siege';
import type { MessageKey } from '../i18n/de';
import { canAfford, exceedsCap, pay, scaledCost, type Cost } from './resources';
import type { BattleState, GameState, Tile } from './state';

export const tileKey = (t: Pick<Tile, 'x' | 'y'>) => `${t.x},${t.y}`;

export function buildStructures(state: GameState, wallMax: number): BattleState['structures'] {
  const out: BattleState['structures'] = {};
  for (const t of state.tiles) {
    if (!t.building || t.level < 1) continue;
    const max = Math.max(8, wallMax * (t.building === 'keep' ? SIEGE.keepShare : SIEGE.buildingShare));
    out[tileKey(t)] = { x: t.x, y: t.y, max, hp: max * (1 - (t.damage ?? 0)), keep: t.building === 'keep' };
  }
  return out;
}

/** Steht das Gebäude noch? (Während der Nacht gebaute Gebäude zählen als heil.) */
export function structureStands(b: BattleState, tile: Pick<Tile, 'x' | 'y'>): boolean {
  const s = b.structures[tileKey(tile)];
  return !s || s.hp > 0;
}

/** Nach der Schlacht: Schäden auf die Kacheln übertragen. Der Bergfried wird umsonst geflickt. */
export function settleDamage(state: GameState, b: BattleState): number {
  let damaged = 0;
  for (const t of state.tiles) {
    const s = b.structures[tileKey(t)];
    if (!s || s.keep || !t.building) continue;
    const share = Math.min(1, Math.max(0, 1 - s.hp / s.max));
    if (share > 0.01) {
      t.damage = share;
      damaged++;
    } else delete t.damage;
  }
  return damaged;
}

/** Leistung eines Gebäudes mit Schaden (1 = volle Leistung). */
export function condition(tile: Tile): number {
  return 1 - DAMAGE.damageSlowdown * (tile.damage ?? 0);
}

export function repairCost(tile: Tile): Cost {
  if (!tile.building || !tile.damage) return {};
  const def = BUILDINGS[tile.building];
  const full = scaledCost(def.upgradeCost ?? def.baseCost, def.costGrowth, tile.level - 1);
  const cost: Cost = {};
  for (const [id, amount] of Object.entries(full) as [keyof Cost, NonNullable<Cost[keyof Cost]>][])
    cost[id] = amount.mul(DAMAGE.repairShare * tile.damage).ceil();
  return cost;
}

export function repairBlocker(state: GameState, tile: Tile): MessageKey | null {
  if (!tile.building || !tile.damage) return 'reason.done';
  if (state.battle) return 'reason.battleRunning';
  const cost = repairCost(tile);
  if (exceedsCap(state, cost)) return 'reason.exceedsCap';
  return canAfford(state, cost) ? null : 'reason.tooExpensive';
}

export function repair(state: GameState, tile: Tile): MessageKey | null {
  const blocker = repairBlocker(state, tile);
  if (blocker) return blocker;
  pay(state, repairCost(tile));
  delete tile.damage;
  return null;
}

export const damagedTiles = (state: GameState): Tile[] => state.tiles.filter((t) => t.building && t.damage);

/** Alles reparieren, was gerade bezahlbar ist – die schlimmsten Schäden zuerst. */
export function repairAll(state: GameState): MessageKey | null {
  let done = 0;
  let last: MessageKey | null = 'reason.done';
  for (const t of damagedTiles(state).sort((a, b) => (b.damage ?? 0) - (a.damage ?? 0))) {
    last = repair(state, t);
    if (last === null) done++;
  }
  return done > 0 ? null : last;
}
