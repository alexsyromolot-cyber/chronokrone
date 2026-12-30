/**
 * Belagerung: Horden von allen Seiten bis Sonnenaufgang, jagende Truppen, Hand des Königs, Beute.
 * Zahlen und Formeln: data/siege.ts und data/enemies.ts.
 * Reine Logik – wo etwas auf dem Bildschirm landet, entscheidet render/siege-scene.ts.
 */
import { chance, nextRandom } from '../core/rng';
import {
  BATTLE as B,
  BESTIARY_BONUS_PER_TIER,
  BESTIARY_TIERS,
  ELITES,
  ENEMIES,
  type EnemyId,
} from '../data/enemies';
import { CLASSES, UNIT_FORMULAS } from '../data/units';
import type { MessageKey } from '../i18n/de';
import { epochDef } from '../data/epochs';
import { chronicleBonus } from './chronicle';
import { gain, keepLevel } from './resources';
import { globalBonus, skillBonus } from './skills';
import { addTimeline } from './achievements';
import { rollCompanion } from './trade';
import { cardBonus, rollCard } from './power';
import { hasRelic, rollRelic } from './relics';
import { RELIC_NUMBERS } from '../data/reactor';
import { bossPhase, winFinale } from './finale';
import {
  alienGoldMult,
  alienHpMult,
  alienSpeedMult,
  clickMult,
  enrageHead,
  extraMeleeArmor,
  wallMult,
} from './loop';
import { FINALE } from '../data/enemies';
import { addLog, type BattleState, type Enemy, type GameState } from './state';
import { addXp, attackInterval, attributesOf, critChance, troops, unitDamage } from './units';
import { SIEGE } from '../data/siege';
import { gridOf, outside, rebuildGrid, spawnPoint, tileCenter, townOf } from './field';
import { alienHitsHolder, fieldOf, isActive, tickHunt } from './hunt';
import { fireShot, incoming, tickShots } from './shots';
import { buildStructures, settleDamage } from './structures';

/** Bis zu dieser Reichweite gilt ein Angriff als Nahkampf. */
const MELEE_REACH = 26;
/** Anteil des Schadens, den Aliens im Flächenradius abbekommen. */
const SPLASH_FACTOR = 0.6;

/** Mauer-LP = (Basis + 10 × Verstärkungen + 2 × Ausdauer aller Truppen) × (1 + Mauer-Skills) */
export function wallMaxHp(state: GameState): number {
  const endurance = troops(state).reduce((sum, u) => sum + attributesOf(u, state).end, 0);
  const base =
    B.wallBaseHp + B.wallHpPerUpgrade * state.wallUpgrades + UNIT_FORMULAS.wallHpPerEnd * endurance;
  // Karten können die Mauer auch schwächen – nie unter 10 %.
  return Math.round(
    base *
      (1 + globalBonus(state, 'wallHpMult')) *
      Math.max(0.1, 1 + cardBonus(state, 'wallHp')) *
      wallMult(state),
  );
}

/** Grundmenge einer Stunde (so viele Aliens kamen früher je Welle). */
export function waveSize(wave: number): number {
  return B.countBase + B.countPerWave * (wave - 1);
}

/** Sekunden bis Sonnenaufgang. */
export const nightLength = (siege: number) =>
  Math.min(
    eliteForSiege(siege) ? SIEGE.eliteNightMax : SIEGE.nightMax,
    SIEGE.nightBase + SIEGE.nightPerSiege * siege,
  );

/** H: In so viele kleine Aliens zerfällt ein früheres. */
export function hordeFactor(siege: number): number {
  return Math.min(SIEGE.hordeMax, SIEGE.hordeBase * SIEGE.hordeGrowth ** siege);
}

/** Aliens in Stunde `wave` dieser Stufe. */
export function hourCount(wave: number, siege: number): number {
  return waveSize(wave) * (nightLength(siege) / SIEGE.massSeconds) * hordeFactor(siege);
}

export function enemyHpMultiplier(wave: number, siege: number): number {
  return B.hpGrowthPerWave ** (wave - 1) * B.hpGrowthPerSiege ** siege;
}

