/**
 * Bauplatz in der neuen Grafik (SpriteCook, Epoche 1) – Darstellung des gleichen Rasters wie
 * iso-castle.ts, nur größer und mit eingeblendeten Gebäuden (Designbibel „Bauplatz-Raster“):
 *   Raute 224×112 (Bildschirm 1:1, kein CSS-Zoom), Bildschirm-x = (x − y)·112, -y = (x + y)·56.
 * Gebäude stehen mit ihrer Grundfläche (anchors.json, `npm run art`) auf der Rautenmitte, darunter
 * ein Sockel aus Schatten und Trittfläche. Sammler sind die Kampf-Figuren in Originalgröße.
 * Fährt die Maus über ein Feld, werden Gebäude davor leicht durchsichtig.
 */
import { BUILDINGS, type BuildingId } from '../data/buildings';
import { DAMAGE } from '../data/siege';
import { t, tk } from '../i18n';
import figuresUrl from '../assets/sprites/figures-hd.png';
import figuresAtlas from '../assets/sprites/figures-hd.json';
import anchorsJson from '../assets/iso-hd/anchors.json';
import {
  inBounds,
  neighbors,
  placementPreview,
  recipeBottleneck,
  workerClassFor,
  workersAt,
} from '../systems/castle';
import { powerBonus } from '../systems/power';
import { surveyBounds } from '../systems/research';
import { isConnected, rosetteBonus } from '../systems/starship';
import type { GameState, Tile } from '../systems/state';
import { esc, pct, tip } from './dom';
import { buildingStage, isoBuildingStyle, isoThumb, prodLabel, type IsoUi } from './iso-castle';

const files = import.meta.glob<string>('../assets/iso-hd/*.png', { eager: true, import: 'default' });
const url = (name: string): string | undefined => files[`../assets/iso-hd/${name}.png`];

interface Anchor {
  w: number;
  h: number;
  ax: number;
  ay: number;
  base: { w: number; h: number; cx: number; cy: number };
}
const ANCHORS = anchorsJson as Record<string, Anchor>;
const FIG = figuresAtlas as {
  frames: Record<string, { frame: { x: number; y: number; w: number; h: number } }>;
  animations: Record<string, string[]>;
  meta: { size: { w: number; h: number } };
};

/** Erstes Bild der Ruhe-Bewegung einer Figur (Standbild, solange es keine echte Animation gibt). */
const idleFrame = (id: string) => {
  const name = FIG.animations[`${id}_idle`]?.[0];
  return name ? FIG.frames[name]?.frame : undefined;
};

const TW = 224;
const TH = 112;
/** Platz über der obersten Raute für hohe Gebäude, Bäume und Sammler. */
const TOP = 112;
/** Fußpunkt eines Gebäudes liegt etwas vor der Rautenmitte (Designbibel „optisch mittig“). */
const FOOT = Math.round(TH * 0.27);
/** Sammler: höchstens so weit seitlich vom Fußpunkt, dass sie noch auf der eigenen Raute stehen. */
const WORKER_MAX_DX = 80;
/** Die Figuren haben durchsichtigen Rand – so weit dürfen Bild und Gebäude sich überlappen. */
const WORKER_OVERLAP = 14;
/** Sammler stehen etwas hinter dem Gebäude-Fußpunkt, wo die Raute breiter ist. */
const WORKER_LIFT = 16;

const sx = (x: number, y: number, rows: number) => (x - y + rows - 1) * (TW / 2);
const sy = (x: number, y: number) => (x + y) * (TH / 2) + TOP;

/** Bilddatei für Gebäude und Stufe: Stufe 2 = `<id>`, sonst `<id>_<stufe>`. */
function bldName(id: BuildingId, level: number): string | null {
  const stage = buildingStage(level);
  const name = stage === 2 ? id : `${id}_${stage}`;
  return url(name) ? name : null;
}

/** Hat die neue Grafik ein Bild für dieses Gebäude? (Spätere Epochen: noch nicht.) */
export function hasHdBuilding(id: BuildingId): boolean {
  return !!url(id);
}

