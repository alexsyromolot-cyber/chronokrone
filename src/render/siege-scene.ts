/**
 * Darstellung der Belagerung (PixiJS): die gebaute Stadt von schräg oben, Horden von allen Seiten.
 * Liest den Spielzustand, verändert ihn nie – Schläge des Königs gehen als Rückruf nach außen.
 *
 * Gleiche Rautenmaße wie der Bauplatz im Dorf (ui/iso-hd.ts): ein Kartenfeld = 224×112 Bildpunkte.
 * Aus dem Feld der Logik (Bergfried = 0|0, ein Kartenfeld = SIEGE.tile) wird
 *   Welt-x = (x − y) / tile × 112,  Welt-y = (x + y) / tile × 56.
 * Die Kamera zoomt so, dass Stadt und Vorfeld den Bildschirm füllen.
 *
 * Tausende Gegner: normale Sprites aus einem Vorrat, Bilder werden von Hand weitergeschaltet
 * (kein AnimatedSprite), Effekte je Bild gedeckelt.
 */
import type { Texture } from 'pixi.js';
import { Application, Container, Graphics, Sprite } from 'pixi.js';
import { ENEMIES } from '../data/enemies';
import { epochDef } from '../data/epochs';
import { DRONE } from '../data/events';
import { SIEGE } from '../data/siege';
import { t } from '../i18n';
import { townOf, type Town } from '../systems/field';
import { isActive } from '../systems/hunt';
import type { FxEvent, GameState } from '../systems/state';
import { tileKey } from '../systems/structures';
import { attackInterval, troops } from '../systems/units';
import { Atlas, type AnimName } from './atlas';
import { Effects } from './effects';
import { FxSprites } from './fx-sprites';
import { spriteTexture } from './pixel';
import { Projectiles } from './projectiles';
import { ENEMY_SPRITES, UNIT_SPRITES } from './sprites';
import { TownArt } from './town-art';
import { VIEW_H, VIEW_W } from './view';

export interface SiegeSceneOptions {
  /** Schlag des Königs an einer Stelle des Felds. */
  onStrike: (x: number, y: number) => void;
  onDroneClick: () => void;
  onAchievement?: (id: string) => void;
  /** Effekt-Ereignisse für Sounds – gleiche Arten höchstens einmal je Bild. */
  onFx?: (fx: FxEvent) => void;
  reducedMotion: () => boolean;
}

/** Halbe Rautenbreite und -höhe je Feld-Einheit. */
const KX = 112 / SIEGE.tile;
const KY = 56 / SIEGE.tile;
/** Effekte rechnen in halben Bildpunkten (so groß wie früher auf dem 320×180-Feld). */
const FX = 2;
/** So viele Kartenfelder Vorfeld sind rund um die Stadt mindestens zu sehen. */
const MARGIN_TILES = 1.9;
const SWARM_SCALE = 0.86;
const MAX_CORPSES = 160;
/** Effekte je Bild: darüber nur noch das Nötigste, sonst sieht man vor Blitzen nichts mehr. */
const FX_BUDGET = 7;

const wx = (x: number, y: number) => (x - y) * KX;
const wy = (x: number, y: number) => (x + y) * KY;

interface View {
  sprite: Sprite;
  shadow: Sprite;
  anims: Partial<Record<AnimName, Texture[]>> | null;
  phase: number;
  scale: number;
  flash: number;
  lastHp: number;
  bar: Graphics | null;
  /** Truppen: Zeit seit dem letzten Schlag und zuletzt gesehene Abklingzeit. */
  attack: number;
  lastCd: number;
  flip: boolean;
}

export class SiegeScene {
  private readonly world = new Container();
  private readonly ground = new Container();
  private readonly things = new Container();
  private readonly fxLayer = new Container();
  /** Licht liegt über der Nacht-Tönung und fährt mit der Kamera mit. */
  private readonly lights = new Container();
  private readonly tint = new Graphics();
  private readonly hand = new Graphics();
  private readonly enemies = new Map<number, View>();
  private readonly units = new Map<number, View>();
  private readonly spare: Sprite[] = [];
  private readonly corpses: { view: View; t: number }[] = [];
  private readonly effects: Effects;
  private readonly projectiles: Projectiles;
  private fx: FxSprites | null = null;
  private drone: Sprite | null = null;
  private time = 0;
  private shake = 0;
  private zoom = 1;
  private camX = 0;
  private camY = 0;
  private town: Town | null = null;
  private dawn = -1;
  private pointer: { x: number; y: number; down: boolean; inside: boolean } = {
    x: 0,
    y: 0,
    down: false,
    inside: false,
  };
  private strikeWait = 0;
  private lootGold = 0;
  private lootWait = 0;
  private readonly sizer: HTMLElement;

