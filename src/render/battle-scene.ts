/**
 * Darstellung der Abwehrschlacht (PixiJS). Liest den Spielzustand, verändert ihn nie –
 * Klicks auf Aliens werden als Rückruf nach außen gemeldet und dort als Aktion ausgeführt.
 *
 * Logik-Koordinaten 320×180, gezeichnet intern in 640×360 (siehe view.ts) und auf ein
 * ganzzahliges Vielfaches skaliert (scharfe Pixel). Epoche 1 nutzt die SpriteCook-Grafik
 * (`npm run art`): Figuren 64 px (Elite 96, Mutterschiff 128) mit ½ → 32 Logik-Pixel hoch,
 * Kulisse als Hinter- und Vordergrund-Ebene, Mauer als eigenes Bild. Spätere Epochen vorerst alt.
 */
import { AnimatedSprite, Application, Container, Graphics, Sprite, type Texture } from 'pixi.js';
import { Ambience } from './ambience';
import { daylight } from '../systems/daynight';
import { currentSeason } from '../systems/events';
import { Atlas, type AnimName } from './atlas';
import { BATTLE, ENEMIES } from '../data/enemies';
import { CLASSES, MELEE_RANGE } from '../data/units';
import { fieldOf } from '../systems/melee';
import { t } from '../i18n';
import { epochDef, type EpochPalette } from '../data/epochs';
import { DRONE } from '../data/events';
import type { FxEvent, GameState } from '../systems/state';
import { attackInterval, troops } from '../systems/units';
import { Effects } from './effects';
import { Projectiles } from './projectiles';
import { FxSprites } from './fx-sprites';
import { spriteTexture } from './pixel';
import { ENEMY_SPRITES, UNIT_SPRITES } from './sprites';
import { RENDER_H, RENDER_SCALE, RENDER_W, VIEW_H, VIEW_W } from './view';

export { VIEW_H, VIEW_W };
/** Neue Sprites sind doppelt so fein wie die Logik-Pixel: in der Welt mit ½ skaliert. */
const HD = 1 / RENDER_SCALE;

/** Eine Figur der neuen Grafik: spielt eine Animation, merkt sich, welche. */
interface Animated {
  sprite: AnimatedSprite;
  id: string;
  anim: AnimName;
}
const GROUND_Y = 146;
const WALL_LEFT = 40;
const WALL_TOP = 100;
const LANE_STEP = 7;
/**
 * Neue Mauer (src/assets/battle/wall.png, 166×200 → ½ = 83×100 Logik-Pixel): rechte Kante an
 * BATTLE.wallX (dort halten die Aliens), unten auf dem Feld. Gemessen im Bild (Logik-Pixel ab
 * links oben): Wehrgang des Mauerteils bei y = 34 zwischen x = 25 und 81, Fackeln bei (31|71) und (68|71).
 * Fernkämpfer stehen auf dem Wehrgang, Nahkämpfer unten vor dem Tor.
 */
const HDW = { x: BATTLE.wallX - 83, y: GROUND_Y - 100, walkY: 34, walkX: 29, walkStep: 14 } as const;

export interface BattleSceneOptions {
  onEnemyClick: (enemyId: number) => void;
  onDroneClick: () => void;
  onAchievement?: (id: string) => void;
  /** Jedes Effekt-Ereignis, z. B. für Soundeffekte. */
  onFx?: (fx: FxEvent) => void;
  reducedMotion: () => boolean;
}

export class BattleScene {
  private readonly defenders = new Map<
    number,
    { sprite: Sprite; anim: Animated | null; lastCd: number; hpBar?: Graphics }
  >();
  /** Besiegte Aliens mit echter Tod-Animation: Sprite, Schatten und Zeit seit dem Tod. */
  private readonly corpses: { sprite: Sprite; shadow: Graphics; t: number }[] = [];
  private readonly enemies = new Map<
    number,
    {
      sprite: Sprite;
      anim: Animated | null;
      hpBar: Graphics;
      glow: Graphics;
      shadow: Graphics;
      lastHp: number;
      flash: number;
      base: number;
    }
  >();
  /** Alles in Logik-Koordinaten; die Welt ist doppelt skaliert (640×360 intern). */
  private readonly world = new Container();
  private readonly defenderLayer = new Container();
  private readonly enemyLayer = new Container();
  private readonly torches: Graphics[] = [];
  private readonly effects: Effects;
  private readonly projectiles: Projectiles;
  /** Gezeichnete Effekte (lädt im Hintergrund nach; bis dahin nur Code-Effekte). */
  private fx: FxSprites | null = null;
  /** Die Alien-Drohne (Minispiel): fliegt oben über den Himmel. */
  private drone: Sprite | null = null;
  private time = 0;
  private shake = 0;
  /** Das umgebende Element bestimmt die verfügbare Breite (host selbst schrumpft aufs Canvas). */
  private readonly sizer: HTMLElement;
  /** Hintergrund und Mauer hängen von der Epochen-Palette ab und werden beim Sprung neu gezeichnet. */
  private background = new Container();
  private wall = new Container();
  private palette: EpochPalette = epochDef(1).palette;
  private paletteEpoch = 1;
  /** Glut des Meteorkraters (nur neue Kulisse). */
  private craterGlow: Graphics | null = null;
  /** Tag/Nacht, Sterne, Rauch, Schnee – nur mit der neuen Kulisse (Epoche 1). */
  private ambience: Ambience | null = null;
  /** Wolken ziehen langsam über den Himmel (Parallaxe). */
  private clouds = new Container();
  /** Hintere Kulissen-Ebene der neuen Grafik (bewegt sich beim Wackeln weniger → Tiefe). */
  private backLayer: Sprite | null = null;
  /** Vorderer Schnee über den Figuren. */
  private readonly overlay = new Container();

