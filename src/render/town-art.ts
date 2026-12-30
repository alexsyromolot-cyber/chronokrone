/**
 * Alles Unbewegliche der Belagerung: Boden, Gelände, die eigene Stadt mit ihren Ausbaustufen,
 * Stadtmauer und Fensterlicht. Nutzt dieselben Bilder wie der Bauplatz (src/assets/iso-hd/).
 */
import type { Container } from 'pixi.js';
import { Graphics, Rectangle, Sprite, Texture } from 'pixi.js';
import anchorsJson from '../assets/iso-hd/anchors.json';
import legacyUrl from '../assets/sprites/iso-buildings.png';
import legacyAtlas from '../assets/sprites/iso-buildings.json';
import type { BuildingId } from '../data/buildings';
import { SIEGE } from '../data/siege';
import type { Town } from '../systems/field';
import { surveyBounds } from '../systems/research';
import type { GameState, Tile } from '../systems/state';
import { tileKey } from '../systems/structures';
import { buildingStage } from '../ui/iso-castle';
import { spriteTexture } from './pixel';
import { BUILDING_SPRITES } from './sprites';

const files = import.meta.glob<string>('../assets/iso-hd/*.png', { eager: true, import: 'default' });
const decoFiles = import.meta.glob<string>('../assets/battle/deko-*.png', { eager: true, import: 'default' });

interface Anchor {
  ax: number;
  ay: number;
  base: { cx: number; cy: number };
}
const ANCHORS = anchorsJson as Record<string, Anchor>;
const LEGACY = legacyAtlas as { frames: Record<string, { x: number; y: number; w: number; h: number }> };

const TW = 224;
const TH = 112;
/** Fußpunkt eines Gebäudes vor der Rautenmitte (wie im Bauplatz). */
const FOOT = Math.round(TH * 0.27);
/** So viele Mauerpfähle je Kartenfeld Kantenlänge. */
const POSTS = 8;

async function load(url: string): Promise<Texture> {
  const img = new Image();
  img.src = url;
  await img.decode();
  const tex = Texture.from(img);
  // Die Kamera zoomt stufenlos: weich verkleinern statt einzelne Pixel zu verlieren.
  tex.source.scaleMode = 'linear';
  return tex;
}

function draw(w: number, h: number, paint: (g: CanvasRenderingContext2D) => void): Texture {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  paint(c.getContext('2d')!);
  const tex = Texture.from(c);
  tex.source.scaleMode = 'linear';
  return tex;
}

/** Fester Pseudozufall je Stelle – gleiche Landschaft bei jedem Laden. */
const hash = (a: number, b: number) => {
  const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453;
  return v - Math.floor(v);
};

export interface TownLayers {
  ground: Container;
  things: Container;
  lights: Container;
  /** Mauerfarbe der Epoche. */
  tint: string;
}

export class TownArt {
  private signature = '';
  private readonly owned: Container[] = [];
  private readonly buildings = new Map<string, { sprite: Sprite; light: Sprite; bar: Graphics }>();
  private readonly posts: { sprite: Sprite; rank: number; up: boolean }[] = [];
  readonly shadow: Texture;
  private readonly glow: Texture;
  private readonly post: Texture;
  private readonly stump: Texture;