  private constructor(
    private readonly app: Application,
    private readonly host: HTMLElement,
    fxDom: HTMLElement,
    private readonly options: SiegeSceneOptions,
    private readonly atlas: Atlas | null,
    private readonly art: TownArt,
  ) {
    this.sizer = host.parentElement ?? host;
    this.things.sortableChildren = true;
    this.fxLayer.scale.set(FX);
    this.lights.blendMode = 'add';
    this.world.addChild(this.ground, this.hand, this.things, this.fxLayer);
    this.tint.blendMode = 'multiply';
    app.stage.addChild(this.world, this.tint, this.lights);
    this.effects = new Effects(this.fxLayer, fxDom, (x, y) => {
      const p = this.toScreen(x * FX, y * FX);
      return { left: p.x / this.app.screen.width, top: p.y / this.app.screen.height };
    });
    this.projectiles = new Projectiles(this.fxLayer, this.effects, (kind, x, y) => {
      if (kind === 'bolt' && !this.options.reducedMotion()) this.fx?.play('magic', x, y, { scale: 1.1 });
    });
    void FxSprites.create(this.fxLayer).then((f) => (this.fx = f));
    this.installPointer();
    new ResizeObserver(() => this.resize()).observe(this.sizer);
    this.resize();
  }

  static async create(
    host: HTMLElement,
    fxDom: HTMLElement,
    options: SiegeSceneOptions,
  ): Promise<SiegeScene> {
    const app = new Application();
    await app.init({
      width: 640,
      height: 360,
      background: '#16254a',
      antialias: false,
      autoStart: false,
      sharedTicker: false,
      autoDensity: true,
      resolution: Math.min(2, window.devicePixelRatio || 1),
    });
    app.ticker.stop();
    host.prepend(app.canvas);
    host.classList.add('siege');
    // Fehlt der Atlas (z. B. kaputte Datei), läuft das Spiel mit der alten Grafik weiter.
    const atlas = await Atlas.load().catch(() => null);
    const art = await TownArt.load();
    return new SiegeScene(app, host, fxDom, options, atlas, art);
  }

  // ---------- Kamera ----------

  resize(): void {
    const w = Math.max(320, this.sizer.clientWidth);
    const h = Math.max(200, this.sizer.clientHeight);
    this.app.renderer.resize(w, h);
    this.host.style.width = `${w}px`;
    this.host.style.height = `${h}px`;
    this.dawn = -1;
    this.aimCamera();
  }

  /** Stadt mittig, Vorfeld bis zum Rand. */
  private aimCamera(): void {
    const { width: w, height: h } = this.app.screen;
    const town = this.town;
    const tiles = town ? (town.x1 - town.x0 + town.y1 - town.y0) / 2 / SIEGE.tile : 4;
    const span = tiles + MARGIN_TILES * 2;
    this.zoom = Math.min(1.25, Math.max(0.28, Math.min(w / (span * 224), h / (span * 112 + 60))));
    const cx = town ? (town.x0 + town.x1) / 2 : 0;
    const cy = town ? (town.y0 + town.y1) / 2 : 0;
    this.camX = w / 2 - wx(cx, cy) * this.zoom;
    this.camY = h / 2 - (wy(cx, cy) - 18) * this.zoom;
  }

  private toScreen(x: number, y: number): { x: number; y: number } {
    return { x: this.camX + x * this.zoom, y: this.camY + y * this.zoom };
  }

  /** Feld → Bildschirm (Anteil 0–1, Körpermitte einer Figur) – für die E2E-Tests. */
  fieldToScreen(x: number, y: number): { x: number; y: number } {
    const p = this.toScreen(wx(x, y), wy(x, y) - 20);
    return { x: p.x / this.app.screen.width, y: p.y / this.app.screen.height };
  }

  /** Bildschirm → Feld. Gezielt wird auf den Körper der Figuren, der über ihrem Fußpunkt liegt. */
  private toField(px: number, py: number): { x: number; y: number } {
    const a = (px - this.camX) / this.zoom / KX;
    const b = ((py - this.camY) / this.zoom + 20) / KY;
    return { x: (a + b) / 2, y: (b - a) / 2 };
  }

