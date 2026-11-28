/**
 * Kaserne (Anwerben, Einheiten, Ausrüstung) und Bestiarium.
 *
 * Die Kaserne zeigt wenig Text: Medaillons, Icons und Zahlen. Alles Weitere – Beschreibung,
 * Attribute, Formeln – steht im Tooltip, damit die Tafel nicht erschlägt.
 */
import { BESTIARY_TIERS, ENEMIES, type EnemyId } from '../data/enemies';
import { bestiaryBonus } from '../systems/battle';
import { GEAR, GEAR_EFFECTS, GEAR_SLOTS } from '../data/gear';
import { BARRACKS } from '../data/buildings';
import { CLASS_ORDER, CLASSES, TROOP_BUILDINGS, type ClassId } from '../data/units';
import { t, tk } from '../i18n';
import { gearBlocker, gearCost, gearTier } from '../systems/gear';
import type { GameState, Unit } from '../systems/state';
import {
  attackInterval,
  attributesOf,
  damageBonus,
  recruitBlocker,
  recruitCost,
  troopCapacity,
  troops,
  unitDamage,
  workPower,
  xpForNext,
} from '../systems/units';
import { spriteUrl } from '../render/pixel';
import { ENEMY_SPRITES } from '../render/sprites';
import { costHtml, esc, num, pct, reasonText, tip } from './dom';
import { action, xpFormulaParams } from './panels-top';
import { classMedal, roman } from './arena';
import { uiIcon } from './ui-icons';

/** Rolle als kurzer Chip: Truppen zeigen Schaden pro Sekunde, Sammler ihren Arbeitsbonus. */
function roleChip(state: GameState, unit: Unit): string {
  const def = CLASSES[unit.classId];
  const attrs = attributesOf(unit);
  if (def.role === 'troop') {
    const dmg = unitDamage(state, unit);
    const sec = attackInterval(state, unit);
    const tipText = `${t('units.damage', { dmg: num(dmg, 1), sec: num(sec, 2) })}\n${t('units.damageTip', {
      base: def.baseDamage,
      attr: t(`attr.${def.mainAttr}`),
      str: num(attrs[def.mainAttr], 1),
      bonus: pct(damageBonus(state, unit)),
      interval: def.attackInterval,
      dex: num(attrs.dex, 1),
    })}`;
    return `<span class="bchip" ${tip(tipText)}>⚔ ${esc(num(dmg / sec, 1))}/s</span>`;
  }
  const tipText = `${t('units.work', { pct: pct(workPower(unit)) })}\n${t('units.workTip', {
    attr: t(`attr.${def.mainAttr}`),
    value: num(attrs[def.mainAttr], 1),
  })}`;
  return `<span class="bchip" ${tip(tipText)}>⚒ +${esc(pct(workPower(unit)))} %</span>`;
}

function unitTile(state: GameState, unit: Unit, index: number): string {
  const attrs = attributesOf(unit);
  const need = xpForNext(unit.level);
  const share = Math.min(1, unit.xp / need);
  const attrLine = (['str', 'dex', 'mag', 'end'] as const)
    .map((a) => `${t(`attr.${a}`)} ${num(attrs[a], 1)}`)
    .join(' · ');
  const head = `${tk(`class.${unit.classId}`)} ${index} · ${t('units.level', { level: unit.level })}\n${attrLine}\n${t('units.xpTip', { xp: num(unit.xp, 1), need, ...xpFormulaParams() })}`;
  return `<li class="utile" ${tip(head)}>
    ${classMedal(unit.classId)}
    <div class="utile-info">
      <span class="utile-name">${esc(tk(`class.${unit.classId}`))} ${index}</span><b class="lvl">${roman(unit.level)}</b>
      <span class="gauge"><span style="width:${(share * 100).toFixed(0)}%;--c:${CLASSES[unit.classId].color}"></span></span>
      ${roleChip(state, unit)}
    </div>
  </li>`;
}

function recruitCards(state: GameState): string {
  return CLASS_ORDER.map((c) => {
    const blocker = recruitBlocker(state, c);
    if (blocker === 'reason.requiresBuilding') return '';
    const def = CLASSES[c];
    const owned = state.units.filter((u) => u.classId === c).length;
    const tipText = `${tk(`class.${c}.desc`)}\n${t('units.recruitTip', { growth: num(def.costGrowth, 2) })}${blocker ? `\n${reasonText(blocker)}` : ''}`;
    return `<div class="rcard" ${tip(tipText)}>
      ${classMedal(c)}
      <strong>${esc(tk(`class.${c}`))}</strong>
      ${owned > 0 ? `<span class="pts" ${tip(t('barracks.owned', { n: owned }))}>${owned}</span>` : ''}
      ${costHtml(state, recruitCost(state, c))}
      <button class="sign" ${blocker ? 'disabled' : ''} ${action({ type: 'recruit', classId: c })}>${esc(t('units.recruit'))}</button>
    </div>`;
  }).join('');
}

