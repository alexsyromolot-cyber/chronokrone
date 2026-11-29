/**
 * Der Erzähler unten links: Pixelfigur mit Sprechblase für die neueste Zeile.
 * Ein Klick öffnet den Verlauf (die frühere „Chronik des Erzählers“).
 */
import { t } from '../i18n';
import { narratorUrl } from './ui-icons';
import type { GameState } from '../systems/state';
import { esc } from './dom';
import { logHtml } from './panels-top';

export function narratorHtml(state: GameState): string {
  // Ein Tipp (nach einer Minute Leerlauf, systems/hints.ts) hat Vorrang vor der letzten Zeile.
  const hint = state.hint.current;
  const last = state.log.at(-1);
  const line = hint ? t(hint.key, hint.params) : last ? t(last.key, last.params) : '';
  const tipLabel = hint ? `<b class="bubble-label">${esc(t('hint.label'))}</b>` : '';
  return `<button class="narrator-figure ${hint ? 'hinting' : ''}" data-narrator aria-label="${esc(t('narrator.open'))}">
      <img src="${narratorUrl()}" alt="">
    </button>
    ${line ? `<div class="bubble ${hint ? 'tip' : ''}" data-narrator>${tipLabel}${esc(line)}</div>` : ''}`;
}

export function narratorLogHtml(state: GameState): string {
  return `<div class="narrator-log-head"><strong>${esc(t('log.title'))}</strong>
      <button class="btn small" data-narrator-close aria-label="${esc(t('narrator.close'))}">×</button></div>
    <div id="log-body">${logHtml(state)}</div>`;
}
