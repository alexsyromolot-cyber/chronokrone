/**
 * Projektile der Fernkämpfer, im Code als feine Pixelgrafik gezeichnet (halbe Logik-Pixel wie die
 * neuen Figuren):
 *   Pfeil  (Bogenschütze): Holzschaft, Eisenspitze, weiße Federn; fliegt im leichten Bogen und
 *                          zeigt dabei immer in Flugrichtung.
 *   Blitz  (Hexenmeister, sonstige Magie): leuchtende Kugel in der Klassenfarbe mit Funkenspur.
 * Beim Ankommen gibt es einen kleinen Einschlag. Feste Anzahl Objekte im Pool – kein Müll im Kampf.
 */
import { Graphics, type Container } from 'pixi.js';
import { BATTLE } from '../data/enemies';
import type { Effects } from './effects';

const POOL = 24;
/** Flugzeit in Sekunden – dieselbe wie in der Logik, dort zählt der Schaden beim Einschlag. */
const FLIGHT = BATTLE.shotFlight;
/** Schwerkraft für den Pfeilbogen (Logik-Pixel / s²). */
const ARC = 260;

interface Shot {
  g: Graphics;
  kind: 'arrow' | 'bolt';
  color: string;
  t: number;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  /** Anfangsgeschwindigkeit nach oben, damit der Pfeil trotz Schwerkraft genau ankommt. */
  vy0: number;
  active: boolean;
}

function drawArrow(g: Graphics): void {
  // Nach rechts zeigend, Ursprung in der Mitte, in Logik-Pixeln (auf dem Bildschirm ×6): 12 lang,
  // heller Schaft mit dunkler Kante, damit er vor Wald und Himmel gut zu sehen ist.
  g.clear()
    .rect(-7, -0.6, 10.5, 1.2)
    .fill('#2a1a0e')
    .rect(-7, -0.35, 10.5, 0.7)
    .fill('#d9a25e')
    .poly([3, -1.6, 6, 0, 3, 1.6])
    .fill('#2a1a0e')
    .poly([3.4, -1, 5.3, 0, 3.4, 1])
    .fill('#e8edf5')
    .poly([-7.5, -2, -4.5, -0.4, -6.5, -0.4])
    .fill('#ffffff')
    .poly([-7.5, 2, -4.5, 0.4, -6.5, 0.4])
    .fill('#ffffff');
}

function drawBolt(g: Graphics, color: string): void {
  g.clear()
    .circle(0, 0, 3)
    .fill({ color, alpha: 0.3 })
    .circle(0, 0, 1.6)
    .fill(color)
    .circle(-0.3, -0.3, 0.7)
    .fill('#ffffff');
}

export class Projectiles {
  private readonly shots: Shot[] = [];
  private next = 0;

  constructor(
    layer: Container,
    private readonly effects: Effects,
    /** Zusätzlicher gezeichneter Effekt beim Einschlag (Zauberexplosion), falls vorhanden. */
    private readonly onImpact?: (kind: 'arrow' | 'bolt', x: number, y: number) => void,
  ) {
    for (let i = 0; i < POOL; i++) {
      const g = new Graphics();
      g.visible = false;
      layer.addChild(g);
      this.shots.push({
        g,
        kind: 'arrow',
        color: '#fff',
        t: 0,
        x0: 0,
        y0: 0,
        x1: 0,
        y1: 0,
        vy0: 0,
        active: false,
      });
    }
  }

  fire(kind: 'arrow' | 'bolt', x0: number, y0: number, x1: number, y1: number, color: string): void {
    const s = this.shots[this.next]!;
    this.next = (this.next + 1) % POOL;
    s.kind = kind;
    s.color = color;
    s.t = 0;
    s.x0 = x0;
    s.y0 = y0;
    s.x1 = x1;
    s.y1 = y1;
    // y(t) = y0 + vy0·t + ½·ARC·t²  muss bei t = FLIGHT genau y1 sein.
    s.vy0 = kind === 'arrow' ? (y1 - y0 - 0.5 * ARC * FLIGHT * FLIGHT) / FLIGHT : (y1 - y0) / FLIGHT;
    s.active = true;
    if (kind === 'arrow') drawArrow(s.g);
    else drawBolt(s.g, color);
    s.g.blendMode = kind === 'bolt' ? 'add' : 'normal';
    s.g.visible = true;
    this.place(s);
  }

  update(dt: number, reduced: boolean): void {
    for (const s of this.shots) {
      if (!s.active) continue;
      s.t += dt;
      if (s.t >= FLIGHT) {
        s.active = false;
        s.g.visible = false;
        this.onImpact?.(s.kind, s.x1, s.y1);
        // Einschlag: Pfeil sprüht Funken zurück, Zauber platzt mit Lichtblitz und Stoßwelle.
        if (s.kind === 'arrow') this.effects.spark(s.x1, s.y1, '#ffe9b0', reduced ? 2 : 5, Math.PI, 1.6);
        else {
          this.effects.ring(s.x1, s.y1, s.color, 1, reduced ? 6 : 10, 0.25);
          if (!reduced) {
            this.effects.ring(s.x1, s.y1, '#ffffff', 1, 5, 0.15, true);
            this.effects.spark(s.x1, s.y1, s.color, 9);
          }
        }
        continue;
      }
      this.place(s);
      // Zauber zieht eine kurze Funkenspur.
      if (s.kind === 'bolt' && !reduced) this.effects.spark(s.g.x, s.g.y, s.color, 1, Math.PI, 1.2);
      // Pfeil zieht eine feine helle Spur.
      if (s.kind === 'arrow' && !reduced && Math.random() < 0.5)
        this.effects.spark(s.g.x, s.g.y, '#f6e7c6', 1, Math.atan2(s.vy0, 1) + Math.PI, 0.4);
    }
  }

  private place(s: Shot): void {
    const t = Math.min(s.t, FLIGHT);
    const vx = (s.x1 - s.x0) / FLIGHT;
    const ay = s.kind === 'arrow' ? ARC : 0;
    s.g.position.set(s.x0 + vx * t, s.y0 + s.vy0 * t + 0.5 * ay * t * t);
    // Der Pfeil zeigt in Flugrichtung (Tangente der Flugbahn).
    if (s.kind === 'arrow') s.g.rotation = Math.atan2(s.vy0 + ay * t, vx);
  }
}
