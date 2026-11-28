/**
 * Füllt die Räume des Dorfs mit ihren (vorerst unveränderten) Panels. Es wird nur der offene
 * Raum neu geschrieben – „pro Raum ist nur sichtbar, was dort gebraucht wird“, und es spart Arbeit.
 */
import type { RoomId } from '../data/rooms';
import { SPELL_IDS } from '../data/spells';
import { t } from '../i18n';
import { spellLevel } from '../systems/spells';
import type { GameState } from '../systems/state';
import { statsHtml } from './achievements-panel';
import { castleHtml, type CastleUi } from './castle-panel';
import { chronicleHtml } from './chronicle-panel';
import { el, esc, setHtml } from './dom';
import { loopHtml } from './loop-panel';
import { marketHtml } from './market-panel';
import { ordersHtml, ordersLogHtml } from './orders-panel';
import { wallUpgradeHtml } from './panels-top';
import { unitsHtml } from './people-panels';
import { researchHtml } from './research-panel';
import { skillsHtml, type DrillUi } from './skills-panel';
import { introReplayHtml } from './room-intro';
import { bookHtml, type BookUi } from './treasury-book';
import { spellbookHtml } from './spells-panel';
import { timeMachineHtml } from './timemachine-panel';

/** UI-Zustände der Räume (nicht gespeichert), gehalten in main.ts. */
export interface RoomUis {
  castle: CastleUi;
  drill: DrillUi;
  book: BookUi;
}

export type Reveal = (panel: HTMLElement, visible: boolean) => void;

/** Raum-Container ein-/ausblenden; gibt true zurück, wenn der Raum gerade neu geöffnet wurde. */
export function showRoom(room: RoomId | null, reducedMotion: boolean): boolean {
  let opened = false;
  for (const node of document.querySelectorAll<HTMLElement>('#rooms .room')) {
    const visible = node.dataset.room === room;
    if (node.hidden === !visible) continue;
    node.hidden = !visible;
    if (visible) {
      opened = true;
      if (!reducedMotion) {
        node.classList.add('room-enter');
        node.addEventListener('animationend', () => node.classList.remove('room-enter'), { once: true });
      }
    }
  }
  return opened;
}

export function renderRoom(state: GameState, room: RoomId | null, ui: RoomUis, reveal: Reveal): void {
  switch (room) {
    case 'bau':
      setHtml(el('#castle-body'), castleHtml(state, ui.castle));
      reveal(el('#wall-panel'), !!state.unlocked.wall);
      if (state.unlocked.wall) setHtml(el('#wall-body'), wallUpgradeHtml(state));
      break;
    case 'kaserne':
      setHtml(el('#units-body'), unitsHtml(state));
      break;
    case 'uebung':
      setHtml(el('#skills-body'), skillsHtml(state, ui.drill));
      break;
    case 'bibliothek':
      setHtml(el('#research-body'), researchHtml(state));
      break;
    case 'werkstatt':
      setHtml(el('#timemachine-body'), timeMachineHtml(state));
      break;
    case 'thronsaal': {
      reveal(el('#orders'), !!state.unlocked.orders);
      if (state.unlocked.orders) {
        setHtml(el('#orders-body'), ordersHtml(state));
        setHtml(el('#orders-log'), ordersLogHtml(state));
      }
      const anySpell = SPELL_IDS.some((id) => spellLevel(state, id) > 0);
      reveal(el('#spells'), anySpell);
      if (anySpell) setHtml(el('#spells-body'), spellbookHtml(state));
      break;
    }
    case 'markt': {
      const built = state.tiles.some((tile) => tile.building === 'market' && tile.level > 0);
      setHtml(
        el('#market-body'),
        built ? marketHtml(state) : `<p class="hint">${esc(t('room.marketBuild'))}</p>`,
      );
      break;
    }
    case 'schatzkammer':
      setHtml(el('#treasury-body'), bookHtml(state, ui.book));
      // Umblättern: Die Klasse kommt nachträglich ans fertige Element. Stünde sie im HTML,
      // würde das nächste Zeichnen ohne sie die Seite austauschen und die Animation abbrechen.
      if (ui.book.turn) {
        document.querySelector('.book-spread')?.classList.add(`turn-${ui.book.turn}`);
        ui.book.turn = null;
      }
      break;
    case 'chronik': {
      const chronicle = state.totalShards > 0;
      reveal(el('#chronicle'), chronicle);
      if (chronicle) setHtml(el('#chronicle-body'), chronicleHtml(state));
      const loop = state.finale.wins > 0 || state.loop.count > 0;
      reveal(el('#loop'), loop);
      if (loop) setHtml(el('#loop-body'), loopHtml(state));
      break;
    }
    case 'archiv':
      setHtml(el('#stats-body'), statsHtml(state) + introReplayHtml(state));
      break;
    case null:
      break;
  }
}