/** Großes Gebäudebild für die Karte in der Seitenleiste. */
export function isoBuildingStyleHd(id: BuildingId, level: number): string {
  const name = bldName(id, level);
  if (!name) return isoBuildingStyle(id, level);
  return `background-image:url(${url(name)});background-size:contain;background-position:center bottom;left:4px;top:4px;width:calc(100% - 8px);height:calc(100% - 8px);zoom:1`;
}

/** Vorschaubild (Stufe 0) für Katalog und Bauliste. */
export function isoThumbHd(id: BuildingId): string {
  const name = url(`${id}_0`) ? `${id}_0` : null;
  if (!name) return isoThumb(id);
  return `<span class="iso-cat-img hd" style="background-image:url(${url(name)})"></span>`;
}

function terrainName(tile: Tile): { tile: string; deco: string | null } {
  const variant = 1 + ((tile.x * 7 + tile.y * 3) % 3);
  const decos: Record<string, string> = {
    forest: 'terrain-wald',
    rock: 'terrain-fels',
    stream: 'terrain-bach',
  };
  const deco = decos[tile.terrain] ?? null;
  return { tile: `tile-${variant}`, deco };
}

/**
 * Sammler stehen links und rechts neben ihrem Gebäude und schauen zu ihm hin – nie darauf.
 * Der Abstand richtet sich nach der Gebäudebreite (Stufe 0 ist schmal, Stufe 2 breit), bleibt
 * aber innerhalb der eigenen Raute. z-index knapp über dem Gebäude, damit Felder davor die
 * Figuren weiter richtig verdecken.
 */
function workersHtml(
  state: GameState,
  tile: Tile,
  ax: number,
  ay: number,
  a: Anchor | undefined,
  z: number,
): string {
  const { w, h } = FIG.meta.size;
  // Ohne neue Grafik (spätere Epochen) gilt das alte, 128 px breite Bild mit Fußpunkt in der Mitte.
  const left = a ? a.ax : 64;
  const right = a ? a.w - a.ax : 64;
  return workersAt(state, tile)
    .map((u, i) => {
      const f = idleFrame(u.classId) ?? idleFrame('peasant')!;
      const side = i % 2 === 0 ? -1 : 1;
      const gap = Math.min(WORKER_MAX_DX, (side < 0 ? left : right) + f.w / 2 - WORKER_OVERLAP);
      const cx = ax + side * gap;
      const foot = ay - WORKER_LIFT;
      const flip = side > 0 ? ' flip' : '';
      return `<span class="iso-worker hd${flip}" style="left:${cx - f.w / 2}px;top:${foot - f.h}px;z-index:${z + 3};width:${f.w}px;height:${f.h}px;background-image:url(${figuresUrl});background-size:${w}px ${h}px;background-position:-${f.x}px -${f.y}px;animation-delay:${-i * 1.3}s"></span>`;
    })
    .join('');
}

function bonusLines(state: GameState, tile: Tile, rows: number, lo: number): string {
  if (!tile.building) return '';
  const def = BUILDINGS[tile.building];
  const links: { n: Tile; text: string }[] = [];
  for (const n of neighbors(state, tile)) {
    if (def.neighborBonus && n.building === def.neighborBonus.building)
      links.push({ n, text: `+${pct(def.neighborBonus.bonus)} %` });
    else if (n.building === 'tavern' && workerClassFor(tile.building))
      links.push({ n, text: t('iso.tavern') });
  }
  const cx = (x: number, y: number) => sx(x - lo, y - lo, rows) + TW / 2;
  const cy = (x: number, y: number) => sy(x - lo, y - lo) + TH / 2;
  const lines = links
    .map(
      ({ n }) =>
        `<line x1="${cx(tile.x, tile.y)}" y1="${cy(tile.x, tile.y)}" x2="${cx(n.x, n.y)}" y2="${cy(n.x, n.y)}" />`,
    )
    .join('');
  const labels = links
    .map(({ n, text }) => {
      const x = (cx(tile.x, tile.y) + cx(n.x, n.y)) / 2;
      const y = (cy(tile.x, tile.y) + cy(n.x, n.y)) / 2;
      return `<span class="iso-link" style="left:${x}px;top:${y}px">${esc(text)}</span>`;
    })
    .join('');
  return links.length ? `<svg class="iso-lines" aria-hidden="true">${lines}</svg>${labels}` : '';
}