export function goldMultiplier(wave: number, siege: number): number {
  return (1 + B.goldPerWaveStep * (wave - 1)) * B.goldGrowthPerSiege ** siege;
}

/** Klickschaden = Basis × Bergfried-Level × (1 + Klick-Skills). Ein größerer Bergfried, ein selbstbewussterer König. */
export function clickDamage(state: GameState): number {
  return (
    B.clickDamage *
    keepLevel(state) *
    (1 + globalBonus(state, 'clickMult')) *
    (1 + chronicleBonus(state, 'click')) *
    (1 + cardBonus(state, 'click')) *
    clickMult(state)
  );
}

export function startBattleBlocker(state: GameState, siege: number): MessageKey | null {
  if (state.battle) return 'reason.battleRunning';
  if (siege < 0 || siege > state.siegeLevel) return 'reason.siegeLocked';
  if (troops(state).length === 0) return 'reason.noTroops';
  return null;
}

export function startBattle(state: GameState, siege = state.siegeLevel): MessageKey | null {
  const blocker = startBattleBlocker(state, siege);
  if (blocker) return blocker;
  const hp = wallMaxHp(state);
  state.battle = {
    siege,
    wave: 0,
    wallDamageAcc: 0,
    night: nightLength(siege),
    thin: 1 / hordeFactor(siege),
    town: townOf(state),
    structures: buildStructures(state, hp),
    toSpawn: 0,
    heading: 0,
    enemies: [],
    nextEnemyId: 1,
    wallHp: hp,
    wallMaxHp: hp,
    elapsed: 0,
    kills: 0,
    goldEarned: 0,
    cooldowns: {},
    clicks: 0,
    spellCooldowns: {},
    militiaLeft: 0,
    militiaTimer: 0,
    pendingElite: null,
    xpEarned: 0,
    newEnemies: [],
    part: null,
  };
  state.scene.countdown = null;
  return null;
}

/** Bestiarium-Bonus: +5 % Schaden je erreichter Abschuss-Stufe (Elite: sofort voll). */
export function bestiaryBonus(state: GameState, type: EnemyId): number {
  const kills = state.bestiary[type] ?? 0;
  if (ENEMIES[type].elite) return kills > 0 ? BESTIARY_TIERS.length * BESTIARY_BONUS_PER_TIER : 0;
  return BESTIARY_TIERS.filter((tier) => kills >= tier).length * BESTIARY_BONUS_PER_TIER;
}

/**
 * Wut: Hält ein Elitegegner die Nacht über den Sonnenaufgang hinaus fest, verdoppelt sich der
 * Alien-Schaden alle enrageDoubling Sekunden. `over` = Sekunden seit Sonnenaufgang.
 */
export function enrageFactor(over: number): number {
  return over <= 0 ? 1 : 2 ** (over / SIEGE.enrageDoubling);
}

/** Elitegegner dieser Belagerungsstufe, falls es einen gibt. */
export function eliteForSiege(siege: number): EnemyId | null {
  return ELITES.find((e) => e.siege === siege)?.enemy ?? null;
}

function pickEnemyType(state: GameState, wave: number): EnemyId {
  const allowed = Object.values(ENEMIES).filter((e) => e.fromWave <= wave && e.weight > 0);
  const total = allowed.reduce((s, e) => s + e.weight, 0);
  let roll = nextRandom(state.rng) * total;
  for (const e of allowed) {
    roll -= e.weight;
    if (roll < 0) return e.id;
  }
  return 'saugling';
}

/** Ein Alien am Rand des Schlachtfelds; Elite kommt mit vollen Werten, alle anderen mit 1/H. */
function spawnAlien(state: GameState, b: BattleState, type: EnemyId, angle: number): void {
  const hp =
    ENEMIES[type].hp *
    (ENEMIES[type].elite ? 1 : b.thin) *
    enemyHpMultiplier(b.wave, b.siege) *
    epochDef(state.epoch).enemyHp *
    // Elitegegner haben ihre eigenen, festen Lebenspunkte.
    (ENEMIES[type].elite ? 1 : siegePower(b.siege)) *
    alienHpMult(state);
  const { x, y } = spawnPoint(b.town, angle);
  b.enemies.push({ id: b.nextEnemyId++, type, x, y, prevX: x, prevY: y, hp, maxHp: hp });
}

