/**
 * Lädt die Grafik des Schlachtfelds:
 *  - Figuren aus `figures-hd` (SpriteCook-Grafik, gebaut mit `npm run art` aus art/figures),
 *  - die neue Kulisse (Hinter- und Vordergrund-Ebene) und die Mauer aus src/assets/battle/,
 *  - den Taghimmel der alten Kulisse (`npm run sprites`) nur noch als Tag-Tönung.
 *
 * Bilder werden über ein <img> geladen statt über fetch – das funktioniert im Browser,
 * auf GitHub Pages und in der Desktop-App (file://) gleichermaßen. Das Atlas-JSON ist
 * per Import im Bundle, braucht also gar keinen Netzwerkzugriff.
 */
import { Rectangle, Texture } from 'pixi.js';
import figuresUrl from '../assets/sprites/figures-hd.png';
import figuresAtlas from '../assets/sprites/figures-hd.json';
import backUrl from '../assets/battle/back.png';
import groundUrl from '../assets/battle/ground.png';
import wallUrl from '../assets/battle/wall.png';

export type AnimName = 'idle' | 'walk' | 'attack' | 'hit' | 'death';

interface AtlasJson {
  frames: Record<string, { frame: { x: number; y: number; w: number; h: number } }>;
  animations: Record<string, string[]>;
}

export async function loadTexture(url: string): Promise<Texture> {
  const img = new Image();
  img.src = url;
  await img.decode();
  const tex = Texture.from(img);
  // Pixelart: nie weichzeichnen.
  tex.source.scaleMode = 'nearest';
  return tex;
}

export class Atlas {
  private readonly anims = new Map<string, Texture[]>();

  private constructor(
    base: Texture,
    atlas: AtlasJson,
    readonly backdrop: Record<'back' | 'ground' | 'wall', Texture>,
  ) {
    const frame = new Map<string, Texture>();
    for (const [name, f] of Object.entries(atlas.frames)) {
      frame.set(
        name,
        new Texture({
          source: base.source,
          frame: new Rectangle(f.frame.x, f.frame.y, f.frame.w, f.frame.h),
        }),
      );
    }
    for (const [name, list] of Object.entries(atlas.animations)) {
      this.anims.set(
        name,
        list.map((n) => frame.get(n)!),
      );
    }
  }

  static async load(): Promise<Atlas> {
    const [base, back, ground, wall] = await Promise.all(
      [figuresUrl, backUrl, groundUrl, wallUrl].map(loadTexture),
    );
    return new Atlas(base!, figuresAtlas as AtlasJson, { back: back!, ground: ground!, wall: wall! });
  }

  /** Bilder einer Animation, z. B. ('knight', 'attack'); null, wenn es (noch) keine neue Grafik gibt. */
  anim(id: string, name: AnimName): Texture[] | null {
    return this.anims.get(`${id}_${name}`) ?? null;
  }
}