export function isoGridHtmlHd(state: GameState, ui: IsoUi): string {
  const b = surveyBounds(state);
  const lo = Math.max(0, b.min - 1);
  const hi = b.max + 1;
  const shown = state.tiles.filter((t) => t.x >= lo && t.x <= hi && t.y >= lo && t.y <= hi);
  const rows = Math.max(...shown.map((t) => t.y)) - lo + 1;
  const cols = Math.max(...shown.map((t) => t.x)) - lo + 1;
  const width = (cols + rows) * (TW / 2);
  const height = (cols + rows) * (TH / 2) + TOP + 24;
  const parts: string[] = [];
  const sorted = [...shown].sort((a, b) => a.x + a.y - (b.x + b.y) || a.x - b.x);
  for (const tile of sorted) {
    const x = sx(tile.x - lo, tile.y - lo, rows);
    const y = sy(tile.x - lo, tile.y - lo);
    const z = (tile.x + tile.y) * 10;
    const fog = !tile.unlocked && !inBounds(state, tile);
    const ter = terrainName(tile);
    const selected = ui.selected?.x === tile.x && ui.selected.y === tile.y;
    const label = tile.building
      ? tk(`building.${tile.building}`)
      : tile.unlocked
        ? tk(`terrain.${tile.terrain}`)
        : t(fog ? 'castle.fog' : 'castle.locked');
    const cls = ['iso-tile', 'hd'];
    if (selected) cls.push('selected');
    if (!tile.unlocked) cls.push(fog ? 'fog' : 'locked');
    if (ui.build && tile.unlocked && !tile.building) cls.push('placeable');
    parts.push(
      `<button class="${cls.join(' ')}" data-select="${tile.x},${tile.y}" aria-label="${esc(label)}" ${tip(label)} style="left:${x}px;top:${y}px;z-index:${z};background-image:url(${url(ter.tile)})">${!tile.unlocked && !fog ? '<span class="iso-q">?</span>' : ''}</button>`,
    );
    // Gelände-Deko (Bäume, Felsen, Bach) ragt nach oben über die Raute – eigene Ebene, nicht klickbar.
    if (ter.deco && !tile.building && !fog)
      parts.push(
        `<span class="iso-deco hd ${tile.unlocked ? '' : 'dim'}" data-at="${tile.x},${tile.y}" style="left:${x}px;top:${y - 110}px;z-index:${z + 1};background-image:url(${url(ter.deco)})"></span>`,
      );
    if (ui.build && tile.unlocked && !tile.building) {
      const p = placementPreview(state, tile, ui.build);
      const text = p.adrift ? '⚠' : p.score > 0 ? `+${pct(p.score)} %` : '–';
      parts.push(
        `<span class="iso-preview hd ${p.adrift ? 'bad' : p.score > 0 ? 'good' : 'none'}" style="left:${x}px;top:${y + 42}px">${esc(text)}</span>`,
      );
    }
    if (tile.building) {
      const name = bldName(tile.building, tile.level);
      const ax = x + TW / 2;
      const ay = y + TH / 2 + FOOT;
      const bad = !!recipeBottleneck(state, tile);
      const bcls = ['iso-bld', 'hd'];
      if (bad) bcls.push('bad');
      if (!isConnected(state, tile)) bcls.push('adrift');
      else if (rosetteBonus(state, tile) > 0) bcls.push('lit');
      if (powerBonus(state, tile) > 0) bcls.push('powered');
      const extra = `<span class="iso-lvl">${tile.level}</span>${ui.numbers || selected ? prodLabel(state, tile) : ''}${bad ? `<span class="iso-alert" ${tip(t('iso.bottleneck'))}>!</span>` : ''}${tile.damage ? `<span class="iso-damage" ${tip(t('repair.state', { pct: Math.round((1 - DAMAGE.damageSlowdown * tile.damage) * 100) }))}><i style="width:${Math.round((1 - tile.damage) * 100)}%"></i></span>` : ''}`;
      if (name) {
        const a = ANCHORS[name]!;
        parts.push(
          `<span class="iso-base" style="left:${ax - a.base.cx}px;top:${ay - a.base.cy}px;z-index:${z + 1};width:${a.base.w}px;height:${a.base.h}px;background-image:url(${url(`${name}-base`)})"></span>`,
          `<span class="${bcls.join(' ')}" data-at="${tile.x},${tile.y}" style="left:${ax - a.ax}px;top:${ay - a.ay}px;z-index:${z + 2};width:${a.w}px;height:${a.h}px;background-image:url(${url(name)})">${extra}</span>`,
        );
      } else {
        // Gebäude ohne neue Grafik (spätere Epochen): altes Bild doppelt groß.
        bcls.push('legacy');
        parts.push(
          `<span class="${bcls.join(' ')}" data-at="${tile.x},${tile.y}" style="left:${ax - 64}px;top:${ay - 176}px;z-index:${z + 2};${isoBuildingStyle(tile.building, tile.level)}">${extra}</span>`,
        );
      }
      parts.push(workersHtml(state, tile, ax, ay, name ? ANCHORS[name] : undefined, z));
    }
  }
  const sel = ui.selected
    ? state.tiles.find((t) => t.x === ui.selected!.x && t.y === ui.selected!.y)
    : undefined;
  const lines = sel && sel.x >= lo && sel.y >= lo ? bonusLines(state, sel, rows, lo) : '';
  return `<div class="iso-grid hd ${ui.build ? 'building' : ''}" style="width:${width}px;height:${height}px;zoom:${fit}">${parts.join('')}${lines}</div>`;
}

