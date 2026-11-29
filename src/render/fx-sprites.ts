/**
 * Gezeichnete Kampfeffekte (SpriteCook, art/fx/): Zauberexplosion, Schwerthieb, Alien-Schleim und
 * Krit-Stern. Jeder Effekt ist ein Bildstreifen aus quadratischen Einzelbildern und wird einmal
 * abgespielt. Fester Vorrat an Sprites (Pool), damit im Kampf keine Objekte neu entstehen.
 *
 * Fehlen die Bilder (kaputte Datei), bleibt es still bei den Code-Effekten aus effects.ts.
 */
import { AnimatedSprite, Rectangle, Texture, type Container } from 'pixi.js';
import critUrl from '../assets/fx/crit.png';
import magicUrl from '../assets/fx/magic.png';
import slashUrl from '../assets/fx/slash.png';
import slimeUrl from '../assets/fx/slime.png';
import { loadTexture } from './atlas';

export type FxName = 'magic' | 'slash' | 'slime' | 'crit';

const URLS: Record<FxName, string> = { magic: magicUrl, slash: slashUrl, slime: slimeUrl, crit: critUrl };
const POOL = 16;
/** Die Effekte sind 71 px groß gezeichnet; ½ wie die Figuren → etwa 35 Logik-Pixel. */
const BASE_SCALE = 0.5;

export class FxSprites {
  private readonly pool: AnimatedSprite[] = [];
  private next = 0;

  private constructor(
    private readonly frames: Record<FxName, Texture[]>,
    layer: Container,
  ) {
    for (let i = 0; i < POOL; i++) {
      const s = new AnimatedSprite(frames.magic);
      s.anchor.set(0.5);
      s.visible = false;
      s.loop = false;
      s.blendMode = 'add';
      s.onComplete = () => (s.visible = false);
      layer.addChild(s);
      this.pool.push(s);
    }
  }

  static async create(layer: Container): Promise<FxSprites | null> {
    try {
      const entries = await Promise.all(
        (Object.keys(URLS) as FxName[]).map(async (name) => {
          const tex = await loadTexture(URLS[name]);
          const size = tex.height;
          const n = Math.floor(tex.width / size);
          const list = Array.from(
            { length: n },
            (_, i) => new Texture({ source: tex.source, frame: new Rectangle(i * size, 0, size, size) }),
          );
          return [name, list] as const;
        }),
      );
      return new FxSprites(Object.fromEntries(entries) as Record<FxName, Texture[]>, layer);
    } catch {
      return null;
    }
  }

  /**
   * Effekt an (x, y) abspielen. scale = Größe relativ zum Normalmaß, flip = gespiegelt
   * (z. B. Hieb nach links), speed = Bilder pro Sekunde ÷ 60.
   */
  play(
    name: FxName,
    x: number,
    y: number,
    opts: { scale?: number; flip?: boolean; speed?: number } = {},
  ): void {
    const s = this.pool[this.next]!;
    this.next = (this.next + 1) % POOL;
    s.textures = this.frames[name];
    // Schleim ist undurchsichtig zu sehen, Licht-Effekte leuchten additiv.
    s.blendMode = name === 'slime' ? 'normal' : 'add';
    const k = BASE_SCALE * (opts.scale ?? 1);
    s.scale.set(opts.flip ? -k : k, k);
    s.position.set(x, y);
    s.animationSpeed = opts.speed ?? 0.35;
    s.visible = true;
    s.gotoAndPlay(0);
  }
}
