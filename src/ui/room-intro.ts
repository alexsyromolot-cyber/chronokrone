/**
 * Zwischensequenz des Erzählers beim ersten Betreten eines Raums: große Erzählerfigur,
 * Titel, ein paar Sätze im Erzählerton, ein Satz Erklärung, Knopf „Betreten“.
 * Im Archiv lassen sich die Vorstellungen der schon gesehenen Räume erneut abspielen.
 */
import { ROOM_IDS, type RoomId } from '../data/rooms';
import { t, tk } from '../i18n';
import { spriteUrl } from '../render/pixel';
import { ROOM_ICONS } from '../render/icons';
import { narratorUrl } from './ui-icons';
import type { GameState } from '../systems/state';
import { esc } from './dom';
import { action } from './panels-top';

/** replay = nur ansehen (aus dem Archiv), „Betreten“ schließt dann bloß das Fenster. */
export function roomIntroHtml(room: RoomId, replay: boolean): string {
  const enter = replay ? 'data-intro-close' : action({ type: 'seeRoom', room });
  return `<div class="modal room-intro" role="dialog" aria-modal="true" aria-labelledby="room-intro-title">
    <div class="room-intro-figure"><img src="${narratorUrl()}" alt=""></div>
    <div class="room-intro-scroll">
      <div class="room-intro-head"><img src="${spriteUrl(ROOM_ICONS[room])}" alt="">
        <h2 id="room-intro-title">${esc(tk(`room.${room}`))}</h2></div>
      <p class="room-intro-text">${esc(tk(`intro.${room}.text`))}</p>
      <p class="room-intro-how">${esc(tk(`intro.${room}.how`))}</p>
      <button class="sign big" ${enter}>${esc(t('intro.enter'))}</button>
    </div>
  </div>`;
}

/** Archiv: Liste der schon vorgestellten Räume zum erneuten Abspielen. */
export function introReplayHtml(state: GameState): string {
  const seen = ROOM_IDS.filter((id) => state.roomsSeen[id]);
  if (seen.length === 0) return '';
  const items = seen
    .map(
      (id) => `<button class="intro-replay" data-intro-replay="${id}" aria-label="${esc(tk(`room.${id}`))}">
        <img src="${spriteUrl(ROOM_ICONS[id])}" alt=""><span>${esc(tk(`room.${id}`))}</span></button>`,
    )
    .join('');
  return `<h3 class="sub">${esc(t('intro.replayTitle'))}</h3><div class="intro-replays">${items}</div>`;
}