  private constructor(
    private readonly app: Application,
    host: HTMLElement,
    fxLayer: HTMLElement,
    private readonly options: BattleSceneOptions,
    private readonly atlas: Atlas | null,
  ) {
    this.sizer = host.parentElement ?? host;
    const particleLayer = new Container();
    this.background = this.drawBackground();
    this.wall = this.drawWall();
    this.world.scale.set(RENDER_SCALE);
    app.stage.addChild(this.world);
    this.world.addChild(
      this.background,
      this.enemyLayer,
      this.wall,
      this.defenderLayer,
      particleLayer,
      this.overlay,
    );
    if (this.ambience) this.overlay.addChild(this.ambience.overlay);
    this.effects = new Effects(particleLayer, fxLayer);
    this.projectiles = new Projectiles(particleLayer, this.effects, (kind, x, y) => {
      if (kind === 'bolt' && !this.options.reducedMotion()) this.fx?.play('magic', x, y, { scale: 0.8 });
    });
    void FxSprites.create(particleLayer).then((fx) => (this.fx = fx));
    app.canvas.addEventListener('pointerdown', (e) => this.handlePointer(e));
    new ResizeObserver(() => this.resize()).observe(this.sizer);
    this.resize();
  }

  static async create(
    host: HTMLElement,
    fxLayer: HTMLElement,
    options: BattleSceneOptions,
  ): Promise<BattleScene> {
    const app = new Application();
    await app.init({
      width: RENDER_W,
      height: RENDER_H,
      background: '#0b0f1a',
      antialias: false,
      autoStart: false,
      // Kein Pixi-eigener Ticker: Unser Haupt-Loop entscheidet, wann gezeichnet wird.
      sharedTicker: false,
    });
    app.ticker.stop();
    host.prepend(app.canvas);
    // Fehlt der Atlas (z. B. kaputte Datei), läuft das Spiel mit der alten Grafik weiter.
    const atlas = await Atlas.load().catch(() => null);
    return new BattleScene(app, host, fxLayer, options, atlas);
  }

  /**
   * Größtes ganzzahliges Vielfaches von 320×180, das in den Container passt. Bei geraden
   * Faktoren ist jedes Pixel der neuen Sprites exakt quadratisch; bei ungeraden (z. B. 3)
   * werden sie abwechselnd 1 und 2 Bildschirmpixel breit – kaum sichtbar, aber größer.
   */
  resize(): void {
    // Ganzzahlig skalieren (scharfe Pixel) – passend in Breite UND Höhe der Arena.
    // Bildschirm ausfüllen (Alex' Wunsch): so groß wie möglich, auch mit krummem Faktor.
    // Ab Faktor ~4 fallen ungleich breite Pixel kaum auf; der Rest der Breite zeigt die
    // verlängerte Kulisse (polish.css), nichts wird verzerrt.
    const byHeight = this.sizer.clientHeight > 0 ? this.sizer.clientHeight / VIEW_H : Infinity;
    const fit = Math.min(this.sizer.clientWidth / VIEW_W, byHeight);
    const scale = Math.max(1, fit >= 3 ? fit : Math.floor(fit));
    const style = this.app.canvas.style;
    style.width = `${(VIEW_W * scale).toFixed(2)}px`;
    style.height = `${(VIEW_H * scale).toFixed(2)}px`;
    // Für die Verlängerung der Kulisse im CSS: gleiche Größe, damit die Ränder genau anschließen.
    this.sizer.style.setProperty('--stage-w', `${(VIEW_W * scale).toFixed(2)}px`);
    this.sizer.style.setProperty('--stage-h', `${(VIEW_H * scale).toFixed(2)}px`);
  }

  /**
   * Epoche 1, neue Grafik: hintere Ebene (Himmel, Berge, Wald, Meteor) und vordere (Schneefeld).
   * Beim Wackeln bewegt sich die hintere Ebene nur halb so weit – das ergibt Tiefe (Parallaxe).
   * Sterne, Rauch, Nebel und Schnee kommen aus Ambience.
   */
  private drawBackdropHd(): Container {
    const bg = new Container();
    const layer = (tex: Texture) => {
      const s = new Sprite(tex);
      s.scale.set(HD);
      return s;
    };
    const b = this.atlas!.backdrop;
    this.backLayer = layer(b.back);
    this.clouds = new Container();
    for (let i = 0; i < 5; i++) {
      const c = new Graphics();
      const w = 34 + ((i * 17) % 30);
      c.rect(0, 2, w, 3)
        .fill({ color: '#8a96c0', alpha: 0.1 })
        .rect(5, 0, w - 12, 3)
        .fill({ color: '#aab4d8', alpha: 0.08 });
      c.position.set((i * 83) % VIEW_W, 10 + i * 9);
      this.clouds.addChild(c);
    }
    // Warmer Lichtschein der Fackeln am Torturm auf dem Schnee.
    const lightPool = new Graphics()
      .ellipse(HDW.x + 50, GROUND_Y + 1, 30, 6)
      .fill({ color: '#f2b33d', alpha: 0.08 })
      .ellipse(HDW.x + 50, GROUND_Y + 1, 16, 3)
      .fill({ color: '#f2b33d', alpha: 0.08 });
    lightPool.blendMode = 'add';
    this.ambience = new Ambience();
    // Die gemalten Wolken ziehen nicht – die alten Streifen-Wolken passen nicht dazu, also leer.
    this.clouds.removeChildren();
    bg.addChild(this.backLayer, this.ambience.sky, layer(b.ground), lightPool, this.ambience.front);
    return bg;
  }