export function unitsHtml(state: GameState): string {
  const counters: Partial<Record<ClassId, number>> = {};
  const tiles = state.units
    .map((u) => {
      counters[u.classId] = (counters[u.classId] ?? 0) + 1;
      return unitTile(state, u, counters[u.classId]!);
    })
    .join('');
  const troopChip = `<span class="plaque" ${tip(
    t('barracks.troopsTip', {
      base: BARRACKS.troopSlotsBase,
      per: BARRACKS.troopSlotsPerLevel,
      buildings: TROOP_BUILDINGS.map((b) => tk(`building.${b}`)).join(', '),
    }),
  )}>${esc(t('units.troops', { n: troops(state).length, max: troopCapacity(state) }))}</span>`;
  const recruit = state.unlocked.recruit
    ? `<section class="board barracks-recruit"><div class="ribbon">${esc(t('barracks.recruit'))}</div>
        <div class="rcards">${recruitCards(state)}</div></section>`
    : '';
  return `<div class="barracks">
    ${recruit}
    <section class="board barracks-units"><div class="ribbon">${esc(t('barracks.units'))}</div>
      <div class="barracks-head">${troopChip}</div>
      <ul class="utiles">${tiles}</ul></section>
    ${gearHtml(state)}
  </div>`;
}

/** Ausrüstung je Klasse: drei Slot-Icons, eine Stufe gilt für alle Einheiten der Klasse. */
export function gearHtml(state: GameState): string {
  if (!state.tiles.some((tile) => tile.building === 'smithy' || tile.building === 'scriptorium')) return '';
  const rows = CLASS_ORDER.filter((c) => state.units.some((u) => u.classId === c))
    .map((c) => {
      const role = CLASSES[c].role;
      const slots = GEAR_SLOTS.map((slot) => {
        const tier = gearTier(state, c, slot);
        const def = GEAR[slot];
        const blocker = gearBlocker(state, c, slot);
        const fx =
          slot === 'weapon'
            ? t(role === 'troop' ? 'gear.weaponTroop' : 'gear.weaponGatherer', {
                v: num(role === 'troop' ? GEAR_EFFECTS.weaponDamage : GEAR_EFFECTS.weaponProduction, 2),
              })
            : slot === 'armor'
              ? t('gear.armorFx', { v: GEAR_EFFECTS.armorEndurance })
              : t('gear.talismanFx', { v: pct(GEAR_EFFECTS.talismanXp) });
        const tipText = `${tk(`gear.${slot}`)} ${t('gear.tier', { tier, max: def.maxTier })}: ${fx}\n${t('gear.costTip')}${blocker && tier < def.maxTier ? `\n${reasonText(blocker)}` : ''}`;
        const icon = uiIcon(`eq-${slot}`);
        return `<button class="gear-slot ${tier > 0 ? 'owned' : ''} ${tier >= def.maxTier ? 'full' : ''}" ${blocker ? 'disabled' : ''} ${action(
          {
            type: 'craftGear',
            classId: c,
            slot,
          },
        )} aria-label="${esc(tk(`gear.${slot}`))}" ${tip(tipText)}>
          ${icon ? `<img src="${icon}" alt="">` : ''}<span class="snode-badge">${tier >= def.maxTier ? '✓' : `${tier}/${def.maxTier}`}</span>
          ${tier < def.maxTier ? costHtml(state, gearCost(state, c, slot)) : ''}
        </button>`;
      }).join('');
      return `<div class="gear-row">${classMedal(c)}<strong>${esc(tk(`class.${c}`))}</strong><div class="gear-slots">${slots}</div></div>`;
    })
    .join('');
  return `<section class="board barracks-gear"><div class="ribbon">${esc(t('gear.title'))}</div>${rows}</section>`;
}

export function bestiaryHtml(state: GameState): string {
  return (Object.keys(ENEMIES) as EnemyId[])
    .map((id) => {
      const kills = state.bestiary[id] ?? 0;
      if (!kills)
        return `<li class="beast unknown"><span class="silhouette"></span>${esc(t('bestiary.unknown'))}</li>`;
      return `<li class="beast">
        <img src="${spriteUrl(ENEMY_SPRITES[id])}" alt="">
        <div><strong>${esc(t(`enemy.${id}`))}</strong>${ENEMIES[id].elite ? ` <span class="tag elite">${esc(t('bestiary.elite'))}</span>` : ''}
        <span class="lv">${esc(t('bestiary.kills', { n: kills }))}</span>
        <span class="good" ${tip(t('bestiary.bonusTip', { tiers: BESTIARY_TIERS.join(' / ') }))}>${esc(
          t('bestiary.bonus', { pct: pct(bestiaryBonus(state, id)) }),
        )}</span>
        <p class="desc">${esc(t(`enemy.${id}.desc`))}</p></div>
      </li>`;
    })
    .join('');
}
