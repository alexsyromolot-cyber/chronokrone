import { describe, expect, it } from 'vitest';
import { ENEMIES } from '../data/enemies';
import { HUNT, SIEGE } from '../data/siege';
import Decimal from 'break_eternity.js';
import { dispatch } from './actions';
import { hordeFactor, hourCount, nightLength, startBattle, sweepEnemy, tickBattle } from './battle';
import { tileProduction } from './castle';
import { outside, rebuildGrid, spawnPoint, tileCenter } from './field';
import { newGame, tick } from './game';
import type { Enemy, GameState } from './state';
import { condition, repairCost, settleDamage, tileKey } from './structures';
import { troops } from './units';

/** Schlacht ohne Nachschub: nur Aliens, die der Test selbst hinstellt. */
function arena(): GameState {
  const s = newGame(7);
  while (s.battle) tick(s, 0.05);
  s.scene.result = null;
  expect(startBattle(s, 0)).toBeNull();
  s.battle!.toSpawn = -1e9;
  return s;
}

function alien(s: GameState, x: number, y: number, hp = 1e6): Enemy {
  const b = s.battle!;
  const e: Enemy = { id: b.nextEnemyId++, type: 'saugling', x, y, prevX: x, prevY: y, hp, maxHp: hp };
  b.enemies.push(e);
  return e;
}

const run = (s: GameState, seconds: number) => {
  for (let i = 0; i < seconds * 20 && s.battle; i++) tickBattle(s, 0.05);
};

describe('Menge eskaliert', () => {
  const total = (siege: number) => [1, 2, 3, 4, 5, 6, 7, 8].reduce((n, w) => n + hourCount(w, siege), 0);

  it('höhere Stufen schicken viel mehr Aliens, nicht nur zähere', () => {
    expect(total(0)).toBeGreaterThan(100);
    expect(total(0)).toBeLessThan(160);
    expect(total(10)).toBeGreaterThan(4000);
    // Nächte mit Elitegegner sind kürzer, bringen aber immer noch eine riesige Horde.
    expect(total(11)).toBeGreaterThan(4500);
    expect(nightLength(0)).toBe(SIEGE.nightBase);
    expect(nightLength(50)).toBe(SIEGE.nightMax);
    expect(hordeFactor(50)).toBe(SIEGE.hordeMax);
  });

  it('kommen aus allen Himmelsrichtungen und starten vor der Mauer', () => {
    const s = arena();
    const town = s.battle!.town;
    for (let a = 0; a < 16; a++) {
      const p = spawnPoint(town, (a / 16) * Math.PI * 2);
      expect(outside(town, p.x, p.y)).toBeGreaterThan(60);
    }
    s.battle!.toSpawn = 200;
    tickBattle(s, 0.05);
    const quadrants = new Set(s.battle!.enemies.map((e) => `${e.x > 0}${e.y > 0}`));
    expect(quadrants.size).toBe(4);
  });
});

describe('Truppen auf der Jagd', () => {
  it('kommen aus ihrem Gebäude, laufen weit hinaus und halten Aliens fest', () => {
    const s = arena();
    tickBattle(s, 0.05);
    const first = s.battle!.field![troops(s)[0]!.id]!;
    expect(Math.hypot(first.x, first.y)).toBeLessThan(SIEGE.tile);
    const e = alien(s, 150, 0);
    run(s, 3);
    expect(e.heldBy).toBeDefined();
    const f = s.battle!.field![e.heldBy!]!;
    expect(Math.hypot(f.x, f.y)).toBeGreaterThan(60);
    expect(e.x).toBeGreaterThan(s.battle!.town.x1);
    // Gehaltene Aliens treffen die Truppe, nicht die Mauer.
    expect(f.hp).toBeLessThan(f.maxHp);
    expect(s.battle!.wallHp).toBe(s.battle!.wallMaxHp);
  });

  it('Gefallene kommen nach einer Weile wieder – außer ihr Gebäude ist zerstört', () => {
    const s = arena();
    s.tiles.find((t) => t.x === 2 && t.y === 3)!.building = 'barracks';
    s.tiles.find((t) => t.x === 2 && t.y === 3)!.level = 1;
    s.units = [{ id: 1, classId: 'knight', level: 1, xp: 0 }];
    s.battle = null;
    startBattle(s, 0);
    const b = s.battle as unknown as NonNullable<GameState['battle']>;
    b.toSpawn = -1e9;
    tickBattle(s, 0.05);
    Object.assign(b.field![1]!, { hp: 0, down: true, wait: HUNT.respawn });
    run(s, HUNT.respawn + 0.2);
    expect(b.field![1]!.down).toBe(false);
    Object.assign(b.field![1]!, { hp: 0, down: true, wait: HUNT.respawn });
    b.structures['2,3']!.hp = 0;
    run(s, HUNT.respawn + 0.2);
    expect(b.field![1]!.down).toBe(true);
  });
});