/** Richtung für das nächste Alien: oft aus der Hauptrichtung der Stunde, sonst von irgendwo. */
function spawnAngle(state: GameState, b: BattleState): number {
  if (nextRandom(state.rng) < SIEGE.mainShare)
    return b.heading + (nextRandom(state.rng) - 0.5) * 2 * SIEGE.mainSpread;
  return nextRandom(state.rng) * Math.PI * 2;
}

/** Überstandene Stunde: Goldbonus wie früher für eine besiegte Welle. */
function hourBonus(state: GameState, b: BattleState): void {
  if (b.wave > 0) {
    const bonus = B.waveClearGold * b.wave * B.goldGrowthPerSiege ** b.siege * epochDef(state.epoch).gold;
    gain(state, 'gold', bonus);
    b.goldEarned += bonus;
    state.stats.goldEarned += bonus;
  }
}

/** Zusätzliche Härte hoher Belagerungsstufen (LP und Schaden der Aliens). */
export const siegePower = (siege: number) => 1 + SIEGE.powerPerSiege * siege;

/** Neue Stunde: Hauptrichtung würfeln, Elitegegner zur Halbzeit, Mutterschiff in der letzten Stunde. */
function startHour(state: GameState, b: BattleState, hour: number): void {
  hourBonus(state, b);
  b.wave = hour;
  b.heading = nextRandom(state.rng) * Math.PI * 2;
  const elite = b.final ? 'mutterschiff' : eliteForSiege(b.siege);
  if (!elite || hour !== (b.final ? B.wavesPerBattle : SIEGE.eliteHour)) return;
  if (ENEMIES[elite].boss) addLog(state, 'narrator.bossArrives');
  else if (!state.bestiary[elite]) addLog(state, 'narrator.eliteArrives', { name: `@enemy.${elite}` });
  spawnAlien(state, b, elite, b.heading);
}

/** Wird die Nacht noch von einem Elitegegner festgehalten? */
const eliteAlive = (b: BattleState) => b.enemies.some((e) => ENEMIES[e.type].elite);

