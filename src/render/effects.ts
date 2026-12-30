/**
 * Juice: Partikel (PixiJS) und aufsteigende Zahlen (HTML über dem Canvas).
 *
 * Beides mit Objekt-Pools: Statt bei jedem Treffer neue Objekte zu erzeugen und
 * wegzuwerfen, werden feste Mengen wiederverwendet. Das hält den Speicher auch nach
 * Stunden flach (Qualitätsregel „flüssig nach Stunden“).
 *
 * Zahlen als HTML statt Pixi-Text, weil Text auf 320×180 hochskaliert matschig wird.
 */
import type { Container } from 'pixi.js';
import { Graphics } from 'pixi.js';
import { formatNumber } from '../core/format';
import { decimalSeparator } from '../i18n';
import { uiIcon } from '../ui/ui-icons';

interface Particle {
  g: Graphics;
  vx: number;
  vy: number;
  life: number;
  /** Anfangs-Lebensdauer – für weiches Ausblenden und Schrumpfen. */
  maxLife: number;
  /** Partikel fallen, Geschosse fliegen gerade. */
  gravity: number;
  /** Kantenlänge in Logik-Pixeln (½ = so fein wie die neuen Figuren). */
  size: number;
  /** Schrumpft zum Ende hin (Funken), statt nur durchsichtig zu werden. */
  shrink: boolean;
}

/** Ring oder Lichtblitz: wächst von r0 auf r1 und blendet dabei aus. */
interface Ring {
  g: Graphics;
  t: number;
  dur: number;
  r0: number;
  r1: number;
  color: string;
  filled: boolean;
}

const PARTICLES = 420;
const RINGS = 40;
const FLOATERS = 40;
/** Münzen, die von einem Abschuss in die Währungsleiste fliegen (Pool). */
const COINS = 16;
const COIN_MS = 650;

export class Effects {
  private readonly particles: Particle[] = [];
  private nextParticle = 0;
  private readonly rings: Ring[] = [];
  private nextRing = 0;
  private readonly floaters: HTMLSpanElement[] = [];
  private nextFloater = 0;
  private readonly coins: HTMLImageElement[] = [];
  private nextCoin = 0;

  constructor(
    layer: Container,
    domLayer: HTMLElement,
    /** Wo ein Punkt der Effekt-Ebene auf dem Bildschirm liegt (Anteil 0–1). */
    private readonly project: (x: number, y: number) => { left: number; top: number },
  ) {
    for (let i = 0; i < PARTICLES; i++) {
      const g = new Graphics().rect(-0.5, -0.5, 1, 1).fill('#ffffff');
      g.visible = false;
      layer.addChild(g);
      this.particles.push({ g, vx: 0, vy: 0, life: 0, maxLife: 1, gravity: 0, size: 1, shrink: false });
    }
    for (let i = 0; i < RINGS; i++) {
      const g = new Graphics();
      g.visible = false;
      g.blendMode = 'add';
      layer.addChild(g);
      this.rings.push({ g, t: 0, dur: 1, r0: 0, r1: 0, color: '#fff', filled: false });
    }
    for (let i = 0; i < FLOATERS; i++) {
      const span = document.createElement('span');
      span.className = 'floater';
      // Animation über CSS; nach Ende einfach unsichtbar, bis der Pool sie wiederverwendet.
      span.addEventListener('animationend', () => span.classList.remove('show'));
      domLayer.appendChild(span);
      this.floaters.push(span);
    }
    const coinUrl = uiIcon('res-gold');
    for (let i = 0; coinUrl && i < COINS; i++) {
      const img = document.createElement('img');
      img.src = coinUrl;
      img.className = 'flying-coin';
      img.alt = '';
      img.hidden = true;
      document.body.appendChild(img);
      this.coins.push(img);
    }
  }

