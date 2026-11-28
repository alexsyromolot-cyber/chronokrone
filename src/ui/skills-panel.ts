/**
 * Übungsplatz: links die Klassen, in der Mitte der Skillbaum als Graph, rechts die Details.
 *
 * Der Baum liegt im 4×4-Raster aus data/skills.ts (Spalte, Zeile). Zeilen 0–1 sind für alle,
 * Zeilen 2–3 die Spezialisierung: Spalten 0–1 = Weg A, 2–3 = Weg B – als sichtbare Gabelung.
 * Knotenzustände sind nicht nur farblich verschieden, sondern auch an der Form erkennbar:
 *   voll = Goldrahmen + Haken · gelernt = hell gefüllt + Rang · verfügbar = „+“ und Pulsieren ·
 *   gesperrt = dunkel + Schloss.
 * Beschreibungen entstehen aus dem Effekt, damit Zahl und Text nie auseinanderlaufen.
 */
import { CLASS_SCOPED, SKILLS, SKILLS_BY_ID, type SkillDef } from '../data/skills';
import { CLASS_ORDER, type ClassId } from '../data/units';
import { t, tk } from '../i18n';
import { hasResearch } from '../systems/research';
import { canSpecialize, skillBlocker, skillRank } from '../systems/skills';
import type { GameState } from '../systems/state';
import { classMedal } from './arena';
import { esc, num, pct, reasonText, tip } from './dom';
import { action } from './panels-top';
import { uiIcon } from './ui-icons';

/** UI-Zustand des Übungsplatzes (nicht gespeichert). */
export interface DrillUi {
  cls: ClassId | null;
  node: string | null;
}

const NODE = 56;
const STEP = 96;
const PAD_X = 30;
const PAD_Y = 20;
/** Zwischen Zeile 1 und 2 sitzt die Gabelung mit den Wege-Bannern. */
const FORK = 56;

const nodeX = (s: SkillDef) => PAD_X + s.pos[0] * STEP;
const nodeY = (s: SkillDef) => PAD_Y + s.pos[1] * STEP + (s.pos[1] >= 2 ? FORK : 0);

/** Wert eines Effekts in Anzeigeform (Prozent oder Zahl). */
function effectValue(skill: SkillDef, ranks: number): string {
  const { kind, perRank } = skill.effect;
  return kind === 'rangeAdd' || kind === 'goldPerSecond'
    ? num(perRank * ranks, 2)
    : `${pct(perRank * ranks)} %`;
}

/** Text wie „+50 % Schaden je Stufe“ aus Effektart und Wert. */
export function skillEffectText(skill: SkillDef): string {
  const { kind, perRank, building } = skill.effect;
  let v: string;
  if (kind === 'rangeAdd' || kind === 'goldPerSecond') v = num(perRank, 2);
  else v = pct(perRank);
  const fx = tk(`skillfx.${kind}`, {
    v,
    building: building ? tk(`building.${building}`) : '',
    cls: tk(`class.${skill.classId}`),
  });
  const text = skill.maxRank > 1 ? t('skills.perRank', { fx }) : fx;
  return CLASS_SCOPED.includes(kind) ? text : `${text} (${t('skills.global')})`;
}

type NodeState = 'full' | 'learned' | 'open' | 'locked';

function nodeState(state: GameState, s: SkillDef): NodeState {
  const rank = skillRank(state, s.id);
  if (rank >= s.maxRank) return 'full';
  const blocker = skillBlocker(state, s.id);
  if (rank > 0) return 'learned';
  // „Verfügbar“ heißt: nur noch ein Skillpunkt fehlt höchstens – alles andere ist gesperrt.
  return blocker === null || blocker === 'reason.noSkillPoints' ? 'open' : 'locked';
}

function ownedClasses(state: GameState): ClassId[] {
  return CLASS_ORDER.filter((c) => state.units.some((u) => u.classId === c));
}

