/**
 * Nahkämpfer auf dem Feld vor der Mauer (Regeln und Zahlen: MELEE_FIELD in data/units.ts).
 *
 * Fernkämpfer stehen auf dem Wehrgang und schießen wie bisher von der Mauerkante aus.
 * Nahkämpfer haben eigene Lebenspunkte, laufen dem vordersten Alien entgegen (höchstens bis zur
 * Leine), halten Aliens fest und kämpfen mit ihnen. Festgehaltene Aliens laufen nicht weiter und
 * treffen den Nahkämpfer statt der Mauer. Bei 0 LP fällt er für den Rest dieser Verteidigung.
 *
 * Der Zustand liegt in `battle.field` (unit.id → FieldUnit) und verschwindet mit der Schlacht –
 * gefallene Truppen sind in der nächsten Schlacht also wieder da.
 */
import { BATTLE as B, ENEMIES } from '../data/enemies';
import { CLASSES, MELEE_FIELD as M, MELEE_RANGE } from '../data/units';
import { globalBonus } from './skills';
import type { BattleState, Enemy, FieldUnit, GameState, Unit } from './state';
import { attributesOf, troops } from './units';

/** Nahkämpfer = Klasse mit Grundreichweite bis MELEE_RANGE (Reichweiten-Skills ändern das nicht). */
export function isMelee(unit: Unit): boolean {
  return CLASSES[unit.classId].range <= MELEE_RANGE;
}

/** LP = (hpBase + hpPerEnd × Ausdauer) × (1 + Mauer-LP-Boni). */
export function meleeMaxHp(state: GameState, unit: Unit): number {
  const end = attributesOf(unit, state).end;
  return Math.round((M.hpBase + M.hpPerEnd * end) * (1 + globalBonus(state, 'wallHpMult')));
}

/** Grundposition des k-ten Nahkämpfers vor dem Tor (drei nebeneinander, dann wieder von vorn). */
export function meleePost(k: number): number {
  return B.wallX + 8 + (k % 3) * 15;
}

/** Feldzustand des Nahkämpfers oder null (Fernkämpfer, oder Schlacht noch nicht angelaufen). */
export function fieldOf(b: BattleState, unitId: number): FieldUnit | null {
  return b.field?.[unitId] ?? null;
}

/**
 * Ein Tick für alle Nahkämpfer: Feldzustand anlegen, zum Ziel oder zurück zum Posten laufen und
 * Aliens in Kontaktweite festhalten. Läuft vor der Bewegung der Aliens.
 */
export function tickMelee(state: GameState, b: BattleState, dt: number): void {
  const field = (b.field ??= {});
  const melee = troops(state).filter(isMelee);
  for (const e of b.enemies) delete e.heldBy;
  // Schon vergebene Ziele: Nahkämpfer verteilen sich auf verschiedene Aliens, solange es genug gibt.
  const taken = new Set<number>();

  melee.forEach((unit, k) => {
    const post = meleePost(k);
    const hp = meleeMaxHp(state, unit);
    const f = (field[unit.id] ??= { x: post, prevX: post, hp, maxHp: hp, down: false, target: null });
    f.prevX = f.x;
    if (f.down) return;

    // Ziel: das bisherige, solange es lebt und in Reichweite der Leine ist; sonst das vorderste
    // Alien, das noch niemand angeht – und erst wenn alle vergeben sind, das vorderste überhaupt.
    const reachable = (e: Enemy) => e.hp > 0 && e.x <= B.wallX + M.leash + M.contact;
    let target = b.enemies.find((e) => e.id === f.target && reachable(e) && !taken.has(e.id));
    if (!target) {
      for (const e of b.enemies)
        if (reachable(e) && !taken.has(e.id) && (!target || e.x < target.x)) target = e;
    }
    if (!target) {
      for (const e of b.enemies) if (reachable(e) && (!target || e.x < target.x)) target = e;
    }
    f.target = target?.id ?? null;
    if (target) taken.add(target.id);

    // Laufen: eine Kontaktlänge vor das Ziel – die Figuren berühren sich, statt ineinander zu stehen –
    // je nach Platz in der Reihe etwas versetzt, damit niemand genau
    // übereinander steht), nie weiter als die Leine und nie hinter die Mauerkante.
    const goal = target
      ? Math.max(B.wallX + 2, Math.min(B.wallX + M.leash, target.x - M.contact) - (k % 3) * 6)
      : post;
    const step = M.speed * dt;
    f.x = Math.abs(goal - f.x) <= step ? goal : f.x + Math.sign(goal - f.x) * step;

    // Festhalten: die nächsten noch freien Aliens in Kontaktweite, höchstens holdPerUnit.
    const near = b.enemies
      .filter((e) => e.heldBy === undefined && Math.abs(e.x - f.x) <= M.contact)
      .sort((a, c) => Math.abs(a.x - f.x) - Math.abs(c.x - f.x))
      .slice(0, M.holdPerUnit);
    for (const e of near) e.heldBy = unit.id;
  });
}

/**
 * Ein festgehaltenes Alien trifft seinen Nahkämpfer. Gibt false zurück, wenn es niemand (mehr)
 * festhält – dann greift es wie gewohnt die Mauer an.
 */
export function alienHitsHolder(
  state: GameState,
  b: BattleState,
  e: Enemy,
  enrage: number,
  dt: number,
): boolean {
  if (e.heldBy === undefined) return false;
  const f = b.field?.[e.heldBy];
  if (!f || f.down) return false;
  f.hp -= ENEMIES[e.type].wallDps * M.alienDpsFactor * enrage * dt;
  if (f.hp <= 0) {
    f.hp = 0;
    f.down = true;
    f.target = null;
    state.fx.push({ kind: 'unitDown', unitId: e.heldBy });
    // Alle Aliens, die er hielt, sind frei.
    for (const other of b.enemies) if (other.heldBy === e.heldBy) delete other.heldBy;
  }
  return true;
}