  /**
   * Münze fliegt vom Schlachtfeld (Logik-Koordinaten) zum Gold in der Währungsleiste.
   * Fliegt in einem Bogen (Web Animations API) und ploppt am Ziel kurz auf.
   */
  flyCoin(x: number, y: number, canvas: HTMLElement): void {
    const coin = this.coins[this.nextCoin];
    const target = document.querySelector<HTMLElement>('.res-gold .res-icon, .res-gold');
    if (!coin || !target) return;
    this.nextCoin = (this.nextCoin + 1) % this.coins.length;
    const from = canvas.getBoundingClientRect();
    const to = target.getBoundingClientRect();
    const p = this.project(x, y);
    const sx = from.left + p.left * from.width;
    const sy = from.top + p.top * from.height;
    const tx = to.left + to.width / 2 - sx;
    const ty = to.top + to.height / 2 - sy;
    coin.hidden = false;
    coin.style.left = `${sx - 12}px`;
    coin.style.top = `${sy - 12}px`;
    // Erst nach oben ausholen, dann in die Leiste – wirkt wie ein Wurf, nicht wie ein Lineal.
    const anim = coin.animate(
      [
        { transform: 'translate(0, 0) scale(1)', opacity: 1 },
        { transform: `translate(${tx * 0.35}px, ${ty * 0.35 - 60}px) scale(1.2)`, opacity: 1, offset: 0.4 },
        { transform: `translate(${tx}px, ${ty}px) scale(0.7)`, opacity: 0.9 },
      ],
      { duration: COIN_MS, easing: 'ease-in' },
    );
    // Am Ziel kurz aufploppen und verglühen – die Leiste selbst wird ständig neu geschrieben,
    // ein Effekt dort ginge verloren.
    anim.onfinish = () => {
      const pop = coin.animate(
        [
          { transform: `translate(${tx}px, ${ty}px) scale(0.7)`, opacity: 1 },
          { transform: `translate(${tx}px, ${ty}px) scale(1.8)`, opacity: 0 },
        ],
        { duration: 220, easing: 'ease-out' },
      );
      pop.onfinish = () => (coin.hidden = true);
    };
  }

  /** Ein Partikel aus dem Pool holen und einstellen. */
  private emit(
    x: number,
    y: number,
    color: string,
    vx: number,
    vy: number,
    life: number,
    opts: { gravity?: number; size?: number; glow?: boolean; shrink?: boolean } = {},
  ): void {
    const p = this.particles[this.nextParticle]!;
    this.nextParticle = (this.nextParticle + 1) % PARTICLES;
    p.g.tint = color;
    p.g.alpha = 1;
    p.g.position.set(x, y);
    p.g.visible = true;
    p.g.blendMode = opts.glow ? 'add' : 'normal';
    p.size = opts.size ?? 1;
    p.g.scale.set(p.size);
    p.vx = vx;
    p.vy = vy;
    p.life = life;
    p.maxLife = life;
    p.gravity = opts.gravity ?? 0;
    p.shrink = !!opts.shrink;
  }

