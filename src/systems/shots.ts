/**
 * Fliegende Schüsse der Fernkämpfer (Pfeile, Zauber): Der Schaden zählt erst beim Einschlag,
 * BATTLE.shotFlight Sekunden nach dem Abschuss – so passt die Zahl zum Pfeil, der ankommt.
 *
 * Damit mehrere Schützen nicht alle auf ein Alien zielen, das schon tödlich getroffen ist, zählt
 * `pendingDamage` den Schaden, der noch in der Luft ist. Stirbt das Ziel vorher (z. B. durch einen
 * Klick), geht der Schuss ins Leere.
 */
import { BATTLE as B } from '../data/enemies';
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

/** Schaden, der gerade auf dieses Alien zufliegt. */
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
  for (const s of landed) {
    const target = b.enemies.find((e) => e.id === s.targetId);
    if (!target) continue;
    // Nachbarn vor dem Haupttreffer auswählen, damit ein sterbendes Ziel die Liste nicht verändert.
    const splashed =
      s.splash > 0 ? b.enemies.filter((e) => e !== target && Math.abs(e.x - target.x) <= s.splash) : [];
    if (s.crit) state.fx.push({ kind: 'crit', x: target.x, lane: target.lane });
    damage(state, target, s.dmg);
    for (const e of splashed) damage(state, e, s.dmg * s.splashShare);
    if (!state.battle) return;
  }
}
