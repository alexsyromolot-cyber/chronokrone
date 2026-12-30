/**
 * Hinweise des Erzählers statt einer festen Zielanzeige (UI-Umbau, Etappe 6).
 *
 * Tut der Spieler im Dorf ca. eine Minute lang nichts Sinnvolles, schlägt der Erzähler in der
 * Sprechblase den nächsten sinnvollen Schritt vor. Die Reihenfolge der Prüfungen steht in
 * systems/hints.ts – von „kostet nichts“ (Skillpunkt) bis „geh kämpfen“.
 */
export const HINTS = {
  /** Sekunden ohne sinnvolle Aktion im Dorf, bis ein Hinweis kommt (Design-Säule: ≤ 60 s). */
  idleSeconds: 60,
} as const;

/**
 * Aktionen, die nicht als „etwas Sinnvolles getan“ zählen: reine Bedienung von Fenstern
 * und Spielereien, die den Fortschritt nicht voranbringen.
 */
export const HINT_NEUTRAL_ACTIONS = [
  'seeRoom',
  'dismissResult',
  'cancelCountdown',
  'clickEnemy',
  'strike',
  'catchDrone',
  'rollDice',
  'setThrottle',
] as const;
