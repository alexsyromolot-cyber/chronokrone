/**
 * Belagerung von allen Seiten (Umbau Dezember 2026).
 *
 * Gekämpft wird rund um die gebaute Stadt. Ein Feld der Burgkarte ist SIEGE.tile Einheiten breit,
 * der Bergfried steht bei (0, 0). Truppen kommen aus ihrem Ausbildungsgebäude und jagen frei.
 *
 * Dauer:   nachtdauer = min(nightMax, nightBase + nightPerSiege × Stufe) Sekunden bis Sonnenaufgang,
 *          eingeteilt in acht „Stunden“ (die früheren Wellen).
 * Menge:   Aus jedem früheren Alien werden H = hordeBase × hordeGrowth^Stufe kleinere (höchstens
 *          hordeMax). Jedes hat 1/H der Lebenspunkte, des Schadens und der Beute – die Kampfkraft
 *          hängt damit nicht an der Menge; härter wird es über powerPerSiege.
 *          Aliens in Stunde w = Grundmenge(w) × nachtdauer / massSeconds × H
 *          Beispiele: Stufe 1 ≈ 125, Stufe 5 ≈ 650, Stufe 9 ≈ 2.500, Stufe 12 ≈ 6.000.
 * Wegfegen: Schaden, den ein Ziel nicht mehr braucht, springt auf das nächste Alien im Umkreis
 *          spillRadius über (höchstens spillHops Sprünge). So bleibt auch ein starker Schlag gegen
 *          viele kleine Gegner voll wirksam.
 */
export const SIEGE = {
  tile: 40,
  nightBase: 75,
  nightPerSiege: 20.5,
  nightMax: 300,
  /** Nächte mit Elitegegner enden früher: Er kämpft nach Sonnenaufgang noch weiter. */
  eliteNightMax: 230,
  /** So lange dauerten die acht Wellen früher; längere Nächte bringen entsprechend mehr Aliens. */
  massSeconds: 80,
  hordeBase: 3,
  hordeGrowth: 1.26,
  hordeMax: 40,
  /**
   * Zusätzliche Härte je Stufe (LP und Schaden): × (1 + powerPerSiege × Stufe), LP nicht bei Elitegegnern. Truppen jagen jetzt
   * frei und teilen Schaden besser auf als an der alten Mauer – ohne das wären höhere Stufen zahm.
   */
  powerPerSiege: 0.5,
  /** Obergrenze gleichzeitig lebender Aliens (Rechenzeit); der Rest rückt nach. */
  maxAlive: 900,
  /** Abstand der Startlinie von der Stadtmauer. */
  spawnGap: 130,
  /** Laufen auf dem großen Feld gemächlicher als früher auf der Bahn. */
  alienSpeed: 0.62,
  /** Anteil der Aliens, die aus der Hauptrichtung der Stunde kommen, und ihre Streuung (rad). */
  mainShare: 0.45,
  mainSpread: 0.55,
  spillRadius: 40,
  spillHops: 14,
  /** „Hand des Königs“: Schlag an der Maus, bei gedrückter Taste alle strikeEvery Sekunden. */
  strikeRadius: 28,
  strikeEvery: 0.2,
  /** Lebenspunkte der Gebäude als Anteil der Mauer-LP. Fällt der Bergfried, ist die Nacht verloren. */
  keepShare: 0.6,
  buildingShare: 0.25,
  /** Ab diesem Abstand schlagen Aliens auf ein Gebäude ein. */
  buildingReach: 18,
  /** In dieser Stunde kommt der Elitegegner (das Mutterschiff im Finale erst in der letzten). */
  eliteHour: 4,
  /** Nach Sonnenaufgang (nur solange ein Elitegegner lebt) verdoppelt sich der Schaden so oft. */
  enrageDoubling: 20,
} as const;

/** Truppen auf der Jagd. LP-Formel siehe MELEE_FIELD in data/units.ts. */
export const HUNT = {
  speed: 62,
  /** Abstand, in dem Nahkampf stattfindet und Aliens festgehalten werden. */
  contact: 13,
  /** Festhalten: so viele frühere Aliens je Truppe, also × H kleine. */
  holdPerUnit: 2,
  /** Sekunden zwischen zwei Truppen, die aus demselben Tor treten. */
  stagger: 0.25,
  /** Gefallene kommen nach so vielen Sekunden wieder aus ihrem Gebäude – solange es steht. */
  respawn: 15,
  /** Fernkämpfer bleiben auf diesem Anteil ihrer Reichweite stehen. */
  keepDistance: 0.8,
  /** So oft (s) überlegt eine Truppe neu, wen sie jagt. */
  think: 0.4,
} as const;

/**
 * Schäden an Gebäuden: bleiben nach der Nacht. Ein beschädigtes Gebäude arbeitet langsamer:
 *   Leistung = 1 − damageSlowdown × Schaden   (nie 0, damit man sich immer wieder aufrappelt)
 * Reparatur = Ausbaukosten der jetzigen Stufe × repairShare × Schaden.
 */
export const DAMAGE = { damageSlowdown: 0.6, repairShare: 0.25 } as const;