describe('Überlauf und Hand des Königs', () => {
  it('überschüssiger Schaden springt auf Nachbarn über', () => {
    const s = arena();
    const list = [0, 1, 2, 3].map((i) => alien(s, 200 + i * 10, 0, 10));
    const far = alien(s, -300, 0, 10);
    rebuildGrid(s.battle!);
    sweepEnemy(s, list[0]!, 25, false);
    expect(s.battle!.enemies).toHaveLength(3); // zwei besiegt
    expect(list[2]!.hp).toBeLessThan(10);
    expect(far.hp).toBe(10);
  });

  it('der Schlag trifft nur in der Nähe der Maus', () => {
    const s = arena();
    const e = alien(s, 200, 0, 10);
    rebuildGrid(s.battle!);
    dispatch(s, { type: 'strike', x: 200, y: 200 });
    expect(e.hp).toBe(10);
    dispatch(s, { type: 'strike', x: 210, y: 5 });
    expect(e.hp).toBeLessThan(10);
  });
});

describe('Mauer, Gebäude und Reparatur', () => {
  it('erst fällt die Mauer, dann Gebäude; der Bergfried entscheidet', () => {
    const s = arena();
    s.units = [];
    const b = s.battle!;
    for (let i = 0; i < 30; i++) alien(s, 180, i * 4 - 60);
    run(s, 60);
    expect(b.wallHp).toBe(0);
    expect(s.battle).toBeNull();
    expect(s.lastBattle?.result).toBe('lost');
  });

  it('Schäden bremsen die Produktion, bis man repariert', () => {
    const s = arena();
    const tile = s.tiles.find((t) => t.x === 2 && t.y === 3)!;
    Object.assign(tile, { building: 'lumberHut', level: 3 });
    s.battle = null;
    startBattle(s, 0);
    const b = s.battle as unknown as NonNullable<GameState['battle']>;
    const before = tileProduction(s, tile)!.total;
    b.structures[tileKey(tile)]!.hp = 0;
    expect(settleDamage(s, b)).toBe(1);
    expect(tile.damage).toBe(1);
    expect(tileProduction(s, tile)!.total).toBeCloseTo(before * condition(tile));
    expect(condition(tile)).toBeGreaterThan(0.3);
    expect(dispatch(s, { type: 'repair', x: 2, y: 3 })).toBe('reason.battleRunning');
    s.battle = null;
    for (const id of ['gold', 'wood', 'stone'] as const) s.resources[id] = new Decimal(100);
    expect(Object.keys(repairCost(tile)).length).toBeGreaterThan(0);
    expect(dispatch(s, { type: 'repairAll' })).toBeNull();
    expect(tile.damage).toBeUndefined();
  });

  it('Sonnenaufgang gewinnt die Nacht, auch wenn noch Aliens leben', () => {
    const s = arena();
    alien(s, 400, 0);
    s.battle!.elapsed = s.battle!.night - 0.01;
    tickBattle(s, 0.05);
    expect(s.lastBattle?.result).toBe('won');
    expect(ENEMIES.saugling.wallDps).toBeGreaterThan(0);
  });

  it('Bergfried steht in der Feldmitte', () => {
    const s = arena();
    expect(tileCenter(s.battle!.town, { x: s.battle!.town.kx, y: s.battle!.town.ky })).toEqual({
      x: 0,
      y: 0,
    });
  });
});

describe('Elitegegner und Sonnenaufgang', () => {
  it('die Horde verglüht, nur der Elitegegner kämpft weiter', () => {
    const s = arena();
    const b = s.battle!;
    alien(s, 400, 0);
    alien(s, 380, 0).type = 'blechkoloss';
    b.elapsed = b.night;
    tickBattle(s, 0.05);
    expect(s.battle).not.toBeNull();
    expect(b.enemies.map((e) => e.type)).toEqual(['blechkoloss']);
  });
});