  private drawBackground(): Container {
    this.craterGlow = null;
    this.ambience = null;
    if (this.paletteEpoch === 1 && this.atlas) return this.drawBackdropHd();
    const bg = new Container();
    const sky = new Graphics();
    // Nachthimmel in Bändern statt Verlauf – passt zur Pixelart.
    const p = this.palette;
    const bands = p.sky;
    bands.forEach((c, i) => sky.rect(0, i * 22, VIEW_W, 22).fill(c));
    for (let i = 0; i < 50; i++)
      sky.rect((i * 89) % VIEW_W, (i * 47) % 100, 1, 1).fill(i % 6 ? p.stars : '#f3ead7');
    sky
      .rect(270, 18, 10, 10)
      .fill('#e8e2c8')
      .rect(268, 20, 2, 6)
      .fill('#e8e2c8')
      .rect(272, 20, 3, 3)
      .fill('#c9c2a3');
    // Waldrand am Horizont mit Meteor-Glut dahinter.
    sky.rect(200, 108, 60, 14).fill('#3a2230');
    sky.rect(216, 104, 28, 6).fill(p.glow);
    for (let x = 0; x < VIEW_W; x += 6) {
      const h = 10 + ((x * 7) % 9);
      sky.rect(x, 122 - h, 6, h).fill(p.treeline);
      sky.rect(x + 2, 122 - h - 3, 2, 3).fill(p.treeline);
    }
    const ground = new Graphics().rect(0, 122, VIEW_W, VIEW_H - 122).fill(p.ground);
    ground.rect(0, GROUND_Y, VIEW_W, VIEW_H - GROUND_Y).fill(p.groundDark);
    for (let x = 0; x < VIEW_W; x += 13) ground.rect(x, GROUND_Y + ((x * 3) % 20), 2, 1).fill('#2a3d2c');
    // Mondschein als weicher Hof.
    const moon = new Graphics()
      .circle(275, 23, 16)
      .fill({ color: '#e8e2c8', alpha: 0.08 })
      .circle(275, 23, 9)
      .fill({ color: '#e8e2c8', alpha: 0.1 });
    // Warmer Lichtschein der Fackeln auf dem Boden vor der Mauer.
    const lightPool = new Graphics()
      .ellipse(BATTLE.wallX - 10, GROUND_Y + 2, 46, 8)
      .fill({ color: '#f2b33d', alpha: 0.07 })
      .ellipse(BATTLE.wallX - 10, GROUND_Y + 2, 24, 4)
      .fill({ color: '#f2b33d', alpha: 0.08 });
    this.clouds = new Container();
    for (let i = 0; i < 4; i++) {
      const c = new Graphics();
      const w = 30 + ((i * 17) % 25);
      c.rect(0, 2, w, 4)
        .fill({ color: p.stars, alpha: 0.18 })
        .rect(6, 0, w - 14, 3)
        .fill({ color: p.stars, alpha: 0.14 });
      c.position.set((i * 97) % VIEW_W, 14 + i * 13);
      this.clouds.addChild(c);
    }
    // Dunkle Ränder (Vignette) – lenkt den Blick zur Mitte und macht die Nacht kälter.
    const vignette = new Graphics();
    for (let i = 0; i < 6; i++) {
      const a = 0.05;
      vignette
        .rect(0, 0, VIEW_W, 3 + i * 3)
        .fill({ color: '#000000', alpha: a })
        .rect(0, VIEW_H - 3 - i * 3, VIEW_W, 3 + i * 3)
        .fill({ color: '#000000', alpha: a })
        .rect(VIEW_W - 4 - i * 4, 0, 4 + i * 4, VIEW_H)
        .fill({ color: '#000000', alpha: a });
    }
    bg.addChild(sky, moon, this.clouds, ground, lightPool, vignette);
    return bg;
  }

  private drawWall(): Container {
    const wall = new Container();
    const g = new Graphics();
    const p = this.palette;
    this.torches.length = 0;
    if (this.paletteEpoch === 1 && this.atlas) {
      const castle = new Sprite(this.atlas.backdrop.wall);
      castle.scale.set(HD);
      castle.position.set(HDW.x, HDW.y);
      wall.addChild(castle);
      // Flackernder Schein über den gemalten Fackeln am Torturm.
      for (const [x, y] of [
        [31, 71],
        [68, 71],
      ] as const) {
        const glow = new Graphics()
          .circle(HDW.x + x, HDW.y + y, 7)
          .fill({ color: '#ffb347', alpha: 0.14 })
          .circle(HDW.x + x, HDW.y + y, 3)
          .fill({ color: '#ffd27a', alpha: 0.22 });
        glow.blendMode = 'add';
        this.torches.push(glow);
        wall.addChild(glow);
      }
      return wall;
    }
    g.rect(WALL_LEFT, WALL_TOP, BATTLE.wallX - WALL_LEFT, GROUND_Y - WALL_TOP).fill(p.wall);
    for (let y = WALL_TOP + 4; y < GROUND_Y; y += 8) {
      const offset = (y / 8) % 2 ? 0 : 4;
      for (let x = WALL_LEFT + offset; x < BATTLE.wallX; x += 8) g.rect(x, y, 7, 1).fill(p.wallDark);
    }
    for (let x = WALL_LEFT; x < BATTLE.wallX; x += 8) g.rect(x, WALL_TOP - 5, 5, 5).fill(p.wall);
    g.rect(0, WALL_TOP + 20, WALL_LEFT, GROUND_Y - WALL_TOP - 20).fill('#2a2d3b');
    wall.addChild(g);
    this.addTorches(wall);
    return wall;
  }

