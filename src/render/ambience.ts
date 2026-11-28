/**
 * Leben in der Kulisse (Etappe 6): Tag und Nacht, funkelnde Sterne, Rauch aus dem
 * Meteorkrater, Schnee im Winter. Alles in Logik-Pixeln (320×180) und aus festen Pools –
 * es werden nach dem Aufbau keine Objekte mehr erzeugt, nur wiederverwendet.
 */
import { Container, Graphics, Sprite, type Texture } from 'pixi.js';
import { VIEW_W } from './view';

const STARS = 14;
const SMOKE = 9;
const SNOW = 46;
/** Kraterrand (Logik-Pixel), siehe Kulisse in scripts/sprites/backdrop.mjs. */
const CRATER = { x: 240, y: 124 };

interface Puff {
  g: Graphics;
  age: number;
  life: number;
  vx: number;
}

interface Flake {
  g: Graphics;
  speed: number;
  drift: number;
  phase: number;
}

/** Deterministische „Zufallszahlen“ für die Startverteilung – gleiche Kulisse bei jedem Laden. */
const hash = (i: number, k: number) => {
  const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
  return v - Math.floor(v);
};

export class Ambience {
  /** Hinter Bergen und Wald: Taghimmel und Sterne. */
  readonly sky = new Container();
  /** Über dem Boden, unter den Figuren: Rauch, Licht-Tönung, Schnee. */
  readonly front = new Container();

  private daySky: Sprite;
  private stars: Graphics[] = [];
  private puffs: Puff[] = [];
  private flakes: Flake[] = [];
  private nightShade: Graphics;
  private dayLight: Graphics;
  private time = 0;

  constructor(skyDay: Texture, hdScale: number) {
    this.daySky = new Sprite(skyDay);
    this.daySky.scale.set(hdScale);
    this.sky.addChild(this.daySky);

    for (let i = 0; i < STARS; i++) {
      const s = new Graphics().rect(0, 0, 1, 1).fill('#ffffff');
      s.position.set(Math.floor(hash(i, 1) * VIEW_W), Math.floor(hash(i, 2) * 90));
      this.stars.push(s);
      this.sky.addChild(s);
    }

    // Nacht: kühles Blau über der Landschaft (Figuren liegen darüber und bleiben gut lesbar).
    this.nightShade = new Graphics().rect(0, 0, VIEW_W, 180).fill('#0a1230');
    // Tag: Licht additiv aufhellen – die Kulisse ist für die Nacht gezeichnet.
    this.dayLight = new Graphics().rect(0, 0, VIEW_W, 180).fill('#5a6a8a');
    this.dayLight.blendMode = 'add';
    this.front.addChild(this.nightShade, this.dayLight);

    for (let i = 0; i < SMOKE; i++) {
      const g = new Graphics().circle(0, 0, 3).fill({ color: '#6a6470', alpha: 1 });
      const puff = { g, age: (i / SMOKE) * 6, life: 6, vx: 0 };
      this.resetPuff(puff, i);
      puff.age = (i / SMOKE) * puff.life;
      this.puffs.push(puff);
      this.front.addChild(g);
    }

    for (let i = 0; i < SNOW; i++) {
      const g = new Graphics().rect(0, 0, 1, 1).fill('#e8eef8');
      g.position.set(hash(i, 3) * VIEW_W, hash(i, 4) * 180);
      this.flakes.push({ g, speed: 8 + hash(i, 5) * 10, drift: 2 + hash(i, 6) * 4, phase: hash(i, 7) * 6.3 });
      this.front.addChild(g);
    }
  }

  private resetPuff(p: Puff, i: number): void {
    p.age = 0;
    p.life = 5 + hash(i, Math.floor(this.time)) * 3;
    p.vx = 1.5 + hash(i, 9) * 2;
    p.g.position.set(CRATER.x + (hash(i, Math.floor(this.time * 3)) - 0.5) * 10, CRATER.y);
  }

  /**
   * @param daylight 0 = Nacht, 1 = Tag (systems/daynight.ts)
   * @param winter   Schnee fällt nur im Winter
   */
  update(dt: number, daylight: number, winter: boolean, reduced: boolean): void {
    this.time += dt;
    this.daySky.alpha = daylight;
    this.nightShade.alpha = 0.28 * (1 - daylight);
    this.dayLight.alpha = 0.22 * daylight;

    // Sterne nur nachts, mit leichtem Funkeln.
    this.stars.forEach((s, i) => {
      const twinkle = reduced ? 1 : 0.55 + 0.45 * Math.sin(this.time * (1.3 + (i % 5) * 0.4) + i);
      s.alpha = (1 - daylight) * twinkle;
    });

    // Rauch steigt aus dem Krater, wird größer und blasser, treibt im Wind nach links.
    this.puffs.forEach((p, i) => {
      if (reduced) {
        p.g.visible = false;
        return;
      }
      p.g.visible = true;
      p.age += dt;
      if (p.age >= p.life) this.resetPuff(p, i);
      const k = p.age / p.life;
      p.g.y = CRATER.y - k * 34;
      p.g.x -= p.vx * dt + Math.sin(this.time * 0.9 + i) * 0.08;
      p.g.scale.set(0.6 + k * 1.6);
      p.g.alpha = 0.22 * Math.sin(Math.PI * k);
    });

    // Schnee: fällt leicht schaukelnd, unten wieder nach oben gesetzt.
    for (const f of this.flakes) {
      f.g.visible = winter && !reduced;
      if (!f.g.visible) continue;
      f.g.y += f.speed * dt;
      f.g.x += Math.sin(this.time * 1.5 + f.phase) * f.drift * dt;
      if (f.g.y > 180) {
        f.g.y = -2;
        f.g.x = (f.g.x + 97) % VIEW_W;
      }
    }
  }
}
