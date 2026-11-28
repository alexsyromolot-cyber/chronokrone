/**
 * Hinweise des Erzählers: Leerlauf zählen, nach HINTS.idleSeconds einen passenden Tipp wählen.
 * Reine Logik ohne DOM; die Sprechblase zeigt `state.hint.key`, solange er gesetzt ist.
 */
import { BUILDINGS, type BuildingId } from '../data/buildings';
import { HINT_NEUTRAL_ACTIONS, HINTS } from '../data/hints';
import { RESEARCH } from '../data/research';
import { SKILLS } from '../data/skills';
import { CLASS_ORDER } from '../data/units';
import type { MessageKey } from '../i18n/de';
import { startBattleBlocker } from './battle';
import { buildCost, buildingAvailable, upgradeBlocker } from './castle';
import { canAfford, exceedsCap } from './resources';
import { researchBlocker } from './research';
import { isPaused, phase } from './scene';
import { skillBlocker } from './skills';
import type { GameState } from './state';
import { recruitBlocker } from './units';

export interface Hint {
  key: MessageKey;
  /** Werte mit „@“ vorne sind Textschlüssel (wie im Log), z. B. '@building.lumberHut'. */
  params: Record<string, string | number>;
}

/** Der nächste sinnvolle Schritt – oder null, wenn gerade wirklich nichts geht. */
export function nextHint(state: GameState): Hint | null {
  // 1. Skillpunkte kosten nichts – die zuerst.
  for (const c of CLASS_ORDER) {
    if (state.skillPoints[c] <= 0) continue;
    if (SKILLS.some((s) => s.classId === c && skillBlocker(state, s.id) === null))
      return { key: 'hint.skills', params: { cls: `@class.${c}`, n: state.skillPoints[c] } };
  }
  // 2. Ausbau: das höchste Gebäude, das sich gerade leisten lässt (Meilensteine winken).
  const upgradable = state.tiles
    .filter((t) => t.building && t.building !== 'keep' && upgradeBlocker(state, t) === null)
    .sort((a, b) => b.level - a.level)[0];
  if (upgradable?.building)
    return {
      key: 'hint.upgrade',
      params: { building: `@building.${upgradable.building}`, level: upgradable.level + 1 },
    };
  // 3. Forschung, die bezahlbar ist.
  const research = RESEARCH.find((r) => researchBlocker(state, r.id) === null);
  if (research) return { key: 'hint.research', params: { name: `@research.${research.id}` } };
  // 4. Neue Leute.
  const cls = CLASS_ORDER.find((c) => recruitBlocker(state, c) === null);
  if (cls) return { key: 'hint.recruit', params: { cls: `@class.${cls}` } };
  // 5. Ein neues Gebäude auf einem freien Feld.
  if (state.tiles.some((t) => t.unlocked && !t.building)) {
    const id = (Object.keys(BUILDINGS) as BuildingId[]).find((b) => {
      const cost = buildCost(state, b);
      return buildingAvailable(state, b) === null && canAfford(state, cost) && !exceedsCap(state, cost);
    });
    if (id) return { key: 'hint.build', params: { building: `@building.${id}` } };
  }
  // 6. Sonst: Beute holen.
  if (startBattleBlocker(state, state.siegeLevel) === null) return { key: 'hint.battle', params: {} };
  return null;
}

/** Leerlauf zählt nur im Dorf und nicht, solange ein Ereignis das Spiel anhält. */
export function tickHints(state: GameState, dt: number): void {
  if (phase(state) !== 'village' || isPaused(state)) return;
  state.hint.idle += dt;
  if (state.hint.idle >= HINTS.idleSeconds && !state.hint.current) {
    state.hint.current = nextHint(state);
    // Nichts zu raten? Dann erst in einer Minute wieder nachsehen.
    if (!state.hint.current) state.hint.idle = 0;
  }
}

/** Nach einer erfolgreichen Aktion: Zähler zurück, Hinweis weg (außer bei reiner Bedienung). */
export function noteAction(state: GameState, type: string): void {
  if ((HINT_NEUTRAL_ACTIONS as readonly string[]).includes(type)) return;
  state.hint.idle = 0;
  state.hint.current = null;
}