  /** Fackeln: warmes Licht gegen die kalte Nacht (flackern in update). */
  private addTorches(wall: Container): void {
    for (const x of [WALL_LEFT + 2, BATTLE.wallX - 4]) {
      const torch = new Graphics()
        .circle(x + 1, WALL_TOP - 9, 6)
        .fill({ color: '#f2b33d', alpha: 0.18 })
        .rect(x, WALL_TOP - 8, 2, 5)
        .fill('#5a3a22')
        .rect(x, WALL_TOP - 11, 2, 3)
        .fill('#f2b33d');
      this.torches.push(torch);
      wall.addChild(torch);
    }
  }

  /** Nach einem Epochenwechsel Himmel, Boden und Mauer in der neuen Palette zeichnen. */
  private applyEpoch(epoch: number): void {
    if (epoch === this.paletteEpoch) return;
    this.paletteEpoch = epoch;
    // Figuren der alten Epoche abräumen – die neue bringt eigene Grafik (und neue Einheiten-IDs).
    for (const view of this.defenders.values()) view.sprite.destroy();
    this.defenders.clear();
    this.palette = epochDef(epoch).palette;
    // Hintergrund und Mauer hängen in der Welt (nicht direkt auf der Bühne).
    const world = this.world;
    const bgIndex = world.getChildIndex(this.background);
    const wallIndex = world.getChildIndex(this.wall);
    this.background.destroy({ children: true });
    this.wall.destroy({ children: true });
    this.backLayer = null;
    this.background = this.drawBackground();
    this.wall = this.drawWall();
    world.addChildAt(this.background, bgIndex);
    world.addChildAt(this.wall, wallIndex);
    this.overlay.removeChildren();
    if (this.ambience) this.overlay.addChild(this.ambience.overlay);
  }

  /** Klick in Feld-Koordinaten umrechnen und den nächsten Alien im Klickradius treffen. */
  private handlePointer(e: PointerEvent): void {
    const rect = this.app.canvas.getBoundingClientRect();
    const fx = ((e.clientX - rect.left) / rect.width) * VIEW_W;
    const fy = ((e.clientY - rect.top) / rect.height) * VIEW_H;
    // Die Drohne hat Vorrang – sie ist selten und schnell weg.
    if (this.drone?.visible) {
      const d = this.drone;
      if (Math.hypot(d.x + d.width / 2 - fx, d.y + d.height / 2 - fy) <= BATTLE.clickRadius + 4) {
        this.options.onDroneClick();
        return;
      }
    }
    let best: { id: number; d: number } | null = null;
    for (const [id, view] of this.enemies) {
      const s = view.sprite;
      // Aliens sind unten mittig verankert: x ist die Mitte, y der Fußpunkt. Getroffen ist, was im
      // Körper der Figur liegt (die Einzelbilder haben Rand, deshalb 70 % der Breite, 85 % der Höhe)
      // oder höchstens clickRadius von der Körpermitte entfernt – kleine Aliens bleiben gut klickbar.
      const cx = s.x;
      const cy = s.y - s.height / 2;
      const d = Math.hypot(cx - fx, cy - fy);
      const inBody = Math.abs(fx - cx) <= s.width * 0.35 && fy <= s.y && fy >= s.y - s.height * 0.85;
      if ((inBody || d <= BATTLE.clickRadius) && (!best || d < best.d)) best = { id, d };
    }
    if (best) this.options.onEnemyClick(best.id);
  }

  private enemyY(lane: number, height: number): number {
    return GROUND_Y - height - lane * LANE_STEP;
  }

  /**
   * Neue Grafik (Epoche 1): animierte Figur, unten mittig verankert, mit ½ skaliert.
   * Gibt null zurück, wenn es für diese Figur noch keine neue Grafik gibt.
   */
  private makeAnimated(id: string, anim: AnimName): Animated | null {
    if (this.paletteEpoch !== 1) return null;
    const frames = this.atlas?.anim(id, anim);
    if (!frames) return null;
    const sprite = new AnimatedSprite(frames);
    sprite.anchor.set(0.5, 1);
    sprite.scale.set(HD);
    sprite.animationSpeed = 0.1;
    if (!this.options.reducedMotion()) sprite.play();
    return { sprite, id, anim };
  }

  /** Animation wechseln; `once` spielt sie einmal und kehrt dann zu `back` zurück. */
  private setAnim(a: Animated, anim: AnimName, once = false, back: AnimName = 'idle'): void {
    if (a.anim === anim && !once) return;
    const frames: Texture[] | null = this.atlas?.anim(a.id, anim) ?? null;
    if (!frames) return;
    a.anim = anim;
    a.sprite.textures = frames;
    a.sprite.loop = !once;
    a.sprite.animationSpeed =
      anim === 'attack'
        ? 0.25
        : anim === 'walk'
          ? 0.15
          : anim === 'death'
            ? 0.14
            : anim === 'hit'
              ? 0.2
              : 0.08;
    // Fallen spielt einmal und bleibt auf dem letzten Bild liegen.
    if (anim === 'death') {
      a.sprite.loop = false;
      delete a.sprite.onComplete;
    } else if (once) a.sprite.onComplete = () => this.setAnim(a, back);
    else delete a.sprite.onComplete;
    if (this.options.reducedMotion()) a.sprite.gotoAndStop(0);
    else a.sprite.gotoAndPlay(0);
  }