/** Gewählte Klasse und Knoten – fällt auf sinnvolle Werte zurück. */
export function drillSelection(
  state: GameState,
  ui: DrillUi,
): { cls: ClassId | null; node: SkillDef | null } {
  const owned = ownedClasses(state);
  const cls =
    ui.cls && owned.includes(ui.cls)
      ? ui.cls
      : (owned.find((c) => state.skillPoints[c] > 0) ?? owned[0] ?? null);
  if (!cls) return { cls: null, node: null };
  const nodes = SKILLS.filter((s) => s.classId === cls);
  const chosen = ui.node ? SKILLS_BY_ID[ui.node] : undefined;
  const node =
    chosen && chosen.classId === cls
      ? chosen
      : (nodes.find((s) => skillBlocker(state, s.id) === null) ??
        nodes.find((s) => nodeState(state, s) !== 'full') ??
        nodes[0] ??
        null);
  return { cls, node };
}

function classListHtml(state: GameState, cls: ClassId): string {
  const tokens =
    state.respecTokens > 0
      ? `<div class="drill-tokens">${esc(t('tokens.line', { n: state.respecTokens }))}
          <button class="sign" ${action({ type: 'useToken', classId: cls })}>+1 → ${esc(tk(`class.${cls}`))}</button></div>`
      : '';
  const rows = ownedClasses(state)
    .map((c) => {
      const pts = state.skillPoints[c];
      return `<button class="drill-class ${c === cls ? 'active' : ''}" data-skill-class="${c}">
        ${classMedal(c)}<span class="drill-class-name">${esc(tk(`class.${c}`))}</span>
        ${pts > 0 ? `<span class="pts" ${tip(t('skills.points', { n: pts }))}>${pts}</span>` : ''}
      </button>`;
    })
    .join('');
  return `<div class="ribbon">${esc(t('drill.classes'))}</div>${tokens}<div class="drill-classes-list">${rows}</div>`;
}

function treeHtml(state: GameState, cls: ClassId, selected: SkillDef | null): string {
  const nodes = SKILLS.filter((s) => s.classId === cls);
  const hasSpec = nodes.some((s) => s.spec);
  const rows = Math.max(...nodes.map((s) => s.pos[1])) + 1;
  const width = PAD_X * 2 + 3 * STEP + NODE;
  const height = PAD_Y * 2 + (rows - 1) * STEP + NODE + (hasSpec ? FORK : 0);
  const chosen = state.specs[cls];

  const lines = nodes
    .filter((s) => s.requires && SKILLS_BY_ID[s.requires])
    .map((s) => {
      const r = SKILLS_BY_ID[s.requires!]!;
      const lit = skillRank(state, r.id) > 0;
      return `<line class="${lit ? 'lit' : ''}" x1="${nodeX(r) + NODE / 2}" y1="${nodeY(r) + NODE / 2}" x2="${nodeX(s) + NODE / 2}" y2="${nodeY(s) + NODE / 2}" />`;
    })
    .join('');

  const items = nodes
    .map((s) => {
      const st = nodeState(state, s);
      const rank = skillRank(state, s.id);
      const icon = uiIcon(`sk-${s.effect.kind}`);
      const closed = s.spec && chosen && chosen !== s.spec;
      const badge =
        st === 'full'
          ? '✓'
          : st === 'locked'
            ? '🔒'
            : st === 'open' && rank === 0
              ? '+'
              : `${rank}/${s.maxRank}`;
      return `<button class="snode ${st} ${closed ? 'closed' : ''} ${selected?.id === s.id ? 'selected' : ''}" data-skill-node="${s.id}"
        style="left:${nodeX(s)}px;top:${nodeY(s)}px" aria-label="${esc(tk(`skill.${s.id}`))}" ${tip(`${tk(`skill.${s.id}`)}\n${skillEffectText(s)}`)}>
        ${icon ? `<img src="${icon}" alt="">` : ''}<span class="snode-badge">${badge}</span></button>`;
    })
    .join('');

  // Gabelung: Banner für die beiden Wege und eine Trennlinie dazwischen.
  const forkY = PAD_Y + STEP + NODE + 8;
  const fork = hasSpec
    ? `<div class="fork-label a ${chosen === 'a' ? 'chosen' : chosen ? 'closed' : ''}" style="top:${forkY}px;left:${PAD_X}px;width:${STEP + NODE}px">${esc(tk(`spec.${cls}.a`))}</div>
       <div class="fork-label b ${chosen === 'b' ? 'chosen' : chosen ? 'closed' : ''}" style="top:${forkY}px;left:${PAD_X + 2 * STEP}px;width:${STEP + NODE}px">${esc(tk(`spec.${cls}.b`))}</div>
       <span class="fork-divider" style="left:${PAD_X + STEP + NODE + (STEP - NODE) / 2}px;top:${forkY}px;height:${height - forkY - PAD_Y}px"></span>`
    : '';

  const spec = state.specs[cls]
    ? t('skills.specChosen', { spec: tk(`spec.${cls}.${state.specs[cls]}`) })
    : hasResearch(state, 'specialization') && canSpecialize(state, cls)
      ? t('skills.specOpen')
      : t('skills.specHint');

  return `<div class="ribbon">${esc(tk(`class.${cls}`))}</div>
    ${hasSpec ? `<p class="drill-spec">${esc(spec)}</p>` : ''}
    <div class="drill-graph" style="width:${width}px;height:${height}px">
      <svg class="drill-lines" width="${width}" height="${height}" aria-hidden="true">${lines}</svg>
      ${fork}${items}
    </div>`;
}

