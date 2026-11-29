import { describe, expect, it } from 'vitest';
import { BATTLE, ENEMIES } from '../data/enemies';
import { MELEE_FIELD } from '../data/units';
import { startBattle, tickBattle } from './battle';
import { newGame, tick } from './game';
import { isMelee, meleeMaxHp, meleePost } from './melee';
import type { Enemy, GameState } from './state';
import { troops } from './units';

/** Schlacht ohne Wellen-Nachschub: nur die Aliens, die der Test selbst hinstellt. */
function arena(): GameState {
  const s = newGame(7);
  while (s.battle) tick(s, 0.05);
  s.scene.result = null;
  expect(startBattle(s, 0)).toBeNull();
  const b = s.battle!;
  b.waveTimer = 1e9;
  b.toSpawn = 0;
  b.wave = 1;
  b.clearedWaves = 0;
  return s;
}

function alien(s: GameState, x: number, hp = 1e6): Enemy {
  const b = s.battle!;
  const e: Enemy = { id: b.nextEnemyId++, type: 'saugling', x, prevX: x, lane: 0, hp, maxHp: hp };
  b.enemies.push(e);
  return e;
}

describe('Nahkampf vor der Mauer', () => {
  it('Bauern sind Nahkämpfer und stehen zu Beginn auf ihrem Posten vor dem Tor', () => {
    const s = arena();
    const melee = troops(s).filter(isMelee);
    expect(melee.length).toBeGreaterThan(0);
    tickBattle(s, 0.05);
    melee.forEach((u, k) => {
      const f = s.battle!.field![u.id]!;
      expect(f.x).toBeCloseTo(meleePost(k), 0);
      expect(f.hp).toBe(meleeMaxHp(s, u));
    });
  });

  it('laufen einem Alien in Reichweite der Leine entgegen und halten es fest', () => {
    const s = arena();
    const e = alien(s, BATTLE.wallX + 60);
    for (let i = 0; i < 60; i++) tickBattle(s, 0.05);
    // Festgehalten: es ist nicht bis zur Mauer gekommen und wird gehalten.
    expect(e.x).toBeGreaterThan(BATTLE.wallX + 30);
    expect(e.heldBy).toBeDefined();
    const holder = s.battle!.field![e.heldBy!]!;
    expect(Math.abs(holder.x - e.x)).toBeLessThanOrEqual(MELEE_FIELD.contact);
  });

  it('festgehaltene Aliens treffen den Nahkämpfer statt der Mauer', () => {
    const s = arena();
    const e = alien(s, BATTLE.wallX + 40);
    for (let i = 0; i < 40; i++) tickBattle(s, 0.05);
    expect(e.heldBy).toBeDefined();
    const wall = s.battle!.wallHp;
    const f = s.battle!.field![e.heldBy!]!;
    const before = f.hp;
    for (let i = 0; i < 20; i++) tickBattle(s, 0.05);
    expect(s.battle!.wallHp).toBe(wall);
    expect(f.hp).toBeLessThan(before);
  });

  it('läuft nie weiter hinaus als die Leine', () => {
    const s = arena();
    alien(s, BATTLE.wallX + MELEE_FIELD.leash + MELEE_FIELD.contact - 1);
    for (let i = 0; i < 200; i++) tickBattle(s, 0.05);
    for (const f of Object.values(s.battle!.field!)) {
      expect(f.x).toBeLessThanOrEqual(BATTLE.wallX + MELEE_FIELD.leash);
    }
  });

  it('fällt bei 0 LP nur für diese Verteidigung und lässt seine Aliens frei', () => {
    const s = arena();
    const e = alien(s, BATTLE.wallX + 30);
    for (let i = 0; i < 20; i++) tickBattle(s, 0.05);
    const id = e.heldBy!;
    expect(id).toBeDefined();
    s.battle!.field![id]!.hp = 0.001;
    tickBattle(s, 0.05);
    const f = s.battle!.field![id]!;
    expect(f.down).toBe(true);
    expect(s.fx.some((x) => x.kind === 'unitDown' && x.unitId === id)).toBe(true);
    // Ein Gefallener schlägt nicht mehr zu und hält niemanden mehr.
    for (let i = 0; i < 10; i++) tickBattle(s, 0.05);
    expect(Object.values(s.battle!.enemies).every((x) => x.heldBy !== id)).toBe(true);
    // Die Einheit selbst bleibt erhalten; in der nächsten Schlacht ist sie wieder voll da.
    expect(s.units.some((u) => u.id === id)).toBe(true);
    s.battle = null;
    s.scene.result = null;
    expect(startBattle(s, 0)).toBeNull();
    tickBattle(s, 0.05);
    expect(s.battle!.field![id]!.down).toBe(false);
  });

  it('Aliens ohne Halter greifen wie gewohnt die Mauer an', () => {
    const s = arena();
    // Alle Nahkämpfer gefallen: das Alien läuft zur Mauer durch und beschädigt sie.
    tickBattle(s, 0.05);
    for (const f of Object.values(s.battle!.field!)) f.down = true;
    const e = alien(s, BATTLE.wallX + 5);
    const wall = s.battle!.wallHp;
    for (let i = 0; i < 40; i++) tickBattle(s, 0.05);
    expect(e.x).toBe(BATTLE.wallX);
    expect(s.battle!.wallHp).toBeLessThan(wall);
    expect(ENEMIES.saugling.wallDps).toBeGreaterThan(0);
  });
});

describe('Fernschüsse', () => {
  it('Schaden zählt erst beim Einschlag, und tote Ziele werden nicht doppelt beschossen', async () => {
    const { fireShot, pendingDamage, tickShots } = await import('./shots');
    const s = arena();
    const e = alien(s, BATTLE.wallX + 100, 10);
    const b = s.battle!;
    const hits: number[] = [];
    fireShot(b, e, 10, 0, 0);
    expect(pendingDamage(b, e.id)).toBe(10);
    tickShots(s, b, BATTLE.shotFlight / 2, (_s, _e, a) => hits.push(a));
    expect(hits).toEqual([]);
    tickShots(s, b, BATTLE.shotFlight, (_s, _e, a) => hits.push(a));
    expect(hits).toEqual([10]);
    expect(pendingDamage(b, e.id)).toBe(0);
  });
});