  private constructor(
    private readonly tex: Map<string, Texture>,
    private readonly deco: Texture[],
    private readonly tileImages: HTMLImageElement[],
    private readonly legacy: Texture,
  ) {
    this.shadow = draw(64, 32, (g) => {
      const r = g.createRadialGradient(32, 32, 0, 32, 32, 30);
      r.addColorStop(0, 'rgba(4,8,24,.55)');
      r.addColorStop(1, 'rgba(4,8,24,0)');
      g.scale(1, 0.5);
      g.fillStyle = r;
      g.fillRect(0, 0, 64, 64);
    });
    this.glow = draw(256, 160, (g) => {
      g.scale(1, 160 / 256);
      const r = g.createRadialGradient(128, 128, 0, 128, 128, 126);
      r.addColorStop(0, 'rgba(255,170,80,.55)');
      r.addColorStop(0.4, 'rgba(255,140,60,.2)');
      r.addColorStop(1, 'rgba(255,120,40,0)');
      g.fillStyle = r;
      g.fillRect(0, 0, 256, 256);
    });
    this.post = draw(18, 48, (g) => {
      // Angespitzter Pfahl mit Schneekappe, Licht von links.
      g.fillStyle = '#170d07';
      g.beginPath();
      g.moveTo(9, 0);
      g.lineTo(18, 12);
      g.lineTo(18, 48);
      g.lineTo(0, 48);
      g.lineTo(0, 12);
      g.fill();
      g.fillStyle = '#b07a48';
      g.fillRect(2, 13, 5, 34);
      g.fillStyle = '#85572f';
      g.fillRect(7, 13, 5, 34);
      g.fillStyle = '#5c3a1f';
      g.fillRect(12, 13, 4, 34);
      g.fillStyle = '#eef4ff';
      g.beginPath();
      g.moveTo(9, 2);
      g.lineTo(16, 12);
      g.lineTo(2, 12);
      g.fill();
      g.fillStyle = '#3a2413';
      g.fillRect(0, 26, 18, 3);
    });
    this.stump = draw(18, 14, (g) => {
      g.fillStyle = '#170d07';
      g.fillRect(1, 4, 15, 10);
      g.fillStyle = '#6b4526';
      g.fillRect(3, 6, 4, 7);
      g.fillStyle = '#4b2f18';
      g.fillRect(8, 3, 4, 10);
    });
  }

  static async load(): Promise<TownArt> {
    const tex = new Map<string, Texture>();
    await Promise.all(
      Object.entries(files).map(async ([path, url]) => {
        tex.set(path.split('/').pop()!.replace('.png', ''), await load(url));
      }),
    );
    const deco = await Promise.all(Object.values(decoFiles).map(load));
    const tileImages = await Promise.all(
      [1, 2, 3].map(async (n) => {
        const img = new Image();
        img.src = files[`../assets/iso-hd/tile-${n}.png`]!;
        await img.decode();
        return img;
      }),
    );
    return new TownArt(tex, deco, tileImages, await load(legacyUrl));
  }

  /** Neu zeichnen, wenn sich an der Stadt etwas geändert hat; Schäden laufend nachführen. */
  sync(state: GameState, town: Town, layers: TownLayers): void {
    const sig = `${state.epoch}|${town.x0},${town.y0},${town.x1},${town.y1}|${state.tiles
      .map((t) => (t.building ? `${t.building}${buildingStage(t.level)}` : t.unlocked ? 1 : 0))
      .join()}`;
    if (sig !== this.signature) {
      this.signature = sig;
      this.rebuild(state, town, layers);
    }
    this.syncDamage(state);
  }

  private add(layer: Container, ...items: Container[]): void {
    layer.addChild(...items);
    this.owned.push(...items);
  }

  private rebuild(state: GameState, town: Town, layers: TownLayers): void {
    for (const o of this.owned) o.destroy();
    this.owned.length = 0;
    this.buildings.clear();
    this.posts.length = 0;

    const half = (town.x1 - town.x0) / SIEGE.tile + 7;
    const cx = (((town.x0 + town.x1) / 2 - (town.y0 + town.y1) / 2) / SIEGE.tile) * (TW / 2);
    const cy = (((town.x0 + town.x1) / 2 + (town.y0 + town.y1) / 2) / SIEGE.tile) * (TH / 2);
    const ground = new Sprite(this.paintGround(half));
    ground.anchor.set(0.5);
    ground.scale.set(2);
    ground.position.set(cx, cy);
    this.add(layers.ground, ground);

    const bounds = surveyBounds(state);
    for (const tile of state.tiles) {
      if (tile.x < bounds.min || tile.x > bounds.max || tile.y < bounds.min || tile.y > bounds.max) continue;
      this.drawTile(tile, town, layers);
    }
    this.drawWall(town, layers);
    this.drawForest(town, layers);
  }

  private at(town: Town, tile: Pick<Tile, 'x' | 'y'>): { x: number; y: number } {
    const a = tile.x - town.kx;
    const b = tile.y - town.ky;
    return { x: (a - b) * (TW / 2), y: (a + b) * (TH / 2) };
  }

