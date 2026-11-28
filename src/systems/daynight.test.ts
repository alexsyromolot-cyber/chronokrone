import { describe, expect, it } from 'vitest';
import { SEASON_LENGTH } from '../data/events';
import { dayPhase, daylight, isNight } from './daynight';
import { createInitialState } from './state';

describe('Tag und Nacht', () => {
  it('ein Tag je Jahreszeit: Aufgang, Mittag hell, Mitternacht dunkel', () => {
    const s = createInitialState(1);
    s.epochStartedAt = 0;
    s.time = 0;
    expect(daylight(s)).toBeCloseTo(0.5);
    s.time = SEASON_LENGTH / 4;
    expect(daylight(s)).toBe(1);
    expect(isNight(s)).toBe(false);
    s.time = (SEASON_LENGTH * 3) / 4;
    expect(daylight(s)).toBe(0);
    expect(isNight(s)).toBe(true);
    // Nächste Jahreszeit: wieder Morgen.
    s.time = SEASON_LENGTH + 1;
    expect(dayPhase(s)).toBeCloseTo(1 / SEASON_LENGTH);
  });
});