/** Schaden zufügen; bei Tod Beute, XP und Bestiarium. */
export function damageEnemy(
  state: GameState,
  enemy: Enemy,
  raw: number,
  byClick: boolean,
  melee = false,
  quiet = false,
): void {
  const b = state.battle;
  if (!b || enemy.hp <= 0) return;
  const def0 = ENEMIES[enemy.type];
  // Panzerung gilt nur gegen Nahkampf; das Bestiarium hilft gegen bekannte Typen.
  const armor = melee ? Math.min(0.9, (def0.meleeArmor ?? 0) + extraMeleeArmor(state)) : 0;
  const amount = raw * (1 - armor) * (1 + bestiaryBonus(state, enemy.type));
  enemy.hp -= amount;
  if (!quiet) state.fx.push({ kind: 'hit', x: enemy.x, y: enemy.y, amount, byClick, id: enemy.id });
  // Endgegner unter einer Phasen-Schwelle? Dann kommen Begleiter.
  const escorts = def0.boss ? bossPhase(state, enemy) : 0;
  for (let i = 0; i < escorts; i++)
    spawnAlien(state, b, FINALE.escort, (i / escorts) * Math.PI * 2 + nextRandom(state.rng) * 0.2);
  if (enemy.hp > 0) return;

  const def = ENEMIES[enemy.type];
  const lootMult =
    (1 + globalBonus(state, 'lootGold')) *
    epochDef(state.epoch).gold *
    Math.max(0.1, 1 + cardBonus(state, 'gold')) *
    alienGoldMult(state);
  const thin = def.elite ? 1 : b.thin;
  const gold = Math.round(def.gold * thin * goldMultiplier(b.wave, b.siege) * lootMult * 100) / 100;
  gain(state, 'gold', gold);
  b.goldEarned += gold;
  state.stats.goldEarned += gold;
  b.kills++;
  state.stats.kills++;
  b.enemies = b.enemies.filter((e) => e !== enemy);

  // Alien-Schrott mit Pity-Grenze: spätestens nach scrapPity Fehlversuchen fällt er garantiert.
  state.scrapPity += thin;
  const scrap =
    chance(state.rng, (B.scrapChance + globalBonus(state, 'scrapChance')) * thin) ||
    state.scrapPity >= B.scrapPity;
  if (scrap) {
    state.scrapPity = 0;
    const first = state.resources.scrap.eq(0) && !state.log.some((l) => l.key === 'narrator.firstScrap');
    gain(state, 'scrap', 1);
    state.stats.scrapCollected++;
    if (first) addLog(state, 'narrator.firstScrap');
  }
  state.fx.push({ kind: 'kill', x: enemy.x, y: enemy.y, enemy: enemy.type, gold, scrap });

  if (def.elite && !def.boss && !state.timeParts[enemy.type]) {
    state.timeParts[enemy.type] = true;
    b.part = enemy.type;
    addTimeline(state, `elite.${enemy.type}.${state.epoch}`, {
      name: `@enemy.${enemy.type}`,
      epoch: state.epoch,
    });
    state.fx.push({ kind: 'milestone' });
    addLog(state, 'narrator.partFound', {
      name: `@enemy.${enemy.type}`,
      n: Object.keys(state.timeParts).length,
      total: ELITES.length,
    });
  }

  const seen = state.bestiary[enemy.type] ?? 0;
  state.bestiary[enemy.type] = seen + 1;
  if (seen === 0) {
    addLog(state, `narrator.enemy.${enemy.type}` as MessageKey);
    (b.newEnemies ??= []).push(enemy.type);
  }
  b.xpEarned = (b.xpEarned ?? 0) + def.xp * thin;

  // XP wird gleichmäßig auf alle Truppen verteilt – auch Klick-Abschüsse zählen.
  const team = troops(state);
  for (const unit of team) addXp(state, unit, (def.xp * thin) / team.length);
}

/**
 * Schaden mit Überlauf: Was das Ziel nicht mehr braucht, springt auf das nächste Alien im Umkreis
 * (Zahlen in data/siege.ts). So fegt ein starker Schlag mehrere kleine Gegner weg.
 */
export function sweepEnemy(
  state: GameState,
  enemy: Enemy,
  raw: number,
  byClick: boolean,
  melee = false,
): void {
  const grid = state.battle ? gridOf(state.battle) : null;
  if (!grid) return;
  let left = raw;
  let cur: Enemy | undefined = enemy;
  for (let hop = 0; cur && left > 0 && hop < SIEGE.spillHops; hop++) {
    const { x, y, hp }: Enemy = cur;
    // Wirkung je Schadenspunkt hängt vom Ziel ab (Panzerung, Bestiarium) – vorher ausrechnen.
    const armor = melee ? Math.min(0.9, (ENEMIES[cur.type].meleeArmor ?? 0) + extraMeleeArmor(state)) : 0;
    const factor = (1 - armor) * (1 + bestiaryBonus(state, cur.type));
    damageEnemy(state, cur, left, byClick, melee, hop > 0);
    if (!state.battle) return;
    left -= hp / factor;
    cur = left > 0 ? grid.nearest(x, y, SIEGE.spillRadius) : undefined;
  }
}

/** Hand des Königs: Schlag auf das Alien, das der Stelle am nächsten ist – mit Überlauf. */
export function strike(state: GameState, x: number, y: number): MessageKey | null {
  const b = state.battle;
  if (!b) return 'reason.noBattle';
  state.fx.push({ kind: 'strike', x, y });
  const target = gridOf(b).nearest(x, y, SIEGE.strikeRadius);
  if (target) clickEnemy(state, target.id);
  return null;
}

