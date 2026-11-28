/**
 * Tag und Nacht (rein optisch): ein ganzer Tag dauert eine Jahreszeit (SEASON_LENGTH).
 * Jede Jahreszeit beginnt mit Sonnenaufgang; die erste Hälfte ist Tag, die zweite Nacht.
 * Auf die Produktion wirkt das nicht – das tun nur die Jahreszeiten selbst.
 */
import { SEASON_LENGTH } from '../data/events';
import type { GameState } from './state';

/** Anteil des laufenden Tages, 0 = Sonnenaufgang, 0,5 = Sonnenuntergang. */
export function dayPhase(state: GameState): number {
  const t = (state.time - state.epochStartedAt) % SEASON_LENGTH;
  return (t < 0 ? t + SEASON_LENGTH : t) / SEASON_LENGTH;
}

/**
 * Helligkeit 0 (tiefe Nacht) bis 1 (heller Tag). Sonnenhöhe = sin(2π·Phase); doppelt
 * verstärkt und um 0,5 verschoben, damit Morgen- und Abenddämmerung kurz bleiben.
 */
export function daylight(state: GameState): number {
  const sun = Math.sin(2 * Math.PI * dayPhase(state));
  return Math.min(1, Math.max(0, sun * 2 + 0.5));
}

export function isNight(state: GameState): boolean {
  return dayPhase(state) >= 0.5;
}
