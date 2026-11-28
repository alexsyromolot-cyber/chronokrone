import { describe, expect, it } from 'vitest';
import Decimal from 'break_eternity.js';
import { HINTS } from '../data/hints';
import { dispatch } from './actions';
import { newGame, tick } from './game';
import { nextHint } from './hints';
import type { GameState } from './state';

/** Erste Schlacht durch, Ergebnis weg: Wir stehen im Dorf. */
function village(): GameState {
  const s = newGame(5);
  while (s.battle) tick(s, 0.05);
  dispatch(s, { type: 'dismissResult' });
  s.events.timer = 1e9;
  return s;
}

function idle(s: GameState, seconds: number): void {
  for (let t = 0; t < seconds; t += 0.5) tick(s, 0.5);
}

describe('Hinweise des Erzählers', () => {
  it('kommt erst nach einer Minute Leerlauf im Dorf und verschwindet nach einer Aktion', () => {
    const s = village();
    idle(s, HINTS.idleSeconds - 5);
    expect(s.hint.current).toBeNull();
    idle(s, 6);
    expect(s.hint.current).not.toBeNull();
    // Ein Fenster schließen zählt nicht als sinnvolle Aktion …
    dispatch(s, { type: 'seeRoom', room: 'bau' });
    expect(s.hint.current).not.toBeNull();
    // … Bauen schon.
    for (const r of ['gold', 'wood', 'stone'] as const) s.resources[r] = s.resources[r].add(500);
    const tile = s.tiles.find((t) => t.unlocked && !t.building)!;
    expect(dispatch(s, { type: 'build', x: tile.x, y: tile.y, building: 'lumberHut' })).toBeNull();
    expect(s.hint.current).toBeNull();
    expect(s.hint.idle).toBe(0);
  });

  it('zählt im Kampf nicht mit', () => {
    const s = newGame(5);
    idle(s, 20);
    expect(s.hint.idle).toBe(0);
  });

  it('Skillpunkte vor Ausbau, Ausbau vor neuem Gebäude, sonst zur Mauer', () => {
    const s = village();
    // Kein Geld: bleibt nur die Schlacht.
    for (const r of Object.keys(s.resources) as (keyof typeof s.resources)[]) s.resources[r] = new Decimal(0);
    expect(nextHint(s)?.key).toBe('hint.battle');
    // Genug Geld: Ausbau des höchsten Gebäudes (der Bergfried zählt nicht).
    for (const r of ['gold', 'wood', 'stone'] as const) s.resources[r] = new Decimal(200);
    const tile = s.tiles.find((t) => t.unlocked && !t.building)!;
    dispatch(s, { type: 'build', x: tile.x, y: tile.y, building: 'lumberHut' });
    expect(nextHint(s)).toEqual({
      key: 'hint.upgrade',
      params: { building: '@building.lumberHut', level: 2 },
    });
    // Skillpunkte gehen vor.
    s.skillPoints.peasant = 2;
    s.unlocked.skills = true;
    expect(nextHint(s)?.key).toBe('hint.skills');
  });
});