  private drawTile(tile: Tile, town: Town, layers: TownLayers): void {
    const { x, y } = this.at(town, tile);
    const base = new Sprite(this.tex.get(`tile-${1 + ((tile.x * 7 + tile.y * 3) % 3)}`));
    base.position.set(x - TW / 2, y - TH / 2);
    if (!tile.unlocked) base.tint = 0xa8b0c8;
    this.add(layers.ground, base);

    const decoName = { forest: 'terrain-wald', rock: 'terrain-fels', stream: 'terrain-bach', grass: '' }[
      tile.terrain
    ];
    if (decoName && !tile.building) {
      const d = new Sprite(this.tex.get(decoName));
      d.position.set(x - TW / 2, y - TH / 2 - 110);
      d.zIndex = tile.terrain === 'stream' ? y - TH : y + 8;
      if (!tile.unlocked) d.tint = 0xb4bcd4;
      this.add(tile.terrain === 'stream' ? layers.ground : layers.things, d);
    }
    if (tile.building) this.drawBuilding(tile, tile.building, x, y, layers);
  }

  private drawBuilding(tile: Tile, id: BuildingId, x: number, y: number, layers: TownLayers): void {
    const stage = buildingStage(tile.level);
    const name = stage === 2 ? id : `${id}_${stage}`;
    const tex = this.tex.get(name);
    const anchor = ANCHORS[name];
    const fy = y + FOOT;
    let sprite: Sprite;
    if (tex && anchor) {
      const foot = new Sprite(this.tex.get(`${name}-base`));
      foot.position.set(x - anchor.base.cx, fy - anchor.base.cy);
      this.add(layers.ground, foot);
      sprite = new Sprite(tex);
      sprite.position.set(x - anchor.ax, fy - anchor.ay);
    } else {
      // Gebäude späterer Epochen haben noch keine neue Grafik: altes Bild doppelt groß mit Schild.
      const f = LEGACY.frames[`${id}_${stage}`] ?? LEGACY.frames[`generic_${stage}`]!;
      sprite = new Sprite(
        new Texture({ source: this.legacy.source, frame: new Rectangle(f.x, f.y, f.w, f.h) }),
      );
      sprite.scale.set(2);
      sprite.position.set(x - f.w, fy - f.h * 2 + 16);
      const sign = new Sprite(spriteTexture(BUILDING_SPRITES[id]));
      sign.anchor.set(0.5);
      sign.scale.set(2.4);
      sign.position.set(x, fy - 34);
      sign.zIndex = fy + 1;
      this.add(layers.things, sign);
    }
    sprite.zIndex = fy - 6;
    const light = new Sprite(this.glow);
    light.anchor.set(0.5);
    light.position.set(x, fy - 26);
    const bar = new Graphics();
    bar.position.set(x, fy + 8);
    bar.zIndex = fy + 2;
    this.add(layers.things, sprite, bar);
    this.add(layers.lights, light);
    this.buildings.set(tileKey(tile), { sprite, light, bar });
  }

  /** Palisade rund um den erschließbaren Bereich. Je weniger LP, desto mehr Pfähle liegen am Boden. */
  private drawWall(town: Town, layers: TownLayers): void {
    const corners = [
      [town.x0, town.y0],
      [town.x1, town.y0],
      [town.x1, town.y1],
      [town.x0, town.y1],
      [town.x0, town.y0],
    ] as const;
    for (let e = 0; e < 4; e++) {
      const [ax, ay] = corners[e]!;
      const [bx, by] = corners[e + 1]!;
      const n = Math.round((Math.abs(bx - ax) + Math.abs(by - ay)) / SIEGE.tile) * POSTS;
      for (let i = 0; i < n; i++) {
        const k = i / n;
        const gx = ax + (bx - ax) * k;
        const gy = ay + (by - ay) * k;
        const s = new Sprite(this.post);
        s.anchor.set(0.5, 1);
        const y = ((gx + gy) / SIEGE.tile) * (TH / 2);
        s.position.set(((gx - gy) / SIEGE.tile) * (TW / 2), y + 5);
        s.scale.set(0.95 + hash(i, e) * 0.12);
        s.zIndex = y;
        this.add(layers.things, s);
        this.posts.push({ sprite: s, rank: hash(i + 3, e + 11), up: true });
      }
    }
  }