  private syncDefenders(state: GameState, alpha: number): void {
    const team = troops(state);
    const alive = new Set(team.map((u) => u.id));
    for (const [id, view] of this.defenders) {
      if (!alive.has(id)) {
        view.sprite.destroy();
        view.hpBar?.destroy();
        this.defenders.delete(id);
      }
    }
    const reduced = this.options.reducedMotion();
    // Getrennt durchzählen: Fernkämpfer auf den Wehrgang, Nahkämpfer vor das Tor.
    let rangedI = 0;
    let meleeI = 0;
    team.forEach((unit, i) => {
      let view = this.defenders.get(unit.id);
      if (!view) {
        const anim = this.makeAnimated(unit.classId, 'idle');
        const sprite = anim?.sprite ?? new Sprite(spriteTexture(UNIT_SPRITES[unit.classId]));
        view = { sprite, anim, lastCd: 0 };
        this.defenders.set(unit.id, view);
        this.defenderLayer.addChild(sprite);
      }
      const cd = state.battle?.cooldowns[unit.id] ?? 0;
      if (view.anim) {
        // Neue Grafik: Angriff abspielen, sobald die Abklingzeit neu startet (= gerade geschlagen).
        if (cd > view.lastCd + 0.05 && view.anim.anim !== 'death') {
          this.setAnim(view.anim, 'attack', true);
          // Nahkämpfer: Hieb-Sichel vor der Waffe (Ritter größer als der Bauer mit der Gabel).
          if (CLASSES[unit.classId].range <= MELEE_RANGE && !reduced) {
            const sp = view.sprite;
            this.fx?.play('slash', sp.x + 12, sp.y - sp.height * 0.45, {
              scale: unit.classId === 'knight' ? 0.8 : 0.55,
              speed: 0.45,
            });
          }
        }
        view.lastCd = cd;
        const melee = CLASSES[unit.classId].range <= MELEE_RANGE;
        const pos = melee ? this.meleePosHd(meleeI++) : this.rangedPosHd(rangedI++);
        // Nahkämpfer: x kommt aus der Logik (systems/melee.ts), zwischen zwei Ticks interpoliert.
        const field = melee && state.battle ? fieldOf(state.battle, unit.id) : null;
        const x = field ? field.prevX + (field.x - field.prevX) * alpha : pos.x;
        const down = !!field?.down;
        const moving = !!field && !down && Math.abs(field.x - field.prevX) > 1e-3;
        // Echte Fallen-Animation vorhanden? Sonst wird die Figur unten einfach umgekippt.
        const realDeath = (this.atlas?.anim(unit.classId, 'death')?.length ?? 0) > 1;
        if (down) {
          if (realDeath && view.anim.anim !== 'death') this.setAnim(view.anim, 'death');
        } else if (view.anim.anim === 'death') this.setAnim(view.anim, 'idle');
        else if (moving && view.anim.anim !== 'attack') this.setAnim(view.anim, 'walk');
        else if (!moving && view.anim.anim === 'walk') this.setAnim(view.anim, 'idle');
        // Bis echte Animationen da sind: Atmen und ein kleiner Ausfallschritt nach jedem Schlag.
        const hit = !reduced && !down && cd > attackInterval(state, unit) * 0.7;
        const lungeHd = hit ? (melee ? 3 : 2) : 0;
        const breatheHd = reduced || down ? 0 : Math.round(Math.sin(this.time * 2.2 + unit.id)) / 2;
        // Gefallen: liegt auf dem Rücken im Schnee, blass – steht in der nächsten Schlacht wieder.
        const tipOver = down && !realDeath;
        view.sprite.rotation = tipOver ? -Math.PI / 2 : 0;
        view.sprite.alpha = down ? 0.8 : 1;
        view.sprite.tint = down ? 0x9aa4b8 : 0xffffff;
        view.sprite.position.set(Math.round((x + lungeHd) * 2) / 2, pos.y + breatheHd - (tipOver ? 6 : 0));
        this.drawHpBar(view, field, x, pos.y - view.sprite.height - 2);
        return;
      }
      const pos = this.defenderPos(i, view.sprite.height);
      // Alte Grafik: kurzer Ausfallschritt direkt nach einem Schlag, sanftes Atmen.
      const lunge = !reduced && cd > attackInterval(state, unit) * 0.8 ? 2 : 0;
      const breathe = reduced ? 0 : Math.round(Math.sin(this.time * 2.5 + unit.id) * 0.6);
      view.sprite.position.set(pos.x + lunge, pos.y + breathe);
    });
  }

  /** Kleiner Lebensbalken über verletzten Nahkämpfern (ausgeblendet bei voller Gesundheit und Gefallenen). */
  private drawHpBar(
    view: { hpBar?: Graphics },
    field: { hp: number; maxHp: number; down: boolean } | null,
    x: number,
    y: number,
  ): void {
    const show = !!field && !field.down && field.hp < field.maxHp;
    if (!show) {
      if (view.hpBar) view.hpBar.visible = false;
      return;
    }
    if (!view.hpBar) {
      view.hpBar = new Graphics();
      this.defenderLayer.addChild(view.hpBar);
    }
    const w = 14;
    const share = Math.max(0, field.hp / field.maxHp);
    view.hpBar.visible = true;
    view.hpBar
      .clear()
      .rect(Math.round(x - w / 2) - 0.5, Math.round(y) - 0.5, w + 1, 2.5)
      .fill('#1a0f08')
      .rect(Math.round(x - w / 2), Math.round(y), w * share, 1.5)
      .fill(share > 0.35 ? '#7bd15a' : '#e0563a');
  }

