/**
 * Schatzkammer als Buch des Erzählers: Doppelseite links Bild, Name und Zitat, rechts
 * Steckbrief und Sammelbonus. Kapitel-Reiter unten, Umblättern mit Pfeilen oder über die
 * Bildleiste. Nicht Gefundenes erscheint als Silhouette mit „???“.
 *
 * Reine HTML-Erzeugung; welche Seite offen ist, steht im (nicht gespeicherten) BookUi aus main.ts.
 */
import { COMPANIONS, COMPANION_RULES } from '../data/companions';
import { BESTIARY_TIERS, ENEMIES, type EnemyId } from '../data/enemies';
import { RELIC_IDS, RELIC_RULES } from '../data/reactor';
import { t, tk } from '../i18n';
import figuresUrl from '../assets/sprites/figures.png';
import figuresAtlas from '../assets/sprites/figures.json';
import { spriteUrl } from '../render/pixel';
import { ENEMY_SPRITES } from '../render/sprites';
import { achievementCount } from '../systems/achievements';
import { bestiaryBonus } from '../systems/battle';
import type { GameState } from '../systems/state';
import { achievementsHtml } from './achievements-panel';
import { classMedal } from './arena';
import { esc, num, pct, tip } from './dom';
import { completionHtml } from './finale-panel';
import { relicText } from './reactor-panel';
import { uiIcon, figureUrl } from './ui-icons';
import { ACHIEVEMENTS } from '../data/achievements';

export type Chapter = 'beasts' | 'companions' | 'relics' | 'completion' | 'achievements';

export interface BookUi {
  chapter: Chapter;
  page: number;
  /** Einmalig nach einem Klick: Richtung der Umblätter-Animation. */
  turn: 'next' | 'prev' | null;
}

const atlas = figuresAtlas as {
  frames: Record<string, { frame: { x: number; y: number } }>;
  meta: { size: { w: number; h: number } };
};
/** Gegnerbild im Buch: vierfach vergrößert (32 → 128 px), scharfe Pixel. */
const PIC_SCALE = 4;

/** Welche Kapitel es schon gibt – gleiche Regeln wie die alten Panels der Schatzkammer. */
export function bookChapters(state: GameState): Chapter[] {
  const list: Chapter[] = [];
  if (state.unlocked.bestiary) list.push('beasts');
  if (state.epoch >= 2 || Object.keys(state.companions).length > 0) list.push('companions');
  if (state.epoch >= 4 || Object.keys(state.relics).length > 0) list.push('relics');
  if (state.epoch >= 5 || state.loop.count > 0) list.push('completion');
  if (Object.keys(state.achievements).length > 0) list.push('achievements');
  return list;
}

/** Anzahl Seiten (Doppelseiten) eines Kapitels. */
export function chapterPages(chapter: Chapter): number {
  if (chapter === 'beasts') return Object.keys(ENEMIES).length;
  if (chapter === 'companions') return COMPANIONS.length;
  if (chapter === 'relics') return RELIC_IDS.length;
  return 1;
}

/** Sicht auf das Buch: Kapitel und Seite auf gültige Werte bringen. */
export function bookView(state: GameState, ui: BookUi): { chapter: Chapter | null; page: number } {
  const chapters = bookChapters(state);
  const chapter = chapters.includes(ui.chapter) ? ui.chapter : (chapters[0] ?? null);
  if (!chapter) return { chapter: null, page: 0 };
  const pages = chapterPages(chapter);
  return { chapter, page: ((ui.page % pages) + pages) % pages };
}

function enemyPic(id: EnemyId, known: boolean): string {
  const hd = figureUrl(id);
  if (hd)
    return `<span class="book-pic ${known ? '' : 'unknown'}"><img class="book-fig" src="${hd}" alt=""></span>`;
  const f = atlas.frames[`${id}_idle_0`]?.frame;
  const cls = `book-pic ${known ? '' : 'unknown'}`;
  if (!f) return `<span class="${cls}"><img src="${spriteUrl(ENEMY_SPRITES[id])}" alt=""></span>`;
  const { w, h } = atlas.meta.size;
  return `<span class="${cls}"><span class="book-sprite" style="background-image:url(${figuresUrl});background-size:${w * PIC_SCALE}px ${h * PIC_SCALE}px;background-position:${-f.x * PIC_SCALE}px ${-f.y * PIC_SCALE}px"></span></span>`;
}

function iconPic(name: string, known: boolean): string {
  const src = uiIcon(name);
  return `<span class="book-pic ${known ? '' : 'unknown'}">${src ? `<img class="book-icon" src="${src}" alt="">` : ''}</span>`;
}