  /** Bäume und Felsen im Vorfeld – licht genug, dass man die Horde kommen sieht. */
  private drawForest(town: Town, layers: TownLayers): void {
    if (!this.deco.length) return;
    const cx = (town.x0 + town.x1) / 2;
    const cy = (town.y0 + town.y1) / 2;
    const half = (town.x1 - town.x0) / 2;
    for (let i = 0; i < 120; i++) {
      const angle = hash(i, 1) * Math.PI * 2;
      const dist = half + SIEGE.tile * (1.3 + hash(i, 2) * 4.5);
      const gx = cx + Math.cos(angle) * dist * 1.15;
      const gy = cy + Math.sin(angle) * dist * 1.15;
      const s = new Sprite(this.deco[Math.floor(hash(i, 3) * this.deco.length)]);
      s.anchor.set(0.5, 0.95);
      const y = ((gx + gy) / SIEGE.tile) * (TH / 2);
      s.position.set(((gx - gy) / SIEGE.tile) * (TW / 2), y);
      s.scale.set(1 + hash(i, 4) * 0.5);
      s.zIndex = y;
      this.add(layers.things, s);
    }
  }

  /** Boden: Rauten ohne ihren Wegrand aneinandergesetzt, in halber Größe gemalt. */
  private paintGround(halfTiles: number): Texture {
    const w = Math.min(4096, Math.ceil(halfTiles * TW));
    const h = Math.min(2048, Math.ceil(halfTiles * TH));
    return draw(w, h, (g) => {
      g.fillStyle = '#7f8b88';
      g.fillRect(0, 0, w, h);
      g.imageSmoothingEnabled = false;
      const n = Math.ceil(halfTiles) + 2;
      for (let s = -2 * n; s <= 2 * n; s++) {
        for (let d = -2 * n; d <= 2 * n; d++) {
          if ((s + d) % 2) continue;
          const x = w / 2 + d * 56;
          const y = h / 2 + s * 28;
          if (x < -60 || x > w + 60 || y < -30 || y > h + 30) continue;
          const img = this.tileImages[Math.floor(hash(s, d) * 3)]!;
          g.save();
          g.beginPath();
          g.moveTo(x - 57, y);
          g.lineTo(x, y - 29);
          g.lineTo(x + 57, y);
          g.lineTo(x, y + 29);
          g.clip();
          // Etwas größer als die Raute: So fällt der gemalte Wegrand aus dem Ausschnitt.
          g.drawImage(img, x - 70, y - 35, 140, 76);
          g.restore();
        }
      }
      // Vorfeld beruhigen: weniger Kontrast als in der Stadt, damit die Horde heraussticht.
      g.fillStyle = 'rgba(112,126,140,.45)';
      g.fillRect(0, 0, w, h);
    });
  }

  private syncDamage(state: GameState): void {
    const b = state.battle;
    for (const tile of state.tiles) {
      const v = this.buildings.get(tileKey(tile));
      if (!v) continue;
      const s = b?.structures[tileKey(tile)];
      const share = s ? Math.max(0, s.hp / s.max) : 1 - (tile.damage ?? 0);
      v.sprite.tint = share <= 0 ? 0x4a4654 : share < 0.5 ? 0xc9b6ae : 0xffffff;
      v.light.visible = share > 0;
      v.bar.clear();
      if (share < 0.995)
        v.bar
          .rect(-31, 0, 62, 8)
          .fill('#1a0f08')
          .rect(-30, 1, 60 * share, 6)
          .fill(share > 0.5 ? '#e9c27a' : '#e2574c');
    }
    if (!b) return;
    const wall = b.wallHp / b.wallMaxHp;
    for (const p of this.posts) {
      const up = wall > 0 && p.rank <= wall ** 0.6 + 0.02;
      if (up === p.up) continue;
      p.up = up;
      p.sprite.texture = up ? this.post : this.stump;
    }
  }
}