/**
 * Kein Scrollen (Alex' Wunsch): Das Raster wird so verkleinert, dass es ganz in den freien Platz
 * passt (nie vergrößert – Pixelart bleibt sonst nicht scharf). Der zuletzt berechnete Faktor geht
 * direkt ins HTML, damit ein neu gezeichnetes Raster nicht kurz in voller Größe aufblitzt.
 */
let fit = 1;
let fitInstalled = false;
function installFit(): void {
  if (fitInstalled) return;
  fitInstalled = true;
  const step = () => {
    const grid = document.querySelector<HTMLElement>('.iso-grid.hd');
    const wrap = grid?.parentElement;
    if (grid && wrap && wrap.clientWidth > 0 && wrap.clientHeight > 0) {
      const w = parseFloat(grid.style.width),
        h = parseFloat(grid.style.height);
      const next = Math.min(1, wrap.clientWidth / w, wrap.clientHeight / h);
      if (Math.abs(next - fit) > 0.005 || grid.style.zoom !== String(fit)) {
        fit = Math.round(next * 1000) / 1000;
        grid.style.zoom = String(fit);
      }
    }
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

/**
 * Gebäude vor dem Feld unter der Maus leicht durchsichtig machen (Designbibel). Ein Gebäude steht
 * „davor“, wenn es weiter vorn liegt (größeres x + y) und höchstens zwei Reihen entfernt ist.
 * Ein Listener für das ganze Dokument – das Raster wird ständig neu gezeichnet.
 */
let hoverInstalled = false;
export function installSeeThrough(): void {
  installFit();
  if (hoverInstalled) return;
  hoverInstalled = true;
  document.addEventListener('pointerover', (e) => {
    const tileEl = (e.target as HTMLElement).closest<HTMLElement>('.iso-grid.hd .iso-tile');
    const grid = (e.target as HTMLElement).closest<HTMLElement>('.iso-grid.hd');
    if (!grid) return;
    const [hx, hy] = (tileEl?.dataset.select ?? '-99,-99').split(',').map(Number) as [number, number];
    grid.querySelectorAll<HTMLElement>('[data-at]').forEach((el) => {
      const [bx, by] = el.dataset.at!.split(',').map(Number) as [number, number];
      const front = bx >= hx && by >= hy && bx + by > hx + hy && bx + by - (hx + hy) <= 2;
      el.classList.toggle('see-through', front);
    });
  });
}