  // ---------- Hand des Königs ----------

  private installPointer(): void {
    const canvas = this.app.canvas;
    const move = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      this.pointer.x = ((e.clientX - r.left) / r.width) * this.app.screen.width;
      this.pointer.y = ((e.clientY - r.top) / r.height) * this.app.screen.height;
      this.pointer.inside = true;
    };
    canvas.addEventListener('pointermove', move);
    canvas.addEventListener('pointerleave', () => (this.pointer.inside = false));
    canvas.addEventListener('pointerdown', (e) => {
      move(e);
      // Die Drohne hat Vorrang – sie ist selten und schnell weg.
      if (this.drone?.visible) {
        const d = this.drone;
        if (Math.hypot(d.x - this.pointer.x, d.y - d.height / 2 - this.pointer.y) <= d.height * 0.75) {
          this.options.onDroneClick();
          return;
        }
      }
      this.pointer.down = true;
      this.strikeWait = 0;
      this.strikeNow();
    });
    window.addEventListener('pointerup', () => (this.pointer.down = false));
    window.addEventListener('blur', () => (this.pointer.down = false));
  }

  private strikeNow(): void {
    this.strikeWait = SIEGE.strikeEvery;
    const p = this.toField(this.pointer.x, this.pointer.y);
    this.options.onStrike(p.x, p.y);
  }

  private updateHand(state: GameState, dt: number): void {
    const show = this.pointer.inside && !!state.battle;
    this.hand.visible = show;
    this.app.canvas.style.cursor = show ? 'crosshair' : '';
    if (!show) return;
    // Gedrückt halten schlägt weiter.
    if (this.pointer.down) {
      this.strikeWait -= dt;
      if (this.strikeWait <= 0) this.strikeNow();
    }
    const p = this.toField(this.pointer.x, this.pointer.y);
    const r = SIEGE.strikeRadius * Math.SQRT2;
    this.hand
      .clear()
      .ellipse(wx(p.x, p.y), wy(p.x, p.y), r * KX, r * KY)
      .fill({ color: '#ffe9a8', alpha: this.pointer.down ? 0.16 : 0.07 })
      .stroke({ color: '#ffe9a8', width: 2, alpha: this.pointer.down ? 0.9 : 0.45 });
  }

  // ---------- Figuren ----------

  private take(tex: Texture): Sprite {
    const s = this.spare.pop() ?? new Sprite();
    s.texture = tex;
    s.visible = true;
    s.alpha = 1;
    s.tint = 0xffffff;
    s.rotation = 0;
    this.things.addChild(s);
    return s;
  }

  private release(v: View): void {
    for (const s of [v.sprite, v.shadow]) {
      s.visible = false;
      this.things.removeChild(s);
      this.spare.push(s);
    }
    v.bar?.destroy();
  }

  private makeView(id: string, scale: number, legacy: () => Texture, legacyScale: number): View {
    const names: AnimName[] = ['idle', 'walk', 'attack', 'death'];
    const idle = this.atlas?.anim(id, 'idle');
    const anims = idle ? Object.fromEntries(names.map((n) => [n, this.atlas!.anim(id, n) ?? idle])) : null;
    const shadow = this.take(this.art.shadow);
    shadow.anchor.set(0.5);
    const sprite = this.take(idle?.[0] ?? legacy());
    sprite.anchor.set(0.5, 0.92);
    return {
      sprite,
      shadow,
      anims,
      phase: Math.random() * 8,
      scale: anims ? scale : legacyScale,
      flash: 0,
      lastHp: 0,
      bar: null,
      attack: 9,
      lastCd: 0,
      flip: false,
    };
  }

  private frame(v: View, name: AnimName, speed: number): void {
    const list = v.anims?.[name];
    if (!list?.length) return;
    const k = this.options.reducedMotion() ? 0 : Math.floor(this.time * speed + v.phase) % list.length;
    v.sprite.texture = list[k]!;
  }

  private place(v: View, x: number, y: number, lift = 0): void {
    const px = wx(x, y);
    const py = wy(x, y);
    v.sprite.position.set(px, py - lift);
    v.sprite.zIndex = py;
    v.shadow.position.set(px, py);
    v.shadow.zIndex = py - 1;
    const w = v.sprite.texture.width * v.scale;
    v.shadow.scale.set((w / 64) * 0.7, (w / 64) * 0.5);
  }

  private healthBar(v: View, share: number, width: number, color: string): void {
    if (share >= 0.995) {
      if (v.bar) v.bar.visible = false;
      return;
    }
    if (!v.bar) {
      v.bar = new Graphics();
      this.things.addChild(v.bar);
    }
    const top = v.sprite.y - v.sprite.texture.height * v.scale * 0.9;
    v.bar.visible = true;
    v.bar.zIndex = v.sprite.zIndex + 1;
    v.bar
      .clear()
      .rect(v.sprite.x - width / 2 - 1, top - 1, width + 2, 7)
      .fill('#1a0f08')
      .rect(v.sprite.x - width / 2, top, width * Math.max(0, share), 5)
      .fill(color);
  }

  private syncEnemies(state: GameState, alpha: number, dt: number): void {
    const list = state.battle?.enemies ?? [];
    const alive = new Set<number>();
    for (const e of list) alive.add(e.id);
    for (const [id, v] of this.enemies) {
      if (alive.has(id)) continue;
      this.enemies.delete(id);
      v.bar?.destroy();
      v.bar = null;
      if (this.corpses.length < MAX_CORPSES && v.anims?.death && !this.options.reducedMotion()) {
        v.sprite.tint = 0xffffff;
        this.corpses.push({ view: v, t: 0 });
      } else this.release(v);
    }
    for (const e of list) {
      const def = ENEMIES[e.type];
      let v = this.enemies.get(e.id);
      if (!v) {
        v = this.makeView(
          e.type,
          def.boss ? 1.5 : def.elite ? 1.25 : SWARM_SCALE,
          () => spriteTexture(ENEMY_SPRITES[e.type]),
          def.boss ? 8 : def.elite ? 6 : 4,
        );
        v.lastHp = e.hp;
        this.enemies.set(e.id, v);
      }
      // Kleiner fester Versatz je Figur (nur im Bild), damit die Horde kein Zaun in Reih und Glied ist.
      const spread = def.elite ? 0 : 1;
      const x = e.prevX + (e.x - e.prevX) * alpha + (((e.id * 37) % 21) - 10) * 0.7 * spread;
      const y = e.prevY + (e.y - e.prevY) * alpha + (((e.id * 53) % 23) - 11) * 0.7 * spread;
      const dx = e.x - e.prevX - (e.y - e.prevY);
      const moving = Math.abs(e.x - e.prevX) + Math.abs(e.y - e.prevY) > 1e-4;
      // Die Figuren schauen nach links; wer nach rechts läuft (oder links von der Burg kämpft), wird gespiegelt.
      if (moving && Math.abs(dx) > 1e-3) v.flip = dx > 0;
      else if (!moving) v.flip = wx(x, y) < 0;
      this.frame(v, moving ? 'walk' : 'attack', moving ? 9 : 12);
      if (e.hp < v.lastHp) v.flash = 0.1;
      v.lastHp = e.hp;
      v.flash -= dt;
      v.sprite.tint = v.flash > 0 ? 0xff9a8a : 0xffffff;
      v.sprite.scale.set(v.flip ? -v.scale : v.scale, v.scale);
      this.place(v, x, y, e.type === 'brummdrohne' || e.type === 'brummkoenigin' ? 16 : 0);
      if (def.elite) this.healthBar(v, e.hp / e.maxHp, 90, '#e2574c');
    }
  }

  private syncUnits(state: GameState, alpha: number, dt: number): void {
    const b = state.battle;
    const team = troops(state);
    const seen = new Set(team.map((u) => u.id));
    for (const [id, v] of this.units)
      if (!seen.has(id)) {
        this.release(v);
        this.units.delete(id);
      }
    for (const unit of team) {
      const f = b?.field?.[unit.id] ?? null;
      let v = this.units.get(unit.id);
      if (!v) {
        v = this.makeView(unit.classId, 1, () => spriteTexture(UNIT_SPRITES[unit.classId]), 4);
        v.lastHp = 1;
        this.units.set(unit.id, v);
      }
      const active = isActive(f);
      const fallen = !!f?.down && f.wait > 13.8;
      v.sprite.visible = active || fallen;
      v.shadow.visible = active;
      if (!f || (!active && !fallen)) {
        if (v.bar) v.bar.visible = false;
        v.attack = 9;
        continue;
      }
      const x = f.prevX + (f.x - f.prevX) * alpha;
      const y = f.prevY + (f.y - f.prevY) * alpha;
      const cd = b?.cooldowns[unit.id] ?? 0;
      if (cd > v.lastCd + 0.05) v.attack = 0;
      v.lastCd = cd;
      v.attack += dt;
      const target = f.target !== null ? this.enemies.get(f.target) : undefined;
      const px = wx(x, y);
      if (target && Math.abs(target.sprite.x - px) > 6) v.flip = target.sprite.x < px;
      const list = v.anims;
      if (fallen) {
        const death = list?.death;
        if (death?.length)
          v.sprite.texture = death[Math.min(death.length - 1, Math.floor((15 - f.wait) * 9))]!;
        v.sprite.alpha = Math.min(1, (f.wait - 13.8) * 3);
      } else {
        v.sprite.alpha = 1;
        const strikeTime = Math.min(0.45, attackInterval(state, unit) * 0.9);
        const swing = list?.attack;
        const moving = Math.abs(f.x - f.prevX) + Math.abs(f.y - f.prevY) > 1e-4;
        if (v.attack < strikeTime && swing?.length)
          v.sprite.texture =
            swing[Math.min(swing.length - 1, Math.floor((v.attack / strikeTime) * swing.length))]!;
        else this.frame(v, moving ? 'walk' : 'idle', moving ? 10 : 6);
      }
      // Truppen schauen nach rechts.
      v.sprite.scale.set(v.flip ? -v.scale : v.scale, v.scale);
      this.place(v, x, y);
      this.healthBar(v, active ? f.hp / f.maxHp : 1, 34, f.hp / f.maxHp > 0.35 ? '#7bd15a' : '#e0563a');
    }
  }

  private updateCorpses(dt: number): void {
    for (let i = this.corpses.length - 1; i >= 0; i--) {
      const c = this.corpses[i]!;
      c.t += dt;
      const list = c.view.anims?.death ?? [];
      if (list.length) c.view.sprite.texture = list[Math.min(list.length - 1, Math.floor(c.t * 13))]!;
      const fade = Math.max(0, c.t - 0.7) / 0.5;
      c.view.sprite.alpha = 1 - fade;
      c.view.shadow.alpha = 1 - fade;
      if (fade >= 1) {
        this.release(c.view);
        this.corpses.splice(i, 1);
      }
    }
  }

  private syncDrone(state: GameState): void {
    const d = state.events.drone;
    if (!d) {
      if (this.drone) this.drone.visible = false;
      return;
    }
    if (!this.drone) {
      this.drone = new Sprite(
        this.atlas?.anim('brummdrohne', 'idle')?.[0] ?? spriteTexture(ENEMY_SPRITES.brummdrohne),
      );
      this.drone.anchor.set(0.5, 1);
      this.drone.tint = 0xffe66d;
      this.app.stage.addChild(this.drone);
    }
    // Fliegt oben quer über den Bildschirm (Bahn in den alten 320×180-Koordinaten).
    const { width: w, height: h } = this.app.screen;
    const progress = 1 - d.left / DRONE.flightTime;
    this.drone.visible = true;
    this.drone.height = h * 0.11;
    this.drone.scale.x = this.drone.scale.y;
    this.drone.position.set(
      ((VIEW_W + 17 - progress * (VIEW_W + 40)) / VIEW_W) * w,
      ((40 + d.lane * 14 + Math.sin(this.time * 5) * 3) / VIEW_H) * h,
    );
  }

  // ---------- Effekte ----------

  private consumeFx(state: GameState): void {
    const reduced = this.options.reducedMotion();
    const heard = new Set<string>();
    let budget = FX_BUDGET;
    const at = (x: number, y: number) => ({ x: wx(x, y) / FX, y: wy(x, y) / FX - 11 });
    for (const fx of state.fx) {
      if (!heard.has(fx.kind)) {
        heard.add(fx.kind);
        this.options.onFx?.(fx);
      }
      switch (fx.kind) {
        case 'strike': {
          const p = at(fx.x, fx.y);
          this.effects.ring(p.x, p.y + 11, '#ffe9a8', 4, 26, 0.22);
          break;
        }
        case 'shot': {
          const from = this.units.get(fx.unitId)?.sprite;
          if (!from) break;
          const p = at(fx.x, fx.y);
          this.projectiles.fire(
            fx.cls === 'archer' ? 'arrow' : 'bolt',
            from.x / FX,
            from.y / FX - 16,
            p.x,
            p.y,
            fx.color,
          );
          break;
        }
        case 'hit': {
          if (budget-- <= 0) break;
          const p = at(fx.x, fx.y);
          if (!reduced) this.effects.spark(p.x, p.y, fx.byClick ? '#fff3a8' : '#ffe2b8', fx.byClick ? 6 : 2);
          if (fx.byClick || budget > FX_BUDGET - 3)
            this.effects.number(p.x, p.y - 12, fx.amount, fx.byClick ? 'click' : 'hit');
          break;
        }
        case 'kill': {
          const p = at(fx.x, fx.y);
          const elite = !!ENEMIES[fx.enemy].elite;
          const full = elite || budget-- > 0;
          this.effects.burst(p.x, p.y, ENEMIES[fx.enemy].color, elite ? 40 : full && !reduced ? 8 : 2);
          if (full && !reduced) {
            this.effects.ring(p.x, p.y, ENEMIES[fx.enemy].color, 2, elite ? 40 : 12, 0.3);
            this.fx?.play('slime', p.x, p.y, { scale: elite ? 2.2 : 0.9, speed: 0.35 });
          }
          if (elite) this.shake = Math.max(this.shake, 12);
          this.lootGold += fx.gold;
          if (this.lootWait <= 0 || fx.scrap || elite) {
            // Beute gesammelt anzeigen – bei hunderten Abschüssen wäre jede einzelne Zahl nur Rauschen.
            this.effects.loot(p.x, p.y - 14, this.lootGold, fx.scrap);
            if (!reduced) this.effects.flyCoin(p.x, p.y, this.app.canvas);
            this.lootGold = 0;
            this.lootWait = 0.35;
          }
          break;
        }
        case 'crit': {
          if (budget-- <= 0) break;
          const p = at(fx.x, fx.y);
          this.effects.text(p.x, p.y - 16, t('fx.crit'), 'crit');
          if (!reduced) this.fx?.play('crit', p.x, p.y, { scale: 0.9, speed: 0.4 });
          break;
        }
        case 'wallHit':
          this.shake = Math.max(this.shake, 3);
          break;
        case 'wallDown': {
          this.shake = 18;
          const c = this.townCenter();
          this.effects.text(c.x, c.y - 60, t('fx.wallDown'), 'crit');
          break;
        }
        case 'structureDown': {
          this.shake = 14;
          const p = at(fx.x, fx.y);
          this.effects.burst(p.x, p.y, '#ff9a4a', reduced ? 6 : 34);
          this.effects.dust(p.x, p.y, reduced ? 4 : 16, '#7d7480');
          break;
        }
        case 'milestone':
          this.shake = Math.max(this.shake, 8);
          break;
        case 'levelUp': {
          const s = this.units.get(fx.unitId)?.sprite;
          if (!s?.visible || budget-- <= 0) break;
          this.effects.text(s.x / FX, s.y / FX - 34, t('fx.levelUp'), 'level');
          this.effects.burst(s.x / FX, s.y / FX - 12, '#ffe66d', reduced ? 4 : 14);
          break;
        }
        case 'unitDown': {
          const s = this.units.get(fx.unitId)?.sprite;
          if (s) this.effects.dust(s.x / FX, s.y / FX - 4, reduced ? 3 : 10, '#dfe7f2');
          break;
        }
        case 'achievement':
          this.options.onAchievement?.(fx.id);
          break;
        case 'drone': {
          if (!this.drone) break;
          const x = (this.drone.x - this.camX) / this.zoom / FX;
          const y = (this.drone.y - this.camY) / this.zoom / FX;
          this.effects.burst(x, y, '#ffe66d', reduced ? 4 : 20);
          this.effects.text(x, y, `+${Math.round(fx.gold)}`, 'gold');
          break;
        }
        case 'spell':
          this.spellFx(fx.spell, reduced);
          break;
      }
    }
    state.fx.length = 0;
  }

  private townCenter(): { x: number; y: number } {
    const c = this.town;
    if (!c) return { x: 0, y: 0 };
    const x = (c.x0 + c.x1) / 2;
    const y = (c.y0 + c.y1) / 2;
    return { x: wx(x, y) / FX, y: wy(x, y) / FX };
  }

  private spellFx(spell: string, reduced: boolean): void {
    const c = this.townCenter();
    if (spell === 'stoneRain') {
      let n = reduced ? 6 : 26;
      for (const v of this.enemies.values()) {
        if (n-- <= 0) break;
        this.effects.burst(v.sprite.x / FX, v.sprite.y / FX - 10, '#c3cadb', reduced ? 2 : 7);
        if (n % 4 === 0) this.effects.ring(v.sprite.x / FX, v.sprite.y / FX, '#dfe5f5', 3, 26, 0.35);
      }
      this.shake = Math.max(this.shake, 12);
    } else if (spell === 'blessing') {
      this.effects.ring(c.x, c.y, '#ffe9a8', 20, 260, 0.8);
      this.effects.burst(c.x, c.y - 30, '#7ed37e', reduced ? 6 : 40);
    } else this.effects.text(c.x, c.y - 40, '⚑ ⚑ ⚑', 'gold');
  }

  // ---------- Nacht und Morgen ----------

  /** Tönung über allem: tiefblaue Nacht, zum Ende hin Morgenrot. */
  private updateLight(state: GameState): void {
    const b = state.battle;
    const share = b ? Math.min(1, b.elapsed / b.night) : state.scene.result?.result === 'won' ? 1 : 0.5;
    const dawn = Math.round(Math.max(0, (share - 0.86) / 0.14) * 40) / 40;
    this.lights.alpha = 1 - dawn * 0.7;
    if (dawn === this.dawn) return;
    this.dawn = dawn;
    const mix = (a: number, c: number) => Math.round(a + (c - a) * dawn);
    const color = (mix(0x92, 0xff) << 16) | (mix(0xa2, 0xdd) << 8) | mix(0xd8, 0xbc);
    this.tint.clear().rect(0, 0, this.app.screen.width, this.app.screen.height).fill(color);
  }

  /** Einmal pro Frame. `alpha` = Anteil zwischen zwei Logik-Ticks (für flüssige Bewegung). */
  update(state: GameState, alpha: number, dtSeconds: number): void {
    this.time += dtSeconds;
    this.lootWait -= dtSeconds;
    const b = state.battle;
    const town = b?.town ?? this.town ?? townOf(state);
    if (town !== this.town) {
      this.town = town;
      this.aimCamera();
    }
    this.art.sync(state, town, {
      ground: this.ground,
      things: this.things,
      lights: this.lights,
      tint: epochDef(state.epoch).palette.wall,
    });
    this.updateHand(state, dtSeconds);
    this.syncEnemies(state, alpha, dtSeconds);
    this.syncUnits(state, alpha, dtSeconds);
    this.syncDrone(state);
    this.consumeFx(state);
    this.updateCorpses(dtSeconds);
    this.projectiles.update(dtSeconds, this.options.reducedMotion());
    this.effects.update(dtSeconds);
    this.updateLight(state);
    if (b && !this.options.reducedMotion()) this.smoke(state, dtSeconds);

    let sx = 0;
    let sy = 0;
    if (this.shake > 0.3 && !this.options.reducedMotion()) {
      sx = (Math.random() - 0.5) * this.shake;
      sy = (Math.random() - 0.5) * this.shake;
      this.shake = Math.max(0, this.shake - dtSeconds * 40);
    } else this.shake = 0;
    for (const layer of [this.world, this.lights]) {
      layer.scale.set(this.zoom);
      layer.position.set(this.camX + sx, this.camY + sy);
    }
    this.app.render();
  }

  /** Angeschlagene Gebäude brennen und qualmen. */
  private smoke(state: GameState, dt: number): void {
    const b = state.battle!;
    for (const tile of state.tiles) {
      const s = b.structures[tileKey(tile)];
      if (!s || s.hp > s.max * 0.6 || Math.random() > dt * 9) continue;
      const x = (tile.x - b.town.kx) * SIEGE.tile;
      const y = (tile.y - b.town.ky) * SIEGE.tile;
      const px = wx(x, y) / FX + (Math.random() - 0.5) * 24;
      const py = wy(x, y) / FX - 6;
      if (s.hp > 0) this.effects.spark(px, py, '#ff9a3a', 2, -Math.PI / 2, 1.2);
      this.effects.dust(px, py - 8, 1, s.hp > 0 ? '#8a7f86' : '#4a4650');
    }
  }
}