export function clickEnemy(state: GameState, enemyId: number): boolean {
  const enemy = state.battle?.enemies.find((e) => e.id === enemyId);
  if (!enemy) return false;
  // Klicks kommen zwischen zwei Ticks: Das Raster kennt neue Aliens evtl. noch nicht.
  if (!gridOf(state.battle!).byId.has(enemyId)) rebuildGrid(state.battle!);
  state.stats.clicks++;
  state.battle!.clicks++;
  // Zwillingsschlag: der Klick springt auf den nächsten Gegner über.
  const twin = hasRelic(state, 'twinStrike')
    ? state.battle!.enemies.find((e) => e.id !== enemyId && e.hp > 0)
    : undefined;
  sweepEnemy(state, enemy, clickDamage(state), true);
  if (twin && twin.hp > 0) sweepEnemy(state, twin, clickDamage(state) * RELIC_NUMBERS.twinStrikeShare, true);
  return true;
}

export function endBattle(state: GameState, result: 'won' | 'lost', retreat = false): void {
  const b = state.battle;
  if (!b) return;
  state.battle = null;
  const damaged = settleDamage(state, b);
  state.stats.battles++;
  state.stats.highestWave = Math.max(state.stats.highestWave, b.wave);
  state.lastBattle = {
    result,
    siege: b.siege,
    wave: b.wave,
    kills: b.kills,
    goldEarned: b.goldEarned,
    seconds: b.elapsed,
    damaged,
  };
  state.fx.push({ kind: 'battleEnd', result });
  // Das Ergebnisfenster hält die Kampfphase offen, bis der Spieler es schließt.
  state.scene.result = {
    ...state.lastBattle,
    xp: Math.ceil(b.xpEarned ?? 0),
    newEnemies: b.newEnemies ?? [],
    part: b.part ?? null,
    retreat,
    final: !!b.final,
  };
  if (result === 'won' && b.final) winFinale(state);

  if (result === 'won') {
    state.stats.wins++;
    state.stats.highestSiege = Math.max(state.stats.highestSiege, b.siege + 1);
    if (b.clicks === 0) state.stats.noClickWins++;
    if (state.stats.wins === 1) addTimeline(state, 'firstWin');
    rollCompanion(state);
    rollCard(state);
    rollRelic(state);
    if (b.siege === state.siegeLevel) {
      state.siegeLevel++;
      addLog(state, 'narrator.siegeUp', { siege: state.siegeLevel + 1 });
    }
  } else if (state.stats.battles === 1) {
    addLog(state, 'narrator.firstDefeat');
  } else {
    addLog(state, 'narrator.defeat', { wave: b.wave });
  }
}