function quote(text: string): string {
  return `<blockquote class="book-quote">„${esc(text)}“<cite>${esc(t('book.narrator'))}</cite></blockquote>`;
}

function leftPage(pic: string, name: string | null, quoteText: string | null): string {
  return `<div class="book-page left">${pic}
    <h3 class="book-name">${esc(name ?? '???')}</h3>
    ${quoteText ? quote(quoteText) : `<p class="book-hint">${esc(t('book.unknownHint'))}</p>`}</div>`;
}

function row(label: string, value: string, tipText?: string): string {
  return `<div class="book-row" ${tipText ? tip(tipText) : ''}><span>${esc(label)}</span><b>${esc(value)}</b></div>`;
}

/** Sammelbonus als Wachssiegel: leuchtende Siegel = erreichte Stufen. */
function seals(lit: number, total: number): string {
  const src = uiIcon('seal');
  return `<span class="book-seals">${Array.from(
    { length: total },
    (_, i) => `<img class="${i < lit ? 'lit' : ''}" src="${src}" alt="">`,
  ).join('')}</span>`;
}

function beastSpread(state: GameState, page: number): [string, string] {
  const id = Object.keys(ENEMIES)[page] as EnemyId;
  const def = ENEMIES[id];
  const kills = state.bestiary[id] ?? 0;
  const known = kills > 0;
  const left = leftPage(
    enemyPic(id, known),
    known ? tk(`enemy.${id}`) : null,
    known ? tk(`narrator.enemy.${id}`) : null,
  );
  if (!known)
    return [
      left,
      `<div class="book-page right"><h4>${esc(t('book.profile'))}</h4><p class="book-hint">???</p></div>`,
    ];
  const tiers = def.elite ? BESTIARY_TIERS.length : BESTIARY_TIERS.filter((n) => kills >= n).length;
  const next = def.elite ? undefined : BESTIARY_TIERS.find((n) => kills < n);
  const right = `<div class="book-page right">
    <h4>${esc(t('book.profile'))}${def.elite ? ` <span class="plaque">${esc(t('bestiary.elite'))}</span>` : ''}</h4>
    <p class="book-desc">${esc(tk(`enemy.${id}.desc`))}</p>
    <div class="book-rows" ${tip(t('book.baseStatsTip'))}>
      ${row(t('book.hp'), num(def.hp))}
      ${row(t('book.speed'), num(def.speed))}
      ${row(t('book.wallDps'), num(def.wallDps, 1))}
      ${row(t('book.gold'), num(def.gold))}
      ${row(t('book.fromWave'), String(def.fromWave))}
      ${def.meleeArmor ? row(t('book.armor'), `${pct(def.meleeArmor)} %`) : ''}
      ${row(t('book.kills'), num(kills))}
    </div>
    <h4>${esc(t('book.collect'))}</h4>
    <div class="book-bonus" ${tip(t('bestiary.bonusTip', { tiers: BESTIARY_TIERS.join(' / ') }))}>
      ${seals(tiers, BESTIARY_TIERS.length)}
      <span class="good">${esc(t('bestiary.bonus', { pct: pct(bestiaryBonus(state, id)) }))}</span>
      ${next ? `<small>${esc(t('book.nextTier', { n: next }))}</small>` : ''}
    </div>
  </div>`;
  return [left, right];
}

function setLine(found: number, total: number, text: string, rules: string): string {
  return `<h4>${esc(t('book.collect'))}</h4>
    <div class="book-bonus" ${tip(rules)}>${seals(found, total)}
      <span class="${found === total ? 'good' : ''}">${esc(text)}</span>
      <small>${esc(t('book.found', { n: found, total }))}</small></div>`;
}

function companionSpread(state: GameState, page: number): [string, string] {
  const c = COMPANIONS[page]!;
  const known = !!state.companions[c.id];
  const found = COMPANIONS.filter((x) => state.companions[x.id]).length;
  const effect = t(c.kind === 'damage' ? 'companion.damage' : 'companion.production', {
    cls: tk(`class.${c.classId}`),
    pct: pct(c.bonus),
  });
  const rules = t('companion.intro', {
    found,
    total: COMPANIONS.length,
    chance: pct(COMPANION_RULES.findChance),
    pity: COMPANION_RULES.pity,
  });
  const left = leftPage(
    iconPic(`co-${c.id}`, known),
    known ? tk(`companion.${c.id}`) : null,
    known ? tk(`book.quote.${c.id}`) : null,
  );
  const right = `<div class="book-page right"><h4>${esc(t('book.profile'))}</h4>
    ${known ? `<div class="book-who">${classMedal(c.classId)}<b>${esc(effect)}</b></div>` : `<p class="book-hint">???</p>`}
    ${setLine(found, COMPANIONS.length, t('companion.set', { pct: pct(COMPANION_RULES.setBonus) }), rules)}</div>`;
  return [left, right];
}