  /** Splitter (Schnee, Blech, Schleim): fliegen auseinander, fallen und blenden aus. */
  burst(x: number, y: number, color: string, count: number): void {
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + Math.random() * 0.6;
      const speed = 18 + Math.random() * 42;
      this.emit(
        x,
        y,
        color,
        Math.cos(angle) * speed,
        Math.sin(angle) * speed - 28,
        0.35 + Math.random() * 0.35,
        {
          gravity: 150,
          size: Math.random() < 0.35 ? 1.5 : 1,
        },
      );
    }
  }

  /** Funken: klein, hell leuchtend, schnell, schrumpfen am Ende – für Einschläge und Klingen. */
  spark(x: number, y: number, color: string, count: number, dir = 0, spread = Math.PI * 2): void {
    for (let i = 0; i < count; i++) {
      const angle = dir + (Math.random() - 0.5) * spread;
      const speed = 40 + Math.random() * 70;
      this.emit(x, y, color, Math.cos(angle) * speed, Math.sin(angle) * speed, 0.18 + Math.random() * 0.2, {
        gravity: 60,
        size: 0.5 + Math.random() * 0.5,
        glow: true,
        shrink: true,
      });
    }
  }

  /** Staubwolke: langsam aufsteigende, große, weiche Flocken (Mauertreffer, Aufprall). */
  dust(x: number, y: number, count: number, color = '#c9cdd6'): void {
    for (let i = 0; i < count; i++) {
      this.emit(
        x + (Math.random() - 0.5) * 6,
        y,
        color,
        (Math.random() - 0.5) * 24,
        -8 - Math.random() * 16,
        0.5 + Math.random() * 0.4,
        {
          size: 1.5 + Math.random() * 1.5,
          gravity: -6,
        },
      );
    }
  }

  /** Ring (Stoßwelle) oder gefüllter Lichtblitz, der wächst und verblasst. */
  ring(x: number, y: number, color: string, r0: number, r1: number, dur: number, filled = false): void {
    const r = this.rings[this.nextRing]!;
    this.nextRing = (this.nextRing + 1) % RINGS;
    r.g.position.set(x, y);
    r.g.visible = true;
    Object.assign(r, { t: 0, dur, r0, r1, color, filled });
    this.drawRing(r);
  }

  private drawRing(r: Ring): void {
    const k = Math.min(1, r.t / r.dur);
    const rad = r.r0 + (r.r1 - r.r0) * (1 - (1 - k) ** 2);
    r.g.clear();
    if (r.filled) r.g.circle(0, 0, rad).fill({ color: r.color, alpha: 0.55 * (1 - k) });
    else r.g.circle(0, 0, rad).stroke({ color: r.color, width: 1, alpha: 0.9 * (1 - k) });
  }

  /** Pfeil oder Zauberblitz: fliegt in FLIGHT Sekunden vom Schützen zum Ziel. */
  projectile(x0: number, y0: number, x1: number, y1: number, color: string): void {
    const FLIGHT = 0.16;
    const p = this.particles[this.nextParticle]!;
    this.nextParticle = (this.nextParticle + 1) % PARTICLES;
    p.g.tint = color;
    p.g.alpha = 1;
    p.g.position.set(x0, y0);
    p.g.visible = true;
    p.g.blendMode = 'add';
    p.size = 2;
    p.g.scale.set(2);
    p.shrink = false;
    p.maxLife = FLIGHT;
    p.vx = (x1 - x0) / FLIGHT;
    p.vy = (y1 - y0) / FLIGHT;
    p.life = FLIGHT;
    p.gravity = 0;
  }

  update(dt: number): void {
    for (const p of this.particles) {
      if (p.life <= 0) continue;
      p.life -= dt;
      p.vy += p.gravity * dt;
      p.g.x += p.vx * dt;
      p.g.y += p.vy * dt;
      const k = Math.max(0, p.life / p.maxLife);
      p.g.alpha = Math.min(1, k * 2.5);
      if (p.shrink) p.g.scale.set(p.size * (0.4 + 0.6 * k));
      if (p.life <= 0) p.g.visible = false;
    }
    for (const r of this.rings) {
      if (!r.g.visible) continue;
      r.t += dt;
      if (r.t >= r.dur) r.g.visible = false;
      else this.drawRing(r);
    }
  }

  text(
    x: number,
    y: number,
    text: string,
    variant: 'hit' | 'click' | 'gold' | 'scrap' | 'level' | 'crit',
  ): void {
    const span = this.floaters[this.nextFloater]!;
    this.nextFloater = (this.nextFloater + 1) % FLOATERS;
    span.textContent = text;
    span.className = `floater ${variant}`;
    const p = this.project(x, y);
    span.style.left = `${p.left * 100}%`;
    span.style.top = `${p.top * 100}%`;
    // Reflow erzwingen, damit die CSS-Animation auch bei Wiederverwendung neu startet.
    void span.offsetWidth;
    span.classList.add('show');
  }

  number(x: number, y: number, amount: number, variant: 'hit' | 'click'): void {
    this.text(
      x,
      y,
      formatNumber(amount, { decimalSeparator: decimalSeparator(), smallDecimals: 1 }),
      variant,
    );
  }

  loot(x: number, y: number, gold: number, scrap: boolean): void {
    this.text(
      x,
      y,
      `+${formatNumber(gold, { decimalSeparator: decimalSeparator(), smallDecimals: 1 })}`,
      'gold',
    );
    if (scrap) this.text(x + 8, y - 8, '+1 ⚙', 'scrap');
  }
}