export function tickBattle(state: GameState, dt: number): void {
  const b = state.battle;
  if (!b) return;
  b.elapsed += dt;

  // Die Nacht hat acht Stunden; Aliens kommen darin gleichmäßig statt schubweise.
  const hourLength = b.night / B.wavesPerBattle;
  const hour = Math.min(B.wavesPerBattle, Math.floor(b.elapsed / hourLength) + 1);
  while (b.wave < hour) startHour(state, b, b.wave + 1);
  if (b.elapsed < b.night) b.toSpawn += (hourCount(b.wave, b.siege) / hourLength) * dt;
  while (b.toSpawn >= 1 && b.enemies.length < SIEGE.maxAlive) {
    b.toSpawn--;
    spawnAlien(state, b, pickEnemyType(state, b.wave), spawnAngle(state, b));
  }

  // Sonnenaufgang: gewonnen – außer ein Elitegegner hält die Nacht noch fest. Im Finale
  // entscheidet allein das Mutterschiff, das zu Beginn der letzten Stunde kommt.
  const bossDown = !!b.final && b.wave >= B.wavesPerBattle;
  if ((b.elapsed >= b.night || bossDown) && !eliteAlive(b)) {
    hourBonus(state, b);
    endBattle(state, 'won');
    return;
  }

  // Der Elitegegner lebt noch: Die übrige Horde verglüht in der Sonne (ohne Beute), damit sich
  // alle Truppen auf ihn stürzen und die Nacht nicht endlos wird.
  if (b.elapsed >= b.night && !b.final) {
    b.toSpawn = 0;
    b.enemies = b.enemies.filter((e) => ENEMIES[e.type].elite);
  }

  // Lautes Fluchen der Bauern verlangsamt die Aliens.
  const slow = (alienSpeedMult(state) * SIEGE.alienSpeed) / (1 + globalBonus(state, 'enemySlow'));
  // Gesprungene Sanduhr: die Wut kommt später.
  // Härte der Stufe und Wut wirken gleich: auf jeden Schaden der Aliens.
  const enrage =
    siegePower(b.siege) *
    enrageFactor(
      b.elapsed -
        b.night +
        enrageHead(state) -
        (hasRelic(state, 'crackedHourglass') ? RELIC_NUMBERS.hourglassDelay : 0),
    );
  // Spiegelschild: pro Sekunde ein Anteil eines durchschnittlichen Truppen-Treffers.
  const team = troops(state);
  const mirrorDps =
    hasRelic(state, 'mirrorShield') && team.length
      ? (team.reduce((sum, u) => sum + unitDamage(state, u), 0) / team.length) * RELIC_NUMBERS.mirrorShare
      : 0;
  const reflected: Enemy[] = [];

  rebuildGrid(b);
  tickHunt(state, b, dt);
  if (!moveAliens(state, b, slow, enrage, mirrorDps > 0 ? reflected : null, dt)) {
    endBattle(state, 'lost');
    return;
  }
  // Spiegelschild erst nach der Schleife anwenden: besiegte Gegner verlassen die Liste. Der
  // Schaden teilt sich wie die Aliens selbst auf (1/H je kleines Alien).
  for (const e of reflected)
    if (e.hp > 0)
      damageEnemy(state, e, mirrorDps * dt * (ENEMIES[e.type].elite ? 1 : b.thin), false, false, true);

  // Heilerinnen & Co.: die Mauer regeneriert, solange sie steht.
  if (b.wallHp > 0)
    b.wallHp = Math.min(b.wallMaxHp, b.wallHp + b.wallMaxHp * globalBonus(state, 'wallRegen') * dt);
  if (b.wallDamageAcc >= Math.max(2, b.wallMaxHp * 0.02)) {
    b.wallDamageAcc = 0;
    state.fx.push({ kind: 'wallHit' });
  }

  // Angekommene Pfeile und Zauber treffen jetzt (abgeschossen in einem früheren Tick).
  tickShots(state, b, dt, (s, e, amount) => sweepEnemy(s, e, amount, false));
  if (!state.battle) return;
  troopsAttack(state, b, dt);
}

/**
 * Aliens laufen auf die Stadt zu, kämpfen mit Truppen, die sie festhalten, reißen die Mauer ein und
 * greifen danach das nächste Gebäude an. Gibt false zurück, wenn der Bergfried gefallen ist.
 */