function relicSpread(state: GameState, page: number): [string, string] {
  const id = RELIC_IDS[page]!;
  const known = !!state.relics[id];
  const found = RELIC_IDS.filter((x) => state.relics[x]).length;
  const rules = t('relics.intro', {
    found,
    total: RELIC_IDS.length,
    chance: pct(RELIC_RULES.findChance),
    pity: RELIC_RULES.pity,
  });
  const left = leftPage(
    iconPic(`re-${id}`, known),
    known ? tk(`relic.${id}`) : null,
    known ? tk(`book.quote.${id}`) : null,
  );
  const right = `<div class="book-page right"><h4>${esc(t('book.profile'))}</h4>
    ${known ? `<p class="book-desc"><b>${esc(relicText(id))}</b></p>` : `<p class="book-hint">???</p>`}
    ${setLine(found, RELIC_IDS.length, t('relics.set', { pct: pct(RELIC_RULES.setBonus) }), rules)}</div>`;
  return [left, right];
}

function spread(state: GameState, chapter: Chapter, page: number): [string, string] {
  switch (chapter) {
    case 'beasts':
      return beastSpread(state, page);
    case 'companions':
      return companionSpread(state, page);
    case 'relics':
      return relicSpread(state, page);
    case 'completion':
      return [
        leftPage(iconPic('bk-completion', true), t('completion.title'), t('book.quote.completion')),
        `<div class="book-page right scroll">${completionHtml(state)}</div>`,
      ];
    case 'achievements':
      return [
        leftPage(
          iconPic('bk-achievements', true),
          t('ach.title'),
          t('book.quote.achievements', { n: achievementCount(state), total: ACHIEVEMENTS.length }),
        ),
        `<div class="book-page right scroll">${achievementsHtml(state)}</div>`,
      ];
  }
}

/** Bildleiste unter dem Buch: alle Einträge des Kapitels, Unbekannte als Schatten. */
function thumbs(state: GameState, chapter: Chapter, page: number): string {
  const items: { known: boolean; html: string; label: string }[] =
    chapter === 'beasts'
      ? (Object.keys(ENEMIES) as EnemyId[]).map((id) => {
          const known = (state.bestiary[id] ?? 0) > 0;
          return { known, html: enemyPic(id, known), label: known ? tk(`enemy.${id}`) : '???' };
        })
      : chapter === 'companions'
        ? COMPANIONS.map((c) => {
            const known = !!state.companions[c.id];
            return {
              known,
              html: iconPic(`co-${c.id}`, known),
              label: known ? tk(`companion.${c.id}`) : '???',
            };
          })
        : chapter === 'relics'
          ? RELIC_IDS.map((id) => {
              const known = !!state.relics[id];
              return { known, html: iconPic(`re-${id}`, known), label: known ? tk(`relic.${id}`) : '???' };
            })
          : [];
  if (items.length < 2) return '';
  return `<div class="book-thumbs">${items
    .map(
      (it, i) =>
        `<button class="book-thumb ${i === page ? 'active' : ''}" data-book-page="${i}" aria-label="${esc(it.label)}" ${tip(it.label)}>${it.html}</button>`,
    )
    .join('')}</div>`;
}

export function bookHtml(state: GameState, ui: BookUi): string {
  const { chapter, page } = bookView(state, ui);
  if (!chapter) return `<p class="hint">${esc(t('book.empty'))}</p>`;
  const pages = chapterPages(chapter);
  const [left, right] = spread(state, chapter, page);
  const arrows =
    pages > 1
      ? `<button class="book-turn prev" data-book-turn="-1" aria-label="${esc(t('book.prev'))}">◀</button>
         <button class="book-turn next" data-book-turn="1" aria-label="${esc(t('book.next'))}">▶</button>
         <span class="book-folio">${page + 1} / ${pages}</span>`
      : '';
  const tabs = bookChapters(state)
    .map((c) => {
      const icon = uiIcon(`bk-${c}`);
      return `<button class="book-tab ${c === chapter ? 'active' : ''}" data-book-chapter="${c}" ${tip(tk(`book.chapter.${c}`))}>
        ${icon ? `<img src="${icon}" alt="">` : ''}<span>${esc(tk(`book.chapter.${c}`))}</span></button>`;
    })
    .join('');
  return `<div class="book">
    <div class="book-cover">
      <div class="book-spread">${left}${right}</div>
      ${arrows}
    </div>
    <div class="book-tabs">${tabs}</div>
    ${thumbs(state, chapter, page)}
  </div>`;
}
