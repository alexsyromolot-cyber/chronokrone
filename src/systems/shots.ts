/**
 * Fliegende Schüsse der Fernkämpfer (Pfeile, Zauber): Der Schaden zählt erst beim Einschlag,
 * BATTLE.shotFlight Sekunden nach dem Abschuss – so passt die Zahl zum Pfeil, der ankommt.
 *
 * Damit mehrere Schützen nicht alle auf ein Alien zielen, das schon tödlich getroffen ist, zählt
 * `pendingDamage` den Schaden, der noch in der Luft ist. Stirbt das Ziel vorher (z. B. durch einen
 * Klick), geht der Schuss ins Leere.
 */
import { BATTLE as B } from '../data/enemies';
import { gridOf } from './field';
import type { BattleState, Enemy, GameState } from './state';

/** Schaden auf ein Alien anwenden (aus battle.ts übergeben – vermeidet einen Import-Kreis). */
export type DamageFn = (state: GameState, enemy: Enemy, amount: number) => void;

export function fireShot(
  b: BattleState,
  target: Enemy,
  dmg: number,
  splash: number,
  splashShare: number,
  crit = false,
): void {
  (b.shots ??= []).push({ targetId: target.id, dmg, splash, splashShare, t: B.shotFlight, crit });
}

/** Schaden, der gerade auf jedes Alien zufliegt (id → Summe). */
export function incoming(b: BattleState): Map<number, number> {
  const sum = new Map<number, number>();
  for (const s of b.shots ?? []) sum.set(s.targetId, (sum.get(s.targetId) ?? 0) + s.dmg);
  return sum;
}

/** Schaden, der gerade auf dieses eine Alien zufliegt. */
export function pendingDamage(b: BattleState, enemyId: number): number {
  let sum = 0;
  for (const s of b.shots ?? []) if (s.targetId === enemyId) sum += s.dmg;
  return sum;
}

/** Schüsse weiterfliegen lassen; angekommene treffen ihr Ziel und – bei Flächenschaden – dessen Nachbarn. */
export function tickShots(state: GameState, b: BattleState, dt: number, damage: DamageFn): void {
  if (!b.shots?.length) return;
  const landed = b.shots.filter((s) => (s.t -= dt) <= 0);
  b.shots = b.shots.filter((s) => s.t > 0);
  const grid = gridOf(b);
  for (const s of landed) {
    const target = grid.byId.get(s.targetId);
    if (!target || target.hp <= 0) continue;
    // Nachbarn vor dem Haupttreffer auswählen, damit ein sterbendes Ziel die Auswahl nicht verändert.
    const splashed: Enemy[] = [];
    if (s.splash > 0)
      grid.near(target.x, target.y, s.splash, (e) => {
        if (e !== target) splashed.push(e);
      });
    if (s.crit) state.fx.push({ kind: 'crit', x: target.x, y: target.y });
    damage(state, target, s.dmg);
    for (const e of splashed) if (e.hp > 0) damage(state, e, s.dmg * s.splashShare);
    if (!state.battle) return;
  }
}