function detailHtml(state: GameState, s: SkillDef | null): string {
  if (!s) return `<p class="hud-note">${esc(t('drill.none'))}</p>`;
  const rank = skillRank(state, s.id);
  const blocker = skillBlocker(state, s.id);
  const icon = uiIcon(`sk-${s.effect.kind}`);
  const next = rank < s.maxRank ? effectValue(s, rank + 1) : null;
  const req = s.requires
    ? `<p class="hud-note">${esc(t('skills.requires', { name: tk(`skill.${s.requires}`) }))}</p>`
    : '';
  return `<div class="ribbon">${esc(t('drill.detail'))}</div>
    <div class="sdetail">
      <div class="sdetail-head">${icon ? `<img src="${icon}" alt="">` : ''}
        <div><h3>${esc(tk(`skill.${s.id}`))}</h3><span class="plaque">${rank}/${s.maxRank}</span></div></div>
      <p class="sdetail-fx" ${tip(skillEffectText(s))}>${esc(skillEffectText(s))}</p>
      <div class="sdetail-values">
        <span class="bchip" ${tip(t('drill.nowTip'))}>${esc(t('drill.now'))} <b>${esc(effectValue(s, rank))}</b></span>
        ${next ? `<span class="bchip" ${tip(t('drill.nextTip'))}>${esc(t('drill.next'))} <b class="good">${esc(next)}</b></span>` : ''}
      </div>
      ${req}
      <button class="sign big" ${blocker ? 'disabled' : ''} ${action({ type: 'buySkill', skillId: s.id })} ${tip(blocker ? reasonText(blocker) : t('drill.buyTip'))}>
        ${esc(t('drill.buy'))}</button>
      ${blocker && rank < s.maxRank ? `<p class="hud-note">${esc(reasonText(blocker))}</p>` : ''}
    </div>`;
}

export function skillsHtml(state: GameState, ui: DrillUi = { cls: null, node: null }): string {
  const { cls, node } = drillSelection(state, ui);
  if (!cls) return `<p class="hint">${esc(t('drill.none'))}</p>`;
  return `<div class="drill">
    <aside class="board drill-col">${classListHtml(state, cls)}</aside>
    <div class="board drill-tree">${treeHtml(state, cls, node)}</div>
    <aside class="board drill-col">${detailHtml(state, node)}</aside>
  </div>`;
}
