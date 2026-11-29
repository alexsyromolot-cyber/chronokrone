/**
 * Leben in der Kulisse: Tag und Nacht, funkelnde Sterne, Rauch und Glut am Meteor, Nebel über dem
 * Feld und Schnee in zwei Tiefen (hinten klein und langsam, vorn größer und schneller – das ergibt
 * Tiefe, ohne zusätzliche Grafik). Alles in Logik-Pixeln (320×180) und aus festen Pools: nach dem
 * Aufbau werden keine Objekte mehr erzeugt, nur wiederverwendet (flüssig auch nach Stunden).
 */
import { Container, Graphics } from 'pixi.js';
import { VIEW_H, VIEW_W } from './view';

const STARS = 18;
const SMOKE = 12;
const SNOW_BACK = 40;
const SNOW_FRONT = 22;
const FOG = 4;
/** Meteor in der Kulisse (Logik-Pixel), gemessen am grünen Leuchten in src/assets/battle/back.png. */
export const METEOR = { x: 245, y: 76 };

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
  /** Hinter Hintergrund-Details, vor dem Himmel: Sterne, Meteor-Rauch und -Glut. */
  readonly sky = new Container();
  /** Über dem Boden, unter den Figuren: Nebel, Licht-Tönung, hinterer Schnee. */
  readonly front = new Container();
  /** Ganz vorn, über den Figuren: vorderer, größerer Schnee. */
  readonly overlay = new Container();

  private stars: Graphics[] = [];
  private puffs: Puff[] = [];
  private flakes: Flake[] = [];
  private frontFlakes: Flake[] = [];
  private fog: Graphics[] = [];
  private glow: Graphics;
  private nightShade: Graphics;
  private dayLight: Graphics;
  private time = 0;

  constructor() {
    for (let i = 0; i < STARS; i++) {
      const s = new Graphics().rect(0, 0, 1, 1).fill('#ffffff');
      s.position.set(Math.floor(hash(i, 1) * VIEW_W), Math.floor(hash(i, 2) * 55));
      this.stars.push(s);
      this.sky.addChild(s);
    }

    // Grünes Pulsieren am Meteor (die Glut ist ins Bild gemalt, das hier lässt sie atmen).
    this.glow = new Graphics()
      .ellipse(METEOR.x, METEOR.y, 9, 3)
      .fill({ color: '#5cff6a', alpha: 0.07 })
      .ellipse(METEOR.x, METEOR.y, 4, 1.5)
      .fill({ color: '#b6ff9a', alpha: 0.1 });
    this.glow.blendMode = 'add';
    this.sky.addChild(this.glow);

    for (let i = 0; i < SMOKE; i++) {
      const g = new Graphics().circle(0, 0, 2.5).fill({ color: '#3c4252', alpha: 1 });
      const puff = { g, age: 0, life: 6, vx: 0 };
      this.resetPuff(puff, i);
      puff.age = (i / SMOKE) * puff.life;
      this.puffs.push(puff);
      this.sky.addChild(g);
    }

    // Nebelschwaden über dem Feld: flache, sehr blasse Bänder, die langsam seitwärts ziehen.
    for (let i = 0; i < FOG; i++) {
      const g = new Graphics();
      const w = 120 + hash(i, 11) * 80;
      g.ellipse(w / 2, 0, w / 2, 3 + hash(i, 12) * 2).fill({ color: '#c8d4ec', alpha: 1 });
      g.position.set(hash(i, 13) * VIEW_W, 118 + i * 9);
      g.alpha = 0.05;
      this.fog.push(g);
      this.front.addChild(g);
    }

    // Nacht: kühles Blau; Tag: Licht additiv aufhellen – die Kulisse ist für die Nacht gemalt.
    this.nightShade = new Graphics().rect(0, 0, VIEW_W, VIEW_H).fill('#0a1230');
    this.dayLight = new Graphics().rect(0, 0, VIEW_W, VIEW_H).fill('#6a7a9a');
    this.dayLight.blendMode = 'add';
    this.front.addChild(this.nightShade, this.dayLight);

    const flake = (size: number, list: Flake[], layer: Container, n: number, k: number, speed: number) => {
      for (let i = 0; i < n; i++) {
        const g = new Graphics().rect(0, 0, size, size).fill('#e8eef8');
        g.position.set(hash(i, k) * VIEW_W, hash(i, k + 1) * VIEW_H);
        list.push({
          g,
          speed: speed + hash(i, k + 2) * speed,
          drift: 2 + hash(i, k + 3) * 4,
          phase: hash(i, k + 4) * 6.3,
        });
        layer.addChild(g);
      }
    };
    // Hinten: 1 px (in halber Auflösung 0,5), langsam – vorn: 1 px voll, schneller und etwas durchscheinend.
    flake(0.5, this.flakes, this.front, SNOW_BACK, 3, 6);
    flake(1, this.frontFlakes, this.overlay, SNOW_FRONT, 20, 14);
    this.frontFlakes.forEach((f) => (f.g.alpha = 0.8));
  }

  private resetPuff(p: Puff, i: number): void {
    p.age = 0;
    p.life = 6 + hash(i, Math.floor(this.time)) * 4;
    p.vx = 1 + hash(i, 9) * 2;
    p.g.position.set(METEOR.x - 4 + (hash(i, Math.floor(this.time * 3)) - 0.5) * 10, METEOR.y - 4);
  }

  private fall(list: Flake[], dt: number, visible: (i: number) => boolean): void {
    list.forEach((f, i) => {
      f.g.visible = visible(i);
      if (!f.g.visible) return;
      f.g.y += f.speed * dt;
      f.g.x += Math.sin(this.time * 1.5 + f.phase) * f.drift * dt - 1.5 * dt;
      if (f.g.y > VIEW_H) {
        f.g.y = -2;
        f.g.x = (f.g.x + 97) % VIEW_W;
      }
      if (f.g.x < -2) f.g.x += VIEW_W + 4;
    });
  }

  /**
   * @param daylight 0 = Nacht, 1 = Tag (systems/daynight.ts)
   * @param winter   im Winter dichter Schnee, sonst nur vereinzelte Flocken (die Kulisse ist verschneit)
   */
  update(dt: number, daylight: number, winter: boolean, reduced: boolean): void {
    this.time += dt;
    this.nightShade.alpha = 0.22 * (1 - daylight);
    this.dayLight.alpha = 0.24 * daylight;

    // Sterne nur nachts, mit leichtem Funkeln.
    this.stars.forEach((s, i) => {
      const twinkle = reduced ? 1 : 0.55 + 0.45 * Math.sin(this.time * (1.3 + (i % 5) * 0.4) + i);
      s.alpha = (1 - daylight) * twinkle;
    });
    this.glow.alpha = reduced ? 0.8 : 0.65 + 0.35 * Math.sin(this.time * 1.6);

    // Rauch steigt vom Meteor auf, wird größer und blasser, treibt im Wind nach links.
    this.puffs.forEach((p, i) => {
      p.g.visible = !reduced;
      if (reduced) return;
      p.age += dt;
      if (p.age >= p.life) this.resetPuff(p, i);
      const k = p.age / p.life;
      p.g.y = METEOR.y - 4 - k * 46;
      p.g.x -= p.vx * dt + Math.sin(this.time * 0.9 + i) * 0.08;
      p.g.scale.set(0.6 + k * 2.2);
      p.g.alpha = 0.16 * Math.sin(Math.PI * k);
    });

    this.fog.forEach((g, i) => {
      g.visible = !reduced;
      g.x -= dt * (2 + i);
      if (g.x < -220) g.x = VIEW_W + 10;
      g.alpha = 0.04 + 0.02 * Math.sin(this.time * 0.4 + i);
    });

    // Schnee: dicht im Winter, sonst nur jede vierte Flocke.
    const show = (i: number) => !reduced && (winter || i % 4 === 0);
    this.fall(this.flakes, dt, show);
    this.fall(this.frontFlakes, dt, show);
  }
}