function moveAliens(
  state: GameState,
  b: BattleState,
  slow: number,
  enrage: number,
  reflected: Enemy[] | null,
  dt: number,
): boolean {
  const standing = Object.values(b.structures)
    .filter((s) => s.hp > 0)
    .map((s) => ({ s, ...tileCenter(b.town, s) }));
  for (const e of b.enemies) {
    e.prevX = e.x;
    e.prevY = e.y;
    if (alienHitsHolder(state, b, e, enrage, dt)) continue;
    const def = ENEMIES[e.type];
    const step = def.speed * slow * dt;
    const damage = def.wallDps * (def.elite ? 1 : b.thin) * enrage * dt;
    const gap = outside(b.town, e.x, e.y);

    if (b.wallHp > 0 && gap <= 4 && gap > -SIEGE.tile / 2) {
      b.wallHp -= damage;
      b.wallDamageAcc += damage;
      reflected?.push(e);
      if (b.wallHp <= 0) {
        b.wallHp = 0;
        state.fx.push({ kind: 'wallDown' });
      }
      continue;
    }

    // Vor der Mauer: verteilt auf ihre ganze Breite zulaufen, nicht alle auf einen Punkt.
    let goalX =
      (b.town.x0 + b.town.x1) / 2 + (((e.id * 37) % 100) / 100 - 0.5) * (b.town.x1 - b.town.x0) * 0.8;
    let goalY =
      (b.town.y0 + b.town.y1) / 2 + (((e.id * 61) % 100) / 100 - 0.5) * (b.town.y1 - b.town.y0) * 0.8;
    if (gap <= SIEGE.tile / 2) {
      // Durchgebrochen: auf das nächste noch stehende Gebäude.
      let near: (typeof standing)[number] | undefined;
      let bd = Infinity;
      for (const t of standing) {
        if (t.s.hp <= 0) continue;
        const d = (t.x - e.x) ** 2 + (t.y - e.y) ** 2;
        if (d < bd) {
          bd = d;
          near = t;
        }
      }
      if (near) {
        if (bd <= SIEGE.buildingReach ** 2) {
          near.s.hp -= damage;
          if (near.s.hp <= 0) {
            near.s.hp = 0;
            state.fx.push({ kind: 'structureDown', x: near.x, y: near.y });
            if (near.s.keep) return false;
          }
          continue;
        }
        goalX = near.x;
        goalY = near.y;
      }
    }
    const dx = goalX - e.x;
    const dy = goalY - e.y;
    const dist = Math.hypot(dx, dy) || 1;
    const go = Math.min(step, dist);
    e.x += (dx / dist) * go;
    e.y += (dy / dist) * go;
  }
  return true;
}

/** Jede aktive Truppe schlägt bzw. schießt auf das Alien, das sie jagt – oder auf das nächste. */
function troopsAttack(state: GameState, b: BattleState, dt: number): void {
  const grid = gridOf(b);
  const flying = incoming(b);
  for (const unit of troops(state)) {
    const field = fieldOf(b, unit.id);
    const cd = (b.cooldowns[unit.id] ?? 0) - dt;
    if (!isActive(field) || cd > 0) {
      b.cooldowns[unit.id] = Math.max(0, cd);
      continue;
    }
    b.cooldowns[unit.id] = 0;
    const def = CLASSES[unit.classId];
    const range = def.range + skillBonus(state, unit.classId, 'rangeAdd');
    const ranged = def.range > MELEE_REACH;
    // Fernkämpfer lassen Aliens aus, die der Schaden in der Luft schon erledigt.
    const doomed = (e: Enemy) => ranged && e.hp <= (flying.get(e.id) ?? 0);
    let target = field.target === null ? undefined : grid.byId.get(field.target);
    if (
      !target ||
      target.hp <= 0 ||
      doomed(target) ||
      Math.hypot(target.x - field.x, target.y - field.y) > range
    )
      target = grid.nearest(field.x, field.y, range, (e) => (doomed(e) ? 1e6 : 0));
    if (!target || doomed(target)) continue;

    // Kritischer Treffer: doppelter Schaden.
    const crit = chance(state.rng, critChance(state, unit));
    const dmg = unitDamage(state, unit) * (crit ? 2 : 1);
    const splashShare = SPLASH_FACTOR * (1 + skillBonus(state, unit.classId, 'splashMult'));
    b.cooldowns[unit.id] = attackInterval(state, unit);
    if (ranged) {
      state.fx.push({
        kind: 'shot',
        x: target.x,
        y: target.y,
        color: def.color,
        unitId: unit.id,
        targetId: target.id,
        cls: unit.classId,
      });
      // Pfeil bzw. Zauber fliegt los; Schaden, Fläche und Krit-Effekt zählen beim Einschlag.
      fireShot(b, target, dmg, def.splash, splashShare, crit);
      flying.set(target.id, (flying.get(target.id) ?? 0) + dmg);
    } else {
      if (crit) state.fx.push({ kind: 'crit', x: target.x, y: target.y });
      sweepEnemy(state, target, dmg, false, true);
    }
    if (!state.battle) return;
  }
}
