/**
 * Truppen auf der Jagd (Alex, 30.12.2026): Sie kommen aus ihrem Ausbildungsgebäude, suchen sich
 * selbst Aliens und kämpfen dort, wo sie gerade stehen. Keine Aufstellung, keine Leine.
 *
 * Nahkämpfer halten Aliens in Kontaktweite fest, Fernkämpfer bleiben auf Abstand. Jede Truppe hat
 * eigene Lebenspunkte. Gefallene treten nach HUNT.respawn Sekunden wieder aus ihrem Gebäude –
 * außer es wurde zerstört. Dauerhaft verloren geht niemand.
 *
 * Der Zustand liegt in `battle.field` (unit.id → FieldUnit) und verschwindet mit der Schlacht.
 */
import { ENEMIES } from '../data/enemies';
import { HUNT } from '../data/siege';
import { CLASSES, MELEE_FIELD as M, MELEE_RANGE } from '../data/units';
import { gridOf, tileCenter } from './field';
import { globalBonus } from './skills';
import type { BattleState, Enemy, FieldUnit, GameState, Unit } from './state';
import { structureStands } from './structures';
import { attributesOf, troops } from './units';

/** Nahkämpfer = Klasse mit Grundreichweite bis MELEE_RANGE (Reichweiten-Skills ändern das nicht). */
export function isMelee(unit: Unit): boolean {
  return CLASSES[unit.classId].range <= MELEE_RANGE;
}

/** LP = (hpBase + hpPerEnd × Ausdauer) × (1 + Mauer-LP-Boni). */
export function unitMaxHp(state: GameState, unit: Unit): number {
  const end = attributesOf(unit, state).end;
  return Math.round((M.hpBase + M.hpPerEnd * end) * (1 + globalBonus(state, 'wallHpMult')));
}

export function fieldOf(b: BattleState, unitId: number): FieldUnit | null {
  return b.field?.[unitId] ?? null;
}

/** Kämpft diese Truppe gerade mit (draußen und auf den Beinen)? */
export function isActive(f: FieldUnit | null): f is FieldUnit {
  return !!f && !f.down && f.wait <= 0;
}

/** Tor, aus dem eine Truppe kommt: ihr Ausbildungsgebäude, sonst Kaserne, sonst Bergfried. */
export function homeOf(state: GameState, b: BattleState, unit: Unit): { x: number; y: number; id: string } {
  const wanted = [CLASSES[unit.classId].requires ?? 'barracks', 'keep'];
  for (const id of wanted) {
    const tiles = state.tiles.filter((t) => t.building === id && structureStands(b, t));
    if (tiles.length) {
      const tile = tiles[unit.id % tiles.length]!;
      return { ...tileCenter(b.town, tile), id };
    }
  }
  return { x: 0, y: 0, id: 'keep' };
}

function emerge(state: GameState, b: BattleState, unit: Unit, wait: number): FieldUnit {
  const home = homeOf(state, b, unit);
  const hp = unitMaxHp(state, unit);
  // Kleiner fester Versatz je Einheit, damit nicht alle genau übereinander aus dem Tor treten.
  const x = home.x + ((unit.id * 7) % 11) - 5;
  const y = home.y + 12 + ((unit.id * 5) % 9) - 4;
  return { x, y, prevX: x, prevY: y, hp, maxHp: hp, down: false, target: null, wait, think: 0 };
}

/** Bewegung, Zielwahl und Festhalten für alle Truppen. Läuft vor der Bewegung der Aliens. */
export function tickHunt(state: GameState, b: BattleState, dt: number): void {
  const field = (b.field ??= {});
  const grid = gridOf(b);
  for (const e of b.enemies) delete e.heldBy;
  const hunted = new Map<number, number>();
  for (const id in field) {
    const t = field[id]!.target;
    if (t !== null) hunted.set(t, (hunted.get(t) ?? 0) + 1);
  }
  const leaving = new Map<string, number>();
  const cap = Math.max(HUNT.holdPerUnit, Math.round(HUNT.holdPerUnit / b.thin));

  for (const unit of troops(state)) {
    let f = field[unit.id];
    if (!f) {
      const gate = CLASSES[unit.classId].requires ?? 'barracks';
      const n = leaving.get(gate) ?? 0;
      leaving.set(gate, n + 1);
      f = field[unit.id] = emerge(state, b, unit, n * HUNT.stagger);
    }
    f.prevX = f.x;
    f.prevY = f.y;
    if (f.down) {
      f.wait -= dt;
      // Ohne Ausbildungsgebäude (zerstört) gibt es bis zum Morgen keinen Nachschub.
      const gate = CLASSES[unit.classId].requires;
      const tile = gate ? state.tiles.find((t) => t.building === gate) : undefined;
      if (f.wait <= 0 && (!tile || structureStands(b, tile))) field[unit.id] = emerge(state, b, unit, 0);
      continue;
    }
    if (f.wait > 0) {
      f.wait -= dt;
      continue;
    }

    // Ziel: das nächste Alien; schon gejagte zählen als etwas weiter weg, damit sich alle verteilen.
    f.think -= dt;
    let target = f.target === null ? undefined : grid.byId.get(f.target);
    if (!target || target.hp <= 0 || f.think <= 0) {
      f.think = HUNT.think;
      const cost = (e: Enemy) => (e.id === f!.target ? 0 : (hunted.get(e.id) ?? 0) * 14);
      target = grid.nearest(f.x, f.y, 90, cost) ?? grid.nearest(f.x, f.y, 600, cost);
      f.target = target?.id ?? null;
      if (target) hunted.set(target.id, (hunted.get(target.id) ?? 0) + 1);
    }
    if (target) {
      const dx = target.x - f.x;
      const dy = target.y - f.y;
      const dist = Math.hypot(dx, dy) || 1;
      const stop = isMelee(unit) ? HUNT.contact * 0.8 : CLASSES[unit.classId].range * HUNT.keepDistance;
      if (dist > stop) {
        const step = Math.min(HUNT.speed * dt, dist - stop);
        f.x += (dx / dist) * step;
        f.y += (dy / dist) * step;
      }
    }
    // Festhalten: Aliens in Kontaktweite kämpfen mit der Truppe statt weiterzulaufen.
    let held = 0;
    grid.near(f.x, f.y, HUNT.contact, (e) => {
      if (held < cap && e.heldBy === undefined) {
        e.heldBy = unit.id;
        held++;
      }
    });
  }
}

/**
 * Ein festgehaltenes Alien trifft seine Truppe. Gibt false zurück, wenn es niemand (mehr) festhält –
 * dann läuft es weiter bzw. greift die Mauer an.
 */
export function alienHitsHolder(
  state: GameState,
  b: BattleState,
  e: Enemy,
  enrage: number,
  dt: number,
): boolean {
  if (e.heldBy === undefined) return false;
  const f = b.field?.[e.heldBy] ?? null;
  if (!isActive(f)) return false;
  const thin = ENEMIES[e.type].elite ? 1 : b.thin;
  f.hp -= ENEMIES[e.type].wallDps * thin * M.alienDpsFactor * enrage * dt;
  if (f.hp <= 0) {
    f.hp = 0;
    f.down = true;
    f.target = null;
    f.wait = HUNT.respawn;
    state.fx.push({ kind: 'unitDown', unitId: e.heldBy });
  }
  return true;
}
