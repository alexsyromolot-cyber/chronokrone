/**
 * Pixel-Icons der Oberfläche. Zuerst die neuen aus dem UI-Kit bzw. den Icon-Blättern (SpriteCook,
 * `npm run art` → src/assets/ui-hd/), sonst die alten aus `npm run sprites` (src/assets/ui/).
 * Vite sammelt alle Dateien beim Build ein; im Code genügt der Name, z. B. 'res-gold'.
 */
import { NARRATOR_SPRITE } from '../render/icons';
import { spriteUrl } from '../render/pixel';

const oldFiles = import.meta.glob<string>('../assets/ui/*.png', { eager: true, import: 'default' });
const newFiles = import.meta.glob<string>('../assets/ui-hd/*.png', { eager: true, import: 'default' });

const toMap = (files: Record<string, string>) =>
  new Map(Object.entries(files).map(([path, url]) => [path.replace(/^.*\/(.+)\.png$/, '$1'), url]));
const byOld = toMap(oldFiles);
const byNew = toMap(newFiles);

/** Alte Namen, deren neues Gegenstück anders heißt (Knöpfe der Kopfleiste). */
const ALIAS: Record<string, string> = {
  'btn-save': 'kit-save',
  'btn-settings': 'kit-settings',
  'btn-fullscreen': 'kit-fullscreen',
};

/** URL eines Icons oder null, wenn es (noch) keins gibt – dann zeigt der Aufrufer einen Ersatz. */
export function uiIcon(name: string): string | null {
  return byNew.get(ALIAS[name] ?? name) ?? byOld.get(name) ?? null;
}

/** Neues Reiter-Icon eines Raums (null = alte Code-Grafik verwenden). */
export function roomTabIcon(room: string): string | null {
  return byNew.get(`tab-${room}`) ?? null;
}

/** Bild des Erzählers: der neue Geist (SpriteCook), sonst der alte Code-Geist. */
export function narratorUrl(): string {
  return byNew.get('narrator') ?? spriteUrl(NARRATOR_SPRITE);
}

/** Abgenommene Figuren als Einzelbilder (64 px) und Kopf-Porträts, gebaut von `npm run art`. */
const figFiles = import.meta.glob<string>('../assets/figures/*.png', { eager: true, import: 'default' });
const byFig = toMap(figFiles);

/** Ganze Figur (Klasse oder Alien), null = noch keine neue Grafik. */
export function figureUrl(id: string): string | null {
  return byFig.get(id) ?? null;
}

/** Kopf-Porträt einer Figur, null = noch keine neue Grafik. */
export function portraitUrl(id: string): string | null {
  return byFig.get(`portrait-${id}`) ?? null;
}