  /** Gefallene Aliens: Tod-Animation läuft einmal, dann 0,6 s liegen und 0,6 s ausblenden. */
  private updateCorpses(dt: number): void {
    for (let i = this.corpses.length - 1; i >= 0; i--) {
      const c = this.corpses[i]!;
      c.t += dt;
      const fade = Math.max(0, c.t - 1.6) / 0.6;
      c.sprite.alpha = 1 - fade;
      c.shadow.alpha = 1 - fade;
      if (fade >= 1) {
        c.sprite.destroy();
        c.shadow.destroy();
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
      const anim = this.makeAnimated('brummdrohne', 'idle');
      this.drone = anim?.sprite ?? new Sprite(spriteTexture(ENEMY_SPRITES.brummdrohne));
      // Neue Grafik ist unten mittig verankert – für die Klickabfrage wie die alte oben links behandeln.
      this.drone.anchor.set(0, 0);
      this.drone.tint = 0xffe66d;
      this.world.addChild(this.drone);
    }
    const progress = 1 - d.left / DRONE.flightTime;
    this.drone.visible = true;
    this.drone.position.set(
      Math.round(VIEW_W + 10 - progress * (VIEW_W + 40)),
      Math.round(24 + d.lane * 14 + Math.sin(this.time * 5) * 3),
    );
  }

  /** Neue Grafik: Fußpunkt (unten mittig) des k-ten Fernkämpfers – vier auf dem Wehrgang, dahinter eine zweite Reihe. */
  private rangedPosHd(k: number): { x: number; y: number } {
    const row = Math.floor(k / 4);
    return { x: HDW.x + HDW.walkX + (k % 4) * HDW.walkStep + row * 7, y: HDW.y + HDW.walkY - row * 3 };
  }

  /** Neue Grafik: Fußpunkt des k-ten Nahkämpfers – unten vor dem Tor, in Reihen zu dritt. */
  private meleePosHd(k: number): { x: number; y: number } {
    const row = Math.floor(k / 3);
    // Leicht in der Tiefe gestaffelt, damit Nahkämpfer im Gedränge nicht deckungsgleich stehen.
    return { x: BATTLE.wallX + 8 + (k % 3) * 15 - (row % 2) * 7, y: GROUND_Y - row * 4 + (k % 3) - 1 };
  }

  /** Platz der i-ten Truppe: die ersten vier auf dem Wehrgang, der Rest dahinter in Reihen. */
  private defenderPos(i: number, height: number): { x: number; y: number } {
    if (i < 4) return { x: WALL_LEFT + 1 + i * 8, y: WALL_TOP - height };
    const j = i - 4;
    return { x: 34 - (j % 4) * 9, y: GROUND_Y - height - Math.floor(j / 4) * 5 };
  }

  private syncEnemies(state: GameState, alpha: number): void {
    const list = state.battle?.enemies ?? [];
    const alive = new Set(list.map((e) => e.id));
    for (const [id, view] of this.enemies) {
      if (!alive.has(id)) {
        view.hpBar.destroy();
        view.glow.destroy();
        // Hat die Figur eine echte Tod-Animation, bleibt sie als „Leiche“ liegen und blendet aus.
        const dies = view.anim && (this.atlas?.anim(view.anim.id, 'death')?.length ?? 0) > 1;
        if (dies && view.anim && !this.options.reducedMotion()) {
          view.sprite.tint = 0xffffff;
          view.sprite.scale.set(view.base);
          this.setAnim(view.anim, 'death');
          this.corpses.push({ sprite: view.sprite, shadow: view.shadow, t: 0 });
        } else {
          view.sprite.destroy();
          view.shadow.destroy();
        }
        this.enemies.delete(id);
      }
    }
    for (const e of list) {
      let view = this.enemies.get(e.id);
      if (!view) {
        const anim = this.makeAnimated(e.type, 'walk');
        const sprite = anim?.sprite ?? new Sprite(spriteTexture(ENEMY_SPRITES[e.type]));
        const elite = !!ENEMIES[e.type].elite;
        // Anker unten mittig: Stauchen und Wippen passieren dann „auf dem Boden“.
        sprite.anchor.set(0.5, 1);
        // Neue Grafik ist doppelt so fein – deshalb ½; Elite (96 px) und Mutterschiff (128 px) sind
        // schon größer gezeichnet. Alte Grafik: Elite ×2, Endgegner ×3.
        const base = anim ? HD : ENEMIES[e.type].boss ? 3 : elite ? 2 : 1;
        sprite.scale.set(base);
        const hpBar = new Graphics();
        const glow = new Graphics();
        const shadow = new Graphics().ellipse(0, 0, 6, 1.5).fill({ color: '#000000', alpha: 0.35 });
        if (elite)
          glow.circle(0, 0, 18 * (elite ? 1 : 0.5)).fill({ color: ENEMIES[e.type].color, alpha: 0.25 });
        this.enemyLayer.addChild(shadow, glow, sprite, hpBar);
        view = { sprite, anim, hpBar, glow, shadow, lastHp: e.hp, flash: 0, base };
        this.enemies.set(e.id, view);
      }
      if (e.hp < view.lastHp) view.flash = 0.12;
      view.lastHp = e.hp;
      view.flash = Math.max(0, view.flash - 1 / 60);

      const reduced = this.options.reducedMotion();
      const moving = e.x > BATTLE.wallX;
      const flying = e.type === 'brummdrohne' || e.type === 'brummkoenigin';
      if (view.anim) {
        // Laufen, solange es läuft; an der Mauer oder von einem Nahkämpfer festgehalten: angreifen.
        // Treffer zeigt der rötliche Blitz unten (ein Wechsel aufs Treffer-Bild würde die Bewegung unterbrechen).
        const walking = moving && e.heldBy === undefined;
        this.setAnim(view.anim, walking ? 'walk' : 'attack');
      }
      const h = view.sprite.height;
      // Gehen: kleines Wippen im Schritt; Fliegen: sanftes Schweben; an der Mauer: Hämmern.
      // In halben Logik-Pixeln, weil die neue Grafik so fein ist.
      const half = (v: number) => Math.round(v * 2) / 2;
      const bob = reduced
        ? 0
        : flying
          ? half(Math.sin(this.time * 6 + e.id) * 2) - 8
          : view.anim && (this.atlas?.anim(view.anim.id, 'walk')?.length ?? 0) > 1
            ? 0 // echte Animation: die Bewegung steckt in den Bildern
            : moving
              ? -half(Math.abs(Math.sin(this.time * 8 + e.id)) * 1.5)
              : -half(Math.max(0, Math.sin(this.time * 14 + e.id)) * 2);
      const x = e.prevX + (e.x - e.prevX) * alpha;
      const w = view.sprite.width;
      const footY = this.enemyY(e.lane, h) + h + bob;
      view.sprite.position.set(half(x + w / 2), half(footY));
      view.shadow.position.set(half(x + w / 2), this.enemyY(e.lane, 0));
      view.shadow.scale.set(w / 14, 1);
      // Treffer: kurz gestaucht (alte Grafik zusätzlich durchscheinend, die neue hat ein Blitz-Bild).
      const squash = view.flash > 0 && !reduced ? 0.85 : 1;
      view.sprite.scale.set(view.base * (2 - squash), view.base * squash);
      view.sprite.alpha = view.flash > 0 && !view.anim ? 0.65 : 1;
      // Neue Standbilder haben kein Treffer-Bild: kurz rötlich aufleuchten.
      if (view.anim) view.sprite.tint = view.flash > 0 ? 0xff9a9a : 0xffffff;
      if (ENEMIES[e.type].elite) {
        view.glow.position.set(Math.round(x + w / 2), Math.round(footY - h / 2));
        view.glow.alpha = reduced ? 0.6 : 0.6 + 0.4 * Math.sin(this.time * 4);
      }
      const y = footY - h;

      view.hpBar.clear();
      if (e.hp < e.maxHp) {
        const w = view.sprite.width;
        view.hpBar
          .rect(Math.round(x), Math.round(y) - 3, w, 2)
          .fill('#3a1d26')
          .rect(Math.round(x), Math.round(y) - 3, Math.max(1, Math.round((w * e.hp) / e.maxHp)), 2)
          .fill(ENEMIES[e.type].color);
      }
    }
  }

  /** Effekte aus dem Zustand abholen und den Puffer leeren. */
  private consumeFx(state: GameState): void {
    const reduced = this.options.reducedMotion();
    for (const fx of state.fx) {
      this.options.onFx?.(fx);
      switch (fx.kind) {
        case 'shot': {
          const shooter = troops(state)[fx.slot];
          const fromView = shooter ? this.defenders.get(shooter.id) : undefined;
          const target = fx.targetId !== undefined ? this.enemies.get(fx.targetId) : undefined;
          if (!fromView?.anim) {
            // Alte Grafik: kleiner Punkt wie bisher.
            const from = this.defenderPos(fx.slot, 12);
            this.effects.projectile(from.x + 8, from.y + 4, fx.toX + 6, this.enemyY(fx.lane, 8), fx.color);
            break;
          }
          const fs = fromView.sprite;
          // Ziel: Körpermitte des Aliens. Hat der Schuss es schon im selben Tick besiegt, gibt es seine
          // Figur nicht mehr – dann dorthin, wo es stand (kleine Aliens sind etwa 38 Pixel breit).
          const ts = target?.sprite;
          const tx = ts ? ts.x : fx.toX + 19;
          const ty = ts ? ts.y - ts.height * 0.45 : GROUND_Y - fx.lane * LANE_STEP - 14;
          // Bogen bzw. Stab sitzen etwa auf Brusthöhe, ein Stück vor der Figur.
          this.projectiles.fire(
            fx.cls === 'archer' ? 'arrow' : 'bolt',
            fs.x + fs.width * 0.25,
            fs.y - fs.height * 0.55,
            tx,
            ty,
            fx.color,
          );
          break;
        }
        case 'hit': {
          const v = fx.id !== undefined ? this.enemies.get(fx.id) : undefined;
          if (v && !reduced) {
            const hx = v.sprite.x - v.sprite.width * 0.15;
            const hy = v.sprite.y - v.sprite.height * 0.45;
            this.effects.ring(hx, hy, '#ffffff', 0.5, 3, 0.12, true);
            this.effects.spark(hx, hy, fx.byClick ? '#fff3a8' : '#ffe2b8', fx.byClick ? 6 : 3);
          }
          this.effects.number(
            v ? v.sprite.x : fx.x + 6,
            v ? v.sprite.y - v.sprite.height * 0.8 : this.enemyY(fx.lane, 10) - 4,
            fx.amount,
            fx.byClick ? 'click' : 'hit',
          );
          break;
        }
        case 'kill':
          this.effects.burst(
            fx.x + 19,
            this.enemyY(fx.lane, 10) + 4,
            ENEMIES[fx.enemy].color,
            reduced ? 4 : 16,
          );
          // Stoßwelle in der Farbe des Aliens und ein Schleimspritzer (große Aliens größer).
          if (!reduced) {
            this.effects.ring(fx.x + 19, this.enemyY(fx.lane, 10) + 2, ENEMIES[fx.enemy].color, 2, 12, 0.3);
            const big = ENEMIES[fx.enemy].elite ? 1.3 : 0.8;
            this.fx?.play('slime', fx.x + 19, this.enemyY(fx.lane, 10) - 2, { scale: big, speed: 0.3 });
          }
          this.effects.loot(fx.x + 6, this.enemyY(fx.lane, 10) - 12, fx.gold, fx.scrap);
          // Münzen fliegen in die Währungsleiste: Beute sieht man ankommen.
          if (!reduced) this.effects.flyCoin(fx.x + 6, this.enemyY(fx.lane, 10), this.app.canvas);
          break;
        case 'wallHit':
          this.shake = Math.max(this.shake, 2);
          // Steinstaub rieselt vorn von der Mauer.
          if (!reduced) this.effects.dust(BATTLE.wallX + 2, GROUND_Y - 4 - Math.random() * 40, 3, '#aab1bd');
          break;
        case 'milestone':
          this.shake = Math.max(this.shake, 6);
          break;
        case 'levelUp': {
          const view = this.defenders.get(fx.unitId);
          if (view) {
            // Neue Grafik ist unten mittig verankert, die alte oben links.
            const [x, y] = view.anim
              ? [view.sprite.x, view.sprite.y - 16]
              : [view.sprite.x + 6, view.sprite.y];
            this.effects.text(x, y - 4, t('fx.levelUp'), 'level');
            // Glühen bei Level-Up: goldene Funken um die Figur.
            this.effects.burst(x, y + 6, '#ffe66d', reduced ? 4 : 14);
          }
          break;
        }
        case 'battleEnd':
          break;
        case 'achievement':
          this.options.onAchievement?.(fx.id);
          break;
        case 'drone':
          this.effects.burst(this.drone?.x ?? 160, this.drone?.y ?? 30, '#ffe66d', reduced ? 4 : 16);
          this.effects.text(
            (this.drone?.x ?? 160) + 6,
            (this.drone?.y ?? 30) + 10,
            `+${Math.round(fx.gold)}`,
            'gold',
          );
          break;
        case 'unitDown': {
          // Ein Nahkämpfer fällt: kleine Schneewolke an seinem Platz.
          const f = state.battle ? fieldOf(state.battle, fx.unitId) : null;
          if (f) this.effects.dust(f.x, GROUND_Y - 2, reduced ? 3 : 10, '#dfe7f2');
          break;
        }
        case 'crit':
          this.effects.text(fx.x + 19, this.enemyY(fx.lane, 10) - 18, t('fx.crit'), 'crit');
          if (!reduced) {
            const cy = this.enemyY(fx.lane, 10) - 4;
            this.effects.ring(fx.x + 19, cy, '#ffd54a', 2, 16, 0.35);
            this.effects.ring(fx.x + 19, cy, '#fff2b0', 1, 7, 0.18, true);
            this.effects.spark(fx.x + 19, cy, '#ffd54a', 10);
            this.fx?.play('crit', fx.x + 19, cy, { scale: 0.8, speed: 0.4 });
          }
          // Kurzes Wackeln bei Krit (aus bei „Bewegung reduzieren“, siehe update).
          this.shake = Math.max(this.shake, 1.5);
          break;
        case 'spell':
          if (fx.spell === 'stoneRain') {
            for (const view of this.enemies.values()) {
              this.effects.burst(view.sprite.x + 6, view.sprite.y, '#b8bccb', reduced ? 3 : 10);
            }
            this.shake = Math.max(this.shake, 4);
          } else if (fx.spell === 'blessing') {
            this.effects.burst(56, 110, '#7ed37e', reduced ? 6 : 24);
          } else {
            this.effects.text(40, 120, '⚑ ⚑ ⚑', 'gold');
          }
          break;
      }
    }
    state.fx.length = 0;
  }

  /** Einmal pro Frame. `alpha` = Anteil zwischen zwei Logik-Ticks (für flüssige Bewegung). */
  update(state: GameState, alpha: number, dtSeconds: number): void {
    this.time += dtSeconds;
    this.applyEpoch(state.epoch);
    this.syncDefenders(state, alpha);
    this.syncEnemies(state, alpha);
    this.syncDrone(state);
    this.consumeFx(state);
    this.updateCorpses(dtSeconds);
    this.projectiles.update(dtSeconds, this.options.reducedMotion());
    this.effects.update(dtSeconds);

    const reduced = this.options.reducedMotion();
    this.torches.forEach((t, i) => (t.alpha = reduced ? 1 : 0.8 + 0.2 * Math.sin(this.time * 9 + i * 2)));
    this.ambience?.update(dtSeconds, daylight(state), currentSeason(state) === 'winter', reduced);
    if (this.craterGlow) this.craterGlow.alpha = reduced ? 0.8 : 0.6 + 0.4 * Math.sin(this.time * 1.7);
    // Parallaxe: Die hintere Ebene folgt dem Wackeln nur halb (Gegenbewegung in Logik-Pixeln).
    if (this.backLayer)
      this.backLayer.position.set(-this.app.stage.x / RENDER_SCALE / 2, -this.app.stage.y / RENDER_SCALE / 2);
    if (!reduced) {
      this.clouds.children.forEach((c, i) => {
        c.x -= dtSeconds * (2 + i * 0.8);
        if (c.x < -60) c.x = VIEW_W + 10;
      });
    }
    if (this.shake > 0 && !reduced) {
      // Wackeln in Logik-Pixeln, die Bühne ist aber doppelt aufgelöst.
      this.app.stage.position.set(
        Math.round((Math.random() - 0.5) * this.shake) * RENDER_SCALE,
        Math.round((Math.random() - 0.5) * this.shake) * RENDER_SCALE,
      );
      this.shake = Math.max(0, this.shake - dtSeconds * 20);
    } else {
      this.shake = 0;
      this.app.stage.position.set(0, 0);
    }
    this.app.render();
  }
}
