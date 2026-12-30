# Chronokrone – Game Design

> Quelle: Masterprompt vom 26.11.2026 und das Design-Dokument „Game Design Document: Incremental Game“ (claude.ai). Diese Datei ist die verbindliche Fassung im Repo; Änderungen am Konzept werden hier nachgezogen.

## 1. Kurzfassung

Du bist König eines verschlafenen Mittelalterreichs, als hinter dem Wald ein Meteor einschlägt und technisch überlegene, alberne Aliens angreifen. In kurzen Abwehrschlachten wehrst du sie ab, baust zwischendurch deine Burg auf einem Raster aus und trainierst Truppen und Sammler mit eigenen Skilltrees. Aus Alien-Schrott baust du eine Zeitmaschine und springst in die nächste Epoche. Die Aliens sind dort stärker, aber auch deine Leute haben die Technik halb verstanden und benutzen sie mit Mittelalter-Logik.

- **Spielzeit:** 18–20 Stunden bis zum Finale (ein langes Wochenende), danach Zeitschleife als New Game+.
- **Erster Entwicklungssprung:** nach ca. 60 Minuten.
- **Plattform:** Browser (GitHub Pages), später Desktop-App (Electron) und ggf. Steam.

## 2. Design-Säulen

1. **Immer etwas zu tun.** Nächster sinnvoller Kauf nie mehr als 60 s entfernt, neue Mechanik spätestens alle 15–20 Minuten.
2. **Tiefe durch Einheiten.** Attribute, Klassen, Skilltrees, Spezialisierungen sind das Herz des Spiels.
3. **Prestige ist ein Fest, kein Verlust.** Jeder Sprung bringt neue Welt, Farben, Systeme und spürbar mehr Kraft.
4. **Alles erklärt.** Tooltips mit genauer Formel, sichtbare Engpässe.
5. **Albern, aber mit Biss.** Kaltes, düsteres Mittelalter, über das sich das Spiel selbst lustig macht.

**No-Gos:** Werbung, Pay-to-Win, Login-Zwang, Grind ohne Fortschritt, Spielstandverlust, unfaire Zufälle (seltene Drops haben eine Pity-Grenze).

## 3. Welt, Story und Ton

- **Spielerrolle:** Du spielst den König. Ein gelangweilter **Erzähler-Gott** kommentiert im Log, beschwert sich über das Balancing und weiß, dass er in einem Incremental steckt.
- **Auftakt:** Meteor schlägt ein, blecherne Wesen (Staubsauger × Tintenfisch) stehen vor der Mauer. Der König hat drei Bauern mit Mistgabeln. Die erste Schlacht ist nicht zu gewinnen.
- **Bogen jeder Epoche:** Normale Gegner droppen Kleinteile (Chips, Kabel, Schrauben), vier Elitegegner je ein Großteil der Zeitmaschine. Zusammenbauen erfordert genug Skilltree-Fortschritt.
- **Mittelalter-Logik:** gesegnete Laserschwerter, das „Rechenorakel“ wird mit Weihwasser gekühlt.
- **Erzählweise:** Tagebuch-Zeilen im Log, Ereignis-Fenster mit Entscheidungen, Oberfläche wandelt sich pro Epoche (Pergament → Messing → Neon).
- **Ende:** Die Aliens sind selbst Zeitreisende, ein paar Epochen voraus. Die Zeitschleife beginnt, mit Wissen, das du behalten darfst. Gefühl: „Das war großartig, und jetzt weiß ich, wie ich es besser mache.“

## 4. Kern-Loop

Zwei Takte: **Abwehrschlacht** (aktiv, 2–5 Min.) ↔ **Burg** (Basis, produziert immer weiter, auch während der Schlacht). Aktiv/Idle-Verhältnis 3 von 5.

- **Abwehrschlacht:** Alien-Wellen rollen auf die Mauer. Truppen kämpfen automatisch, der Spieler klickt und wirkt Zauber mit Abklingzeit. Ende, wenn die Mauer fällt oder die letzte Welle besiegt ist. Je weiter, desto mehr Beute (Gold, Alien-Schrott, XP, seltene Teile).
- **Burg:** Gebäude auf Raster platzieren, Sammler verteilen, craften, forschen, Skilltrees leveln.
- **Später automatisierbar:** Hofbefehle starten und wiederholen Schlachten selbst.

### Die ersten fünf Minuten

1. Kein Intro. Direkt in die erste Schlacht: drei Bauern gegen die erste Welle.
2. Nach ~60 s fällt die Mauer. Erzähler: „Das war zu erwarten.“
3. Die Burg erscheint (4×4, fast leer). Erstes Feld frei → erster Holzfäller.
4. Erster Skillpunkt in Mistgabel-Training; die zweite Schlacht dauert doppelt so lang.
5. Nach 5 Min.: drei Gebäude, zwei Einheiten, erster Alien-Chip im Bestiarium.

## 5. Einheiten

Jede Einheit hat vier Attribute, eine Klasse mit eigenem Skilltree und drei Ausrüstungsslots (Waffe, Rüstung, Talisman). Attribute wirken auf Kampf **und** Arbeit.

| Attribut | Im Kampf                        | Bei der Arbeit                    |
| -------- | ------------------------------- | --------------------------------- |
| Stärke   | Nahkampfschaden, Mauerreparatur | Holz und Stein pro Schlag         |
| Geschick | Fernkampf, kritische Treffer    | Tempo, Chance auf Doppelertrag    |
| Magie    | Zauberschaden, Schilde          | Forschung, Alchemie, Verzauberung |
| Ausdauer | Lebenspunkte                    | Arbeitszeit vor der Pause         |

### Klassen in Epoche 1

| Klasse       | Typ     | Schwerpunkt     | Spezialisierungen ab Level 10                       |
| ------------ | ------- | --------------- | --------------------------------------------------- |
| Ritter       | Truppe  | Stärke          | Bollwerk (tanken) oder Berserker (Schaden)          |
| Bogenschütze | Truppe  | Geschick        | Scharfschütze oder Salvenmeister                    |
| Hexenmeister | Truppe  | Magie           | Feuer oder Frost                                    |
| Holzfäller   | Sammler | Stärke          | Kahlschlag oder Förster (nachhaltig)                |
| Bergmann     | Sammler | Stärke/Ausdauer | Tiefbau oder Edelsteinsucher                        |
| Kräuterhexe  | Sammler | Magie           | Alchemistin oder Heilerin                           |
| Mönch        | Sammler | Magie/Geschick  | Gelehrter (Wissen) oder Schreiber (Automatisierung) |

Jede Epoche fügt 2–3 Klassen hinzu, oft Mischformen (Dampfritter, Techno-Hexe).

- **Level** durch XP aus Schlacht oder Arbeit, Meilensteine bei 10/25/50/100.
- **Skilltree** pro Klasse als Icon-Raster mit ~30 Knoten. Spezialisierung ist Entweder-Oder, änderbar nur beim Entwicklungssprung.
- **Synergien:** z. B. Kräuterhexe neben dem Ritter-Quartier heilt während der Schlacht; Mönch neben Bibliothek kopiert Schriftrollen; Ritter mit Alien-Rüstung bekommt Magieresistenz, aber Angst vor Wasser.

## 6. Ressourcen und Produktionsketten

Start mit drei Ressourcen (+ Alien-Schrott aus Drops), pro Epoche 2–3 neue. Alle Rohstoffe haben **Lagerlimits**, ausbaubar durch Lagergebäude.

| Ressource     | Rolle                                   | Woher                       | Ab          |
| ------------- | --------------------------------------- | --------------------------- | ----------- |
| Gold          | Hauptwährung für Bauen und Anwerben     | Schlachten, Steuern, Handel | Start       |
| Holz          | Grundrohstoff                           | Holzfäller                  | Start       |
| Stein         | Grundrohstoff                           | Steinbruch                  | Start       |
| Alien-Schrott | Kleinteile für Technik und Zeitmaschine | Gegner-Drops                | Start       |
| Wissen        | Forschung und Skilltrees                | Kloster, Mönche             | ca. 10 Min. |
| Eisen         | Ausrüstung                              | Mine, Schmelze              | ca. 20 Min. |
| Zeitsplitter  | Prestige-Währung                        | Entwicklungssprung          | Prestige 1  |

**Ketten (lang, 4 von 5):**

- Holz → Bretter → Palisaden → Mauerausbau
- Erz → Eisen → Stahl → Ritterrüstung
- Kräuter → Tränke → Zaubertinte → Schriftrollen für Zauber
- Alien-Schrott → Chips sortieren → Rechenorakel → Zeitmaschinenteil

Jede Kette zeigt im Tooltip ihren **Engpass**: welches Glied bremst und um wie viel.

## 7. Burg: Raster, Gebäude, Synergien

- Raster wächst von **4×4** auf **~12×12** pro Epoche; jede Epoche hat eine eigene Karte.
- **Gelände:** Wald, Fels, Bach – Boni für passende Gebäude.
- **Kostenkurven:** Grundgebäude sanft (Faktor ~1,07), Spezialgebäude steil (1,3–1,5).
- **Nachbarschaftsboni:** Sägewerk neben Holzfäller +15 %, Schmiede neben Mine +20 %, Taverne hebt die Moral angrenzender Sammler.
- **Spezialisierung ab Level 25** (z. B. Waffen- oder Rüstungsschmiede).
- **Meilensteine** bei Level 10/25/50/100 verdoppeln die Produktion (mit Bildschirm-Shake).
- Neue UI-Bereiche (Markt, Bibliothek, Werkstatt) erscheinen erst, wenn das passende Gebäude steht.

## 8. Fortschrittssysteme

| System             | Währung                        | Was es tut                                        | Reset beim Sprung                           |
| ------------------ | ------------------------------ | ------------------------------------------------- | ------------------------------------------- |
| Klassen-Skilltrees | Skillpunkte pro Level          | Werte und Fähigkeiten einer Klasse                | Ja, Punkte kommen als Umskill-Tokens zurück |
| Königs-Talente     | Talentpunkte aus Meilensteinen | Globale Perks („+10 % Lager“)                     | Teilweise                                   |
| Forschung          | Wissen                         | Schaltet Gebäude, Ketten, Zauber, Mechaniken frei | Nein                                        |

Build-Entscheidungen mittel (3/5): Die meisten Knoten sind kaufbar, aber jede Spezialisierung und jeder dritte Talentknoten verlangt ein Entweder-Oder.

**Zauber** (aktive Seite der Schlacht, mit Abklingzeit): Start mit Steinregen, Segen der Mauer, Rufen der Bauern. Später Tech-Twists wie der gesegnete EMP.

## 9. Prestige-Schichten

1. **Schlacht** (Minuten): kleiner Lauf mit Beute.
2. **Entwicklungssprung** (Stunden): Zeitmaschine bauen, Epoche wechseln, Zeitsplitter kassieren.
3. **Chronik** (dauerhaft): Zeitsplitter kaufen permanente Multiplikatoren und Startvorteile in einem eigenen Baum; unendlich skalierende Upgrades.
4. **Zeitschleife** (nach dem Finale): NG+ mit Schleifen-Siegeln, jede Schleife ändert die Regeln leicht (andere Startklasse, gespiegelte Karte, neue Alien-Eigenschaften).
5. **Fluch-Siegel** (optional): Modifikatoren für mehr Ertrag, bis zu fünf kombinierbar, mit eigenen Bestzeiten.

**Reset mittel (3/5):** Gebäude und Einheitenlevel zurück; Forschung, Sammlungen, Achievements und Zeitsplitter bleiben.

## 10. Epochen

| #   | Epoche                | Zieldauer | Neue Mechanik                                    | Neue Sammlung      | Stimmung                       |
| --- | --------------------- | --------- | ------------------------------------------------ | ------------------ | ------------------------------ |
| 1   | Finsteres Mittelalter | ~1 h      | Grundspiel                                       | Bestiarium/Lexikon | Fackellicht, Holz, Schnee      |
| 2   | Dampf & Zahnrad       | ~2 h      | Handel mit schwankenden Preisen, Hofbefehle voll | Begleiter          | Messing, Kupfer, Nebel         |
| 3   | Elektro-Lehnswesen    | ~3,5 h    | Stromnetz auf dem Raster, Energie                | Karten             | warmes Glühbirnenlicht         |
| 4   | Atomare Kreuzzüge     | ~5 h      | Reaktor-Risiko, Katastrophen mit Entscheidung    | Relikte            | Gelbgrün, Bunker, Wüste        |
| 5   | Sternenorden          | ~7 h      | Raumschiff-Raster, Mutterschiff-Finale           | Komplettierung     | Weltraum, Neon, Kirchenfenster |

Jede Epoche endet mit vier Elitegegnern (je ein Zeitmaschinenteil). **Der erste Sprung ist besonders:** Zeitmaschine aus Holz, Seilen und einem Alien-Chip, eigene Animation, neue Epoche startet sichtbar stärker.

## 11. Hofbefehle (programmierbare Automatisierung)

Wenn-dann-Regeln, die ein Schreiber-Mönch abarbeitet – als klickbarer Baukasten, keine Tipp-Sprache. Mit Ausführungs-Log.

Beispiele: `WENN Holz > 90 % Lager DANN baue Lagerhaus` · `WENN Zeitsplitter-Ertrag > 2 × letzter Sprung DANN melde „Bereit zum Sprung“`

| Stufe | Ab            | Umfang                                           |
| ----- | ------------- | ------------------------------------------------ |
| 1     | Ende Epoche 1 | 2 Regeln, eine Bedingung, feste Aktionen         |
| 2     | Epoche 2      | 6 Regeln, UND/ODER, Prioritäten                  |
| 3     | Epoche 3      | Variablen und Zähler, Kauf-Strategien            |
| 4     | Epoche 4+     | unbegrenzt, Vorlagen speichern, als Text teilbar |

## 12. Sammeln, Achievements, Ereignisse

- **Sammlungen** (pro Epoche neu): Bestiarium (Steckbrief, Schwächen, Erzähler-Kommentar; Bonus +Schaden gegen den Typ), Begleiter (Kampfgans, Roboterkatze), Karten (drei Slots vor der Schlacht), Relikte (Regelbrecher). Jeder Eintrag kleiner Dauerbonus, vollständiges Kapitel großer Bonus.
- **Achievements:** ~120 à +1 % auf alles, einige geheim. Dazu Statistik-Seite und Fortschritts-Zeitstrahl.
- **Ereignisse:** Katastrophen mit Entscheidung (Stallfeuer: löschen, brennen lassen, beten), fahrende Händler, Alien-Überläufer, Wetter und Jahreszeiten mit Produktionseffekten.
- **Minispiele:** Reaktions-Events (Drohne anklicken), faires Würfelspiel in der Taverne mit sichtbaren Chancen, nie um wichtige Ressourcen.
- **Glücksschutz:** Pity-Grenze für seltene Drops.

## 13. Offline und Rückkehr

Keine Offline-Produktion. Stattdessen Rückblick „Während du weg warst …“ als Zeitraffer der letzten Sitzung und ein **Ausgeruht-Bonus** (z. B. doppelte XP für einige Minuten).

## 14. Präsentation

- **Grafik:** moderne Pixelart (Figuren ~32×32, Integer-Skalierung), flüssige Animation, weiche Kamera, Partikel, Licht. Klassen an Silhouette und Farbe unterscheidbar. Grundton hell und warm, Düsternis über Kontrast (kalte Nacht draußen, warmes Licht drinnen). Palette wechselt pro Epoche.
- **Grafikquelle:** zunächst im Code aus Paletten erzeugt oder CC0-Pakete (Lizenz in `ASSETS.md`); Pipeline für spätere eigene Aseprite-Dateien.
- **Layout wächst:** am Anfang nur die Schlacht, neue Bereiche mit kleinem Einführungsmoment.
- **Juice 4/5:** aufsteigende Zahlen, Shake bei Meilensteinen, Fortschrittsbalken überall, Tooltips mit Formeln. Alles über „Bewegung reduzieren“ abschaltbar.
- **Komfort:** Schriftgröße einstellbar, Tastaturkürzel, Deutsch/Englisch (alle Texte in Sprachdateien).
- **Sound:** Chiptune pro Epoche, viele Effekte (4/5), Musik/Effekte getrennt regelbar, stumm im Hintergrund-Tab. Erzeugt per Web Audio (ZzFX/ZzFXM).
- **Zahlen:** Suffixe K, M, B, T, dann aa, ab …; Werte weit über 1e308.

## 15. Tempo und Balancing

Tempo mittel (3/5), ausgelegt auf lange Sitzungen mit unregelmäßigen Pausen.

| Kennzahl                       | Ziel                  |
| ------------------------------ | --------------------- |
| Zeit bis zum nächsten Kauf     | < 60 s                |
| Neue Mechanik / neuer Bereich  | mind. alle 15–20 Min. |
| Erster Entwicklungssprung      | ~60 Min.              |
| Zweiter Durchlauf einer Epoche | ~50 % der ersten Zeit |
| Gesamtzeit bis zum Finale      | 18–20 h               |

Alle Kosten, Faktoren, Drop-Raten und Zeiten in `src/data/`. Werkzeuge: Zeitbeschleuniger 1×–100×, „1 Stunde vorspulen“, Debug-Konsole, `npm run simulate` mit Progressionskurve.

## 16. Technik

| Bereich      | Entscheidung                                               | Warum                                  |
| ------------ | ---------------------------------------------------------- | -------------------------------------- |
| Sprache      | TypeScript (strict)                                        | lesbar, fängt Fehler früh, ähnelt Java |
| Build        | Vite                                                       | schnell, einfach                       |
| Darstellung  | PixiJS für Schlacht/Burg, HTML/CSS (ggf. Preact) für Menüs | flüssige Pixelart, lesbare Menüs       |
| Große Zahlen | break_eternity.js                                          | weit über 1e308                        |
| Sound        | Web Audio, im Code erzeugt                                 | keine Lizenzfragen                     |
| Tests        | Vitest + Playwright                                        | Formeln/Migrationen + Smoke-Test       |
| Hosting      | GitHub Pages per GitHub Actions                            | kostenlos, ein Link für Freunde        |
| Desktop      | Electron (ab Meilenstein 8), Steam via steamworks.js       | bewährter Weg                          |

- **Game-Loop:** fester Logik-Tick 20/s mit Delta-Zeit, getrennt vom Rendern; Logik deterministisch und ohne DOM testbar.
- **Speichern:** Autosave (5–120 s einstellbar), rollierende Backups (letzte 5), Speicherversion + Migrationen mit Tests, Backup vor jeder Migration, Export/Import als Text. Storage-Schicht abstrahiert (später Dateien in der Desktop-App).

## 17. Teilen und Endgame

- **Version 1:** Link zum Spiel + Run-Karte (Spitzname, höchste Zahl, schnellster Sprung, Challenge-Zeiten) als Bild oder Code. Ohne Konto, ohne Server.
- **Später:** Online-Bestenliste über kleines Backend, Plausibilitätsprüfung statt Konto (Schummelschutz 3/5).
- **Endgame:** echtes Ende mit Abspann (Sieg über das Mutterschiff), dann Zeitschleife, unendliche Chronik-Upgrades, Fluch-Siegel mit Bestzeiten. Datenformat DLC-fähig (neue Epochen, Klassen, Ereignisse).

## 18. Meilensteine

1. **Grundgerüst:** Repo, Vite + TS, Lint/Format, Vitest, Playwright, Pages-Action, `CLAUDE.md`, `docs/design.md`.
2. **Vertical Slice Epoche 1 (~15 Min.):** erste Schlacht, Burg 4×4, drei Gebäude, zwei Klassen, Speichern, Debug-Panel → Feedback abwarten.
3. **Epoche 1 komplett:** alle Klassen, Ketten, Skilltrees, Forschung, Zauber, Bestiarium, vier Elitegegner, Zeitmaschine.
4. **Erster Entwicklungssprung:** Chronik, Zeitsplitter, Umskill-Tokens, Epoche 2 als Gerüst, Simulation auf ~60 Min. kalibriert.
5. **Hofbefehle, Ereignisse, Achievements, Statistik, Rückblick + Ausgeruht-Bonus.**
6. **Grafik, Animation, Sound auf Endniveau, Einstellungen, Zweisprachigkeit.**
7. **Epochen 2–5, Finale, Zeitschleife, Fluch-Siegel.**
8. **Desktop-App (Electron), Run-Karte zum Teilen.**
9. **Später, nur nach Absprache:** Online-Bestenliste, Steam, DLC.

## 19. Entscheidungen

Geklärt am 27.11.2026:

| Thema                | Entscheidung                                                                                                          |
| -------------------- | --------------------------------------------------------------------------------------------------------------------- |
| Titel                | **Chronokrone** (Deutsch) / **Chronocrown** (Englisch)                                                                |
| Epochen-Reihe        | wie in Abschnitt 10: Mittelalter → Dampf & Zahnrad → Elektro-Lehnswesen → Atomare Kreuzzüge → Sternenorden            |
| Grafikquelle         | Sprites im Code aus Paletten erzeugt; Pipeline bleibt offen für eigene Aseprite-Dateien                               |
| Erste Schlacht       | absichtlich nicht gewinnbar, Mauer fällt nach ~60 s                                                                   |
| Spielerrolle         | König; ein gelangweilter Erzähler-Gott kommentiert und bricht die vierte Wand                                         |
| Offline-Fortschritt  | keiner; stattdessen Rückblick und Ausgeruht-Bonus                                                                     |
| Repository / Hosting | öffentliches Repo `alexsyromolot-cyber/chronokrone`, GitHub Pages: https://alexsyromolot-cyber.github.io/chronokrone/ |

Technische Umsetzungsentscheidungen aus Meilenstein 3 und 4 (vorläufig, Spieldesign wird noch überarbeitet):

| Thema              | Umsetzung                                                                                                      |
| ------------------ | -------------------------------------------------------------------------------------------------------------- |
| Burgkarte          | 8×8 je Epoche, startet als 4×4 in der Mitte, Landvermessung I/II erweitert auf 6×6 / 8×8                       |
| Skilltrees         | 12 Knoten je Klasse (statt ~30) – 6 allgemeine, je 3 pro Spezialisierungsweg; Ausbau auf ~30 bei Bedarf        |
| Ausrüstung         | Stufe je Klasse und Slot (bis 30); Waffen wirken multiplikativ (×1,2 Schaden bzw. ×1,15 Produktion je Stufe)   |
| Zauber             | Angriffszauber skalieren mit der Truppen-Kampfkraft, nicht mit Gegner-LP (sonst wird jede Stufe gleich leicht) |
| Elitegegner        | Letzter Gegner der Belagerungsstufen 3, 6, 9, 12; je ein Zeitmaschinenteil                                     |
| Schlachtdauer      | „Wut“: nach 150 s verdoppelt sich der Mauerschaden alle 20 s                                                   |
| Zeitmaschine       | 4 Teile + Rechenorakel + Chronologie + 40 Skill-Stufen                                                         |
| Entwicklungssprung | Splitter = 10 × Epoche + 3 × Belagerungsstufe + 1 je 5 Skill-Stufen; Skills kommen als Umskill-Tokens zurück   |
| Chronik            | 10 Knoten, zwei davon unbegrenzt (+25 % Produktion / Schaden je Rang)                                          |
| Epoche 2 (Gerüst)  | eigene Karte und Palette, Gegner-LP ×6, Beute ×5; eigene Mechaniken folgen in M5/M7                            |
| Kalibrierung (Bot) | Epoche 1 ~56 Min., Epoche 2 ~2:16 h (mit Ereignissen, Drohnen und Erfolgen)                                    |
| Hofbefehle         | Stufe 1 ab 2 Zeitmaschinenteilen (2 Regeln), Stufe 2 ab Epoche 2 (6 Regeln, UND/ODER, Reihenfolge)             |
| Ereignisse         | alle 4–6 Min., 6 Arten, 60 s Bedenkzeit; Stallfeuer kostet ein Level statt eines ganzen Gebäudes               |
| Jahreszeiten       | wechseln alle 8 Min. mit Produktionseffekten                                                                   |
| Minispiele         | Alien-Drohne (10 % der letzten Schlachtbeute), faires Würfelspiel in der Taverne (max. 10 % des Golds)         |
| Erfolge            | 134 (davon 6 geheim), je ×1,01 auf Produktion und Schaden                                                      |
| Rückblick          | ab 5 Min. Pause; Ausgeruht = 5 Min. doppelte XP je Stunde Abwesenheit (2–15 Min.)                              |

Warum Waffen multiplikativ? Gegner wachsen je Belagerungsstufe ×1,75. Mit nur additiven Boni wuchs die
Kampfkraft linear, die Wirtschaft lief über (Hunderttausende Holz), und der Bot verlor 24 Schlachten in Folge
am letzten Elitegegner. Mit multiplikativen Waffen fließt die Wirtschaft wieder in Kampfkraft.

### M7a – Epoche 2 „Dampf & Zahnrad“

- Neue Rohstoffe Kohle und Zahnräder, neue Gebäude Kohlegrube, Zahnradwerk, Markt, Dampfgießerei (Forschung nur ab Epoche 2 sichtbar).
- Neue Klassen: Heizer (Sammler, Hauptattribut Ausdauer) und Dampfritter (Reichweite 60, Flächenschaden).
- Markt: Preise schwanken alle 10 s (±12 %, Zug zum Grundpreis), Spanne 10 % minus 1 % je Level (min. 2 %), damit Hin-und-her-Handel kein Gelddrucken ist.
- Sammlung „Begleiter“: 8 Tiere, je Sieg 35 % Fundchance, Glücksschutz nach 3 Siegen, bleiben bei jedem Sprung; volle Sammlung +10 % auf alles.
- Bot-Ergebnis: Epoche 2 dauert 69 Min. (vorher 2:16 h), keine Wartezeit über 60 s.
- Offen: Heizer und Dampfritter haben erst 6 Skillknoten ohne Spezialisierung.

### M7b – Epoche 3 „Elektro-Lehnswesen“

- Neue Rohstoffe Kupfer und Draht; Gebäude Kupfermine, Drahtzieherei, Kraftwerk, Strommast, Teslaturm. Klassen Leitungsknecht (Sammler, Geschick) und Blitzlanzer (Reichweite 140, großer Flächenschaden).
- **Stromnetz:** Kraftwerke verbrennen Kohle (0,5/s je Level) und liefern 3 Strom je Level × Meilenstein. Masten leiten weiter, wenn sie an ein Kraftwerk oder verbundenen Mast grenzen. Angrenzende Gebäude hängen am Netz, brauchen 1 Strom je Level und bekommen ×(1 + 100 % × Versorgung) auf Produktion bzw. Rezepte. Masten haben Höchstlevel 1.
- **Karten:** 10 Karten, 3 Slots, nur zwischen Schlachten wechselbar. Einige Karten haben Nachteile (Glaskanone: +60 % Schaden, −30 % Mauer). 30 % Fundchance je Sieg, Glücksschutz nach 4 Siegen, bleiben bei jedem Sprung; volle Sammlung +10 % Schaden und Beute.
- Gegner-LP ×140, Beute ×56: gleiches Verhältnis wie Epoche 2 (2,5). Mit ×400 kam der Bot nicht am letzten Elitegegner vorbei; ×160 gab in M7c Wartezeiten bis 112 s kurz vor Schluss.
- Bot-Ergebnis: Epoche 3 dauert 2:31 h.

### M7c – Epoche 4 „Atomare Kreuzzüge“

- Neue Rohstoffe Uran und Brennstäbe; Gebäude Uranmine, Brennstabwerk (2 Uran → 1 Stab), Reaktor (höchstens einer), Kühlturm, Kreuzzugsbunker. Klassen Uransucher (Sammler, Ausdauer) und Strahlenpaladin (Truppe, Stärke, Reichweite 70, Flächenschaden).
- **Reaktor-Risiko:** Der Spieler wählt die Leistung (aus, halb, voll, Überlast 150 %). Bonus auf ALLE Gebäude = 15 % × Level × Leistung, Verbrauch 0,04 Stäbe/s × Level × Leistung. Hitze/s = 0,004 × Level × Leistung² − 0,006 × Kühlturm-Level. Weil die Hitze quadratisch wächst, der Bonus nur linear, ist Überlast ein Wagnis. Warnung ab 80 %.
- **Kernschmelze (Katastrophe mit Entscheidung):** Bei 100 % Hitze fährt der Reaktor herunter (Leistung 0, Hitze 40 %). Dann: Evakuieren (Reaktor verliert die Hälfte seiner Level), Eindämmen (25 % des Golds) oder Beten (10 % Wunder, sonst Level 1). Dazu das Ereignis „Strahlender Sandsturm“ ab Epoche 4.
- **Relikte (Regelbrecher):** 8 Relikte, wirken sofort und für immer: Bleischürze (−35 % Hitze), Gesprungene Sanduhr (Wut 60 s später), Goldene Waage (keine Marktspanne), Glücksisotop (alle Pity-Grenzen halbiert), Zwillingsschlag (Klick trifft auch den nächsten Gegner mit 50 %), Spiegelschild (Gegner an der Mauer erleiden pro Sekunde 50 % eines Truppen-Treffers, seit M7d), Brennender Kelch (Kernschmelze wird zum Produktionsrausch ×2 für 60 s), Schatzkarte (Drohne doppelt so oft). 25 % Fundchance je Sieg, Glücksschutz nach 5 Siegen; volle Sammlung +15 % Produktion und Schaden.
- Gegner-LP ×3200, Beute ×1280 (Verhältnis 2,5). Bot-Ergebnis: Epoche 4 dauert 3:44 h; kurz vor dem letzten Elitegegner einzelne Wartezeiten von 64–92 s (Raster voll, alles teuer). Der Bot fährt den Reaktor vorsichtig und erlebt keine Kernschmelze.

### M7d – Epoche 5 „Sternenorden“ und Finale

Alex' Vorgabe (27.11.2026): „bau einmal komplett alles zu Ende und dann teste ich und wir passen vieles an“. Die folgenden Designentscheidungen sind deshalb ohne Rückfrage getroffen und ausdrücklich zum Anpassen gedacht.

- Neue Rohstoffe Sternenstaub und Sternenglas; Gebäude Hüllensegment, Sternenstaub-Kollektor (Bonus auf Bach-Feldern = Nebelströme), Buntglashütte (3 Staub → 1 Glas), Neon-Rosette, Ordenshangar. Klassen Sternenpilger (Sammler, Magie) und Leere-Templer (Truppe, Magie, Reichweite 90, Flächenschaden).
- **Raumschiff-Raster:** Ab Epoche 5 arbeitet ein Modul nur, wenn eine lückenlose Kette bebauter Felder es mit der Brücke (Bergfried) verbindet. Abgetrennte Module „treiben im All“ (rot markiert, produzieren nichts). Hüllensegmente sind billige Verbindungsstücke ohne Ausbau.
- **Neon-Rosetten (Kirchenfenster):** +6 % je Level für jedes verbundene Modul in derselben Zeile oder Spalte (Licht fällt durchs Schiff). Platzierungsrätsel statt reiner Zahl.
- **Sammlung „Komplettierung“:** Durchschnitt aller Sammlungen (Erfolge, Bestiarium, Begleiter, Karten, Relikte, Chronik-Knoten); Anteil × 50 % als Bonus auf Produktion und Schaden, wirksam ab Epoche 5 und in jeder Zeitschleife.
- Ereignis „Meteorschauer“ ab Epoche 5: Schilde hoch (10 % Gold) oder Einsammeln (halbes Sternenstaub-Lager, ein zufälliges Modul verliert 1 Level).
- **Mutterschiff-Finale:** In der letzten Epoche führt die fertige Zeitmaschine nicht weiter, sondern zur Finalschlacht (fest auf der Stufe des letzten Elitegegners, 8 Wellen). In der letzten Welle kommt das Mutterschiff (dreifach groß, Endgegner); bei 66 % und 33 % LP ruft es je 4 Begleiter. Sieg → Abspann (Geschichte, Zahlen, Epochenzeiten, Mitwirkende). Das Mutterschiff lässt sich danach erneut herausfordern.
- Gegner-LP ×20 000, Beute ×8 000 (Verhältnis 2,5); Forschung der Epoche 12 000–30 000 Wissen, damit die neuen Gebäude früh kommen.
- **Spiegelschild repariert:** Er zog Gegnern an der Mauer 2 % ihrer maximalen LP pro Sekunde ab. Prozentschaden ignoriert jede Gegnerstärke und besiegte sogar das Mutterschiff; je nach Fundzeitpunkt dauerte Epoche 4 nur 60 statt über 200 Minuten. Jetzt: 50 % eines durchschnittlichen Truppen-Treffers pro Sekunde.
- Simulation: `--save-at <Epoche> <Datei>` und `--load <Datei>` für Speicherpunkte; Epoche 5 lässt sich so einzeln abstimmen. Die Ergebnisse streuen stark zwischen Seeds.

### M7e – Zeitschleife und Fluch-Siegel

Ebenfalls ohne Rückfrage entschieden (siehe M7d), zum Anpassen gedacht.

- **Zeitschleife:** Nach dem Sieg über das Mutterschiff startet ein Knopf (auch im Abspann) die nächste Schleife: zurück in Epoche 1. Bleibt: Chronik, Zeitsplitter, alle Sammlungen, Erfolge, Hofbefehle, Statistik. Zurück: zusätzlich zur normalen Epochen-Rücksetzung auch Forschung und Zauber, sonst wäre Epoche 1 ein Spaziergang.
- **Schleifen-Siegel:** Jede abgeschlossene Schleife gibt 1 Siegel (+0,5 je aktivem Fluch). Jedes Siegel: +25 % Produktion und Schaden, für immer. Dazu Zeitsplitter wie bei einem Sprung (+25 % je Fluch).
- **Schleifenregeln** (reihum, „jede Schleife ändert die Regeln leicht“): 1 Spiegelwelt (Karten gespiegelt), 2 Flinke Aliens (+25 % Tempo, +20 % Gold), 3 Andere Startaufstellung (Ritter, Bogenschützin, Bauer), 4 Gepanzerte Aliens (+20 % Nahkampf-Panzer), dann von vorn.
- **Fluch-Siegel:** Vor dem Start einer Schleife frei kombinierbar (bis zu 5): Mürbe Mauern (Mauer 50 %), Zähe Aliens (×2 LP), Lahmer Finger (Klick 25 %), Magere Jahre (Produktion 70 %), Kurze Lunte (Wut 60 s früher). Bestzeiten bis zum Mutterschiff werden je Fluch-Kombination gespeichert.

### M8 – Desktop-App und Run-Karte

- **Desktop-App (Electron):** lädt den Vite-Build mit relativen Pfaden; Spielstände als Dateien im Benutzerordner (`%APPDATA%/chronokrone/saves`), atomar geschrieben (Temp-Datei, dann umbenennen). Renderer ohne Node-Zugriff (contextIsolation, sandbox), nur drei Speicherfunktionen über die Preload-Brücke. `npm run desktop:pack` baut eine portable Windows-.exe (unsigniert). Steam-Anbindung bleibt M9 (nur nach Absprache).
- **Run-Karte:** Spitzname, höchste Zahl (insgesamt verdientes Gold), schnellster Sprung, Fortschritt, Challenge-Zeiten je Fluch-Kombination. Als PNG (Canvas) oder als Code `CK1.…` (Base64-JSON); fremde Codes lassen sich ansehen und werden beim Einlesen Feld für Feld geprüft.

## 20. Offene Fragen

Keine. (Die Balancing-Frage aus M3 – zähe Phase vor dem letzten Elitegegner – ist mit den multiplikativen Waffen gelöst.)

## 21. UI-Umbau

Auftrag: `docs/masterprompt-ui-umbau.md` (Mockup in `docs/ui-mockup/`). Ziel: Das Spiel soll sich wie ein Indie-Game anfühlen – getrennte Szenen, flüssige Übergänge, moderne Pixelart, aufgeräumte Oberfläche. Logik und Balancing bleiben, soweit der Auftrag nichts anderes sagt.

### Etappe 1 – Szenen-Gerüst

- **Zwei Phasen statt einer Seite** (`systems/scene.ts`): Kampfphase = eine Schlacht läuft oder ihr Ergebnisfenster ist offen; sonst Dorfphase. Im Dorf läuft nie eine Schlacht, die Produktion läuft immer.
- **Ergebnisfenster** nach jeder Schlacht (Sieg/Niederlage/Rückzug, Beute, Erfahrung, neue Bestiarium-Einträge, Zeitmaschinenteil). Erst „Ins Dorf zurückkehren“ (Aktion `dismissResult`) wechselt die Phase; vorher lässt sich keine neue Schlacht starten.
- **Ereignis-Pause:** Ereignisse mit Entscheidung halten den Logik-Tick an, bis gewählt ist (Fenster in der Mitte, „Spiel pausiert“). Die 60-Sekunden-Bedenkzeit ist weg. Ereignisse mit nur einer Antwort (Regen, gute Ernte) wirken sofort.
- **Hofbefehl „Schlacht starten“** führt keine Schlacht mehr im Hintergrund, sondern startet im Dorf einen sichtbaren Countdown (10 s, Karte unten rechts mit „Abbrechen“). Danach öffnet sich das Tor. Die Bedingung „keine Schlacht“ gilt während eines Countdowns oder offenen Ergebnisses nicht.
- **Räume** (`data/rooms.ts`, `systems/rooms.ts`): Bauplatz, Kaserne, Übungsplatz, Bibliothek, Werkstatt, Thronsaal, Markt, Schatzkammer, Chronik-Turm, Archiv. Freischaltung über die bisherigen Bedingungen; gesperrte Räume zeigen ein Schloss mit Hinweis, wann sie kommen. Die Panels sind vorerst in alter Optik umgezogen. Karten legt man über „Karten“ neben „Zur Mauer“.
- **Ressourcenleiste** zeigt nur, was in der Phase bzw. im Raum zählt (Kampf: Gold und Alien-Schrott; Raum-Listen aus den Kostendaten abgeleitet).
- **Erzähler** unten links mit Sprechblase (neueste Zeile); Klick öffnet den Verlauf. **Meldungen** als Karten oben rechts.
- **Übergänge:** Tor schließt und öffnet sich (1,3 s), Räume blenden kurz über (0,25 s); mit „Bewegung reduzieren“ ein harter Schnitt.
- Bot schließt das Ergebnisfenster sofort; Simulation: erster Sprung weiterhin nach ca. 56 Min., keine Wartezeit über 60 s. Alte Spielstände laden (neues Feld `scene` über Standardwerte, mit Test).

### Etappe 2 – Grafik-Pipeline und Schlachtfeld

- `npm run sprites` erzeugt alle Grafiken deterministisch aus Code (`scripts/sprites/`): 32×32-Figuren der acht Epoche-1-Klassen mit Idle, Laufen, Angriff und Treffer; die Epoche-1-Aliens samt Elitegegnern (Schweben/Laufen, Treffer-Blitz); die Kulisse in Ebenen (Himmel, Berge, Wald, Boden mit Meteorkrater, Turm und Mauer). Licht von oben links, Farbrampen mit kühlen Schatten, farbige Umrisse.
- Ablage in `src/assets/` statt `public/`: Vite bindet die Bilder ein, die Desktop-App lädt sie ohne `fetch`.
- Schlachtfeld intern 640×360, Logik bleibt 320×180 (Klicks, Effekte, Tests unverändert). Epochen 2–5 zeigen vorerst die alte Grafik.
- **Kampf-Overlay** (Alex' Wunsch: einfach, mittelalterlich, mit Zeitreise-Aspekt, kein generisches Overlay): Holztafeln mit Eisenbeschlag und Messing-Zahnrädern, Pergamentband als Titel. Wellen als acht Zahnräder wie Stundenmarken, Mauer als Steinquader-Balken, Sanduhr bis zur Wut (danach rot), Beutel für die Beute, Rückzug als Holzschild. Truppen als Porträts in Taschenuhr-Medaillons mit römischen Levelzahlen und Messing-Erfahrungsbalken.
- **Kopfleiste und Meldungen im gleichen Stil** (Alex, 27.11.): Spieltitel ausgeblendet (bleibt im Tab), Epoche und Jahreszeit auf Pergamentband, Währungen mit eigenen Pixel-Icons auf einer Holzleiste (Name im Tooltip), Speichern/Sprache/Einstellungen/Vollbild als Holzknöpfe mit Symbol, Meldungen und Erzähler-Blase als Pergamentzettel, Erfolge mit Wachssiegel. „Zur Mauer“ als Holzschild, Reiterleiste auf Holz mit Messingrahmen für den offenen Raum.
- **Mehr Effekte:** Treffer-Blitz als eigenes Bild, Schatten unter den Aliens, goldene Funken beim Level-Up, pulsierende Kraterglut, Münzen fliegen bei jedem Abschuss im Bogen in die Währungsleiste (Pool, „Bewegung reduzieren“ schaltet sie ab).
- Vergleichsbilder in `docs/ui-vergleich/`.

### Etappe 3 – Isometrischer Bauplatz

- Logik unverändert (quadratisches Raster mit Nachbarschaft), nur die Darstellung ist isometrisch: Rauten 64×32 mit Seitenkante, ganzzahlig doppelt vergrößert (`zoom: 2`). Grafiken aus `npm run sprites` (`scripts/sprites/iso.mjs`): Gelände (Wiese, Wald mit Tannen, Fels, Bach; gerodet/ungerodet/Nebel), alle 17 Epoche-1-Gebäude mit Höhe, leuchtenden Fenstern und drei Ausbaustufen (ab Meilenstein 10 Fahne, ab 25 Goldbeschlag). Gebäude späterer Epochen: neutrales Haus mit ihrem alten Symbol, bis sie eigene Looks bekommen.
- Auf dem Raster: Produktion je Gebäude mit Ressourcen-Icon, Level-Plakette aus Messing, Engpässe rot mit pulsierendem „!“, gestrichelte Bonus-Linien mit Wert vom gewählten Gebäude zu seinen Nachbarn, kleine Sammler, die auf ihrem Feld hin- und herlaufen. Stromnetz-, Schiffs- und Rosetten-Markierungen der späteren Epochen als Leuchten.
- Seitenleiste: Name, Level, Beschreibung, Produktion mit Formel, Rezept und Engpass, Boni-Liste (Gelände, Nachbarn, Arbeiter, Skills, Taverne, Meilensteine), Meilenstein-Balken, Arbeiter, Ausbauen mit Kosten.
- **Bau-Modus:** Katalog am unteren Rand. Ist ein Gebäude gewählt, zeigt jedes freie Feld, welchen Bonus es dort bekäme (`placementPreview` in `systems/castle.ts`, getestet): grün mit Wert, grau ohne, rot „⚠“ wenn es ab Epoche 5 im All triebe. Klick aufs Feld baut, Esc beendet den Modus.
- **Schliff nach Alex' Rückmeldung** („nicht so kleinlich, Grafik aufpolieren, weniger Text, kleine Icons“): Das Raster zeigt nur den erschlossenen Bereich plus einen Ring Nebel und zoomt dafür ganzzahlig 2×–4× je nach Platz. Produktionszahlen nur noch am gewählten Gebäude (Schalter „Zahlen“ für alle). Dachziegel, Steinsockel, Wiesen-Varianten mit Blumen, klare Feldkanten, weiche Schatten. Seitenleiste als Holztafel-Karte: Iso-Bild, Name, Level-Plakette, große Ertragszeile, Boni als Icon-Chips (Gelände, Nachbarn, Arbeiter, Skills, Taverne, Strom, Meilenstein mit Mini-Balken), großer Ausbau-Knopf. Beschreibung und Formeln stehen in den Tooltips. Kosten überall als Icon plus Zahl.

### Etappe 4 – Übungsplatz und Kaserne

- **Übungsplatz** (`ui/skills-panel.ts`, `drill.css`): drei Holztafeln. Links die Klassen mit Medaillon und Punkte-Abzeichen (Umskill-Tokens darüber). In der Mitte der Skillbaum als Graph: Knoten nach `pos` aus `data/skills.ts`, Linien zur Voraussetzung (gelernte leuchten in Messing), zwischen den allgemeinen Zeilen und der Spezialisierung eine Gabelung mit den Bannern „Weg A / Weg B“ und gestrichelter Trennlinie. Knoten zeigen ein eigenes Icon je Effektart (`sk-<kind>`, 17 Stück aus `scripts/sprites/ui.mjs`). Zustände auch an der Form erkennbar: voll = Goldrahmen + ✓, gelernt = Messingrahmen + Rang, verfügbar = pulsierender Rahmen + grünes „+“, gesperrt = dunkel + Schloss, abgewählter Weg blass. Rechts die Detailkarte: großes Icon, Name, Rang, „Jetzt“- und „Nächste Stufe“-Wert, Voraussetzung, großer Knopf „Skillpunkt setzen“ mit Blocker-Text. Auswahl (Klasse, Knoten) ist reiner UI-Zustand in `main.ts`.
- **Kaserne** (`ui/people-panels.ts`): Anwerben als Karten (Medaillon, Name, Anzahl im Dienst, Kosten-Icons, Knopf), Beschreibung und Kostenformel im Tooltip. Einheiten als kompakte Kacheln: Medaillon, römisches Level, Erfahrungs-Messingbalken, Rollen-Chip (Truppen ⚔ Schaden/s, Sammler ⚒ Arbeitsbonus); Attribute und Formeln im Tooltip. Truppenplatz als Plakette mit Formel. Ausrüstung je Klasse als drei Slot-Icons (`eq-weapon`, `eq-armor`, `eq-talisman`) mit Stufen-Abzeichen und Kosten.
- „Bewegung reduzieren“ setzt jetzt die Klasse `reduced-motion` am `body`, damit auch CSS-Animationen (pulsierende Knoten) stillstehen.

### Etappe 5 – Schatzkammer-Buch, übrige Räume, Raum-Vorstellungen

- **Raum-Vorstellung** (`ui/room-intro.ts`, Logik `introPending`/`seeRoom` in `systems/rooms.ts`, getestet): Beim ersten Öffnen eines freigeschalteten Raums erscheint der Erzähler groß mit Raum-Icon, Titel, zwei, drei Sätzen im Erzählerton, einem Satz Erklärung und dem Knopf „Betreten“. Gemerkt in `state.roomsSeen` (bleibt über Zeitsprünge, alte Spielstände bekommen die Vorstellungen beim nächsten Besuch). Esc betritt ebenfalls. Im Archiv lassen sich alle gesehenen Vorstellungen erneut abspielen.
- **Schatzkammer als Buch** (`ui/treasury-book.ts`, `book.css`): Ledereinband mit Messingecken, Doppelseite aus Pergament. Links Bild (Gegner aus dem Figuren-Atlas vierfach, Begleiter und Relikte als neue Pixel-Icons `co-*`/`re-*`), Name und Erzähler-Zitat; rechts Steckbrief (Gegner: Grundwerte, Abschüsse; Begleiter: Klasse und Wirkung; Relikte: Wirkung) und Sammelbonus als Wachssiegel. Kapitel-Reiter als Lesezeichen unten (Bestiarium, Begleiter, Relikte, Komplettierung, Erfolge – jeweils erst, wenn es sie gibt), darunter eine Bildleiste zum direkten Aufschlagen. Unbekanntes als Silhouette mit „???“. Umblättern klappt die Seite um den Bundsteg (aus bei „Bewegung reduzieren“).
- **Übrige Räume** (Bibliothek, Werkstatt, Thronsaal, Markt, Chronik-Turm, Archiv) und die Fenster in der Mitte (Ergebnis, Ereignis): Holztafel mit Pergamentband statt Glaskasten, Knöpfe als Holzschilder, Karten und Knoten als dunkle Einlegearbeit. Inhalte unverändert.
- Technik: Das Iso-Raster bildet eine eigene Stapelebene (`isolation`), sonst lagen seine Felder über Fenstern; ebenso die Medaillons.

### Etappe 6 – Feinschliff Epoche 1

- **Hinweise des Erzählers** (`data/hints.ts`, `systems/hints.ts`, getestet): Nach `HINTS.idleSeconds` (60 s) ohne sinnvolle Aktion im Dorf zeigt die Sprechblase einen Tipp, golden umrandet, der Erzähler hüpft. Reihenfolge: Skillpunkte → Ausbau des höchsten bezahlbaren Gebäudes → Forschung → Anwerben → neues Gebäude → zur Mauer. Jede erfolgreiche Aktion außer reiner Bedienung (`HINT_NEUTRAL_ACTIONS`) setzt den Zähler zurück. Im Kampf und bei Ereignis-Pausen zählt nichts.
- **Tag und Nacht** (`systems/daynight.ts`, getestet): ein Tag je Jahreszeit (8 Min.), jede Jahreszeit beginnt mit Sonnenaufgang. Rein optisch. Schlachtfeld: Taghimmel mit Sonne wird über den Nachthimmel geblendet, tagsüber additives Licht, nachts ein kühler Schleier und funkelnde Sterne. Dorf: Himmel-Ebene hinter der Oberfläche (CSS-Variable `--daylight`), nachts leicht dunkler. Sonne/Mond neben der Jahreszeit mit Tooltip.
- **Animierte Kulisse** (`render/ambience.ts`, feste Pools): Rauch aus dem Meteorkrater, Schnee im Winter (Schlachtfeld und Dorf), Sternfunkeln. CSS-Animationen nur über `opacity`/`transform`, damit der Browser nicht jedes Bild neu zeichnet. Alles aus bei „Bewegung reduzieren“.
- **Effekte:** zusätzlich kurzes Wackeln bei kritischen Treffern (Treffer-Blitz, Schadenszahlen, Münzflug, Level-Up-Glühen gab es schon).
- **Bildschirmgrößen:** Die Oberfläche skaliert mit `--ui-zoom` (Full HD = 1, WQHD/Ultrawide ≈ 1,33, kleine Laptops bis 0,85); das Schlachtfeld bleibt ganzzahlig skaliert. Auf breiteren Bildschirmen läuft die Kulisse links und rechts weiter (Epoche 1), zum Rand hin abgedunkelt. Der Bauplatz begrenzt seinen Zoom auch nach der Höhe; Seitenleiste erst unter 1000 px unter dem Raster. Geprüft bei 1366×768, 1920×1080, 2560×1440 und 3440×1440. Vollbild-Knopf wie gehabt (Browser und Electron).
- **Bauliste** eines freien Feldes kompakt: Bild, Name, Gelände-Bonus als Chip, Kosten, Knopf; Beschreibung im Tooltip.
- **Nach Alex' Test (28.11.):** Das Schlachtfeld füllt den Bildschirm (ab Faktor 3 auch krumme Skalierung, Rest der Breite zeigt die verlängerte Kulisse), die Kampf-Tafeln liegen wieder über der Bühne. Die Oberfläche skaliert ab 1600×900 (Full HD ≈ 1,2, WQHD ≈ 1,6). Der Bauplatz nutzt die ganze Breite, die Mauer steht in der Seitenleiste, Meldungen erscheinen unten rechts. Auf sehr niedrigen Fenstern zoomt das Raster in Viertelschritten unter 2. Zwei e2e-Tests (Alien- und Drohnen-Klick) warten jetzt auf das gezeichnete Bild statt auf feste Zeiten.
- **Nahkampf vor der Mauer** (Alex, 29.11.; `data/units.ts` → `MELEE_FIELD`, `systems/melee.ts`, getestet): Fernkämpfer stehen auf dem Wehrgang, Nahkämpfer vor dem Tor. Nahkämpfer haben eigene LP (12 + 3 × Ausdauer, × Mauer-LP-Boni), laufen höchstens 60 px hinaus, verteilen sich auf verschiedene Aliens und halten je bis zu 2 fest. Festgehaltene Aliens laufen nicht weiter und schlagen den Nahkämpfer statt der Mauer. Bei 0 LP fällt er nur für diese Verteidigung. Nahkämpfer treffen dort, wo sie stehen. Die neue Mauer ist größer: Mauerkante 72 → 90, Startpunkt der Aliens 330 → 348, der Laufweg bleibt gleich. Folge laut Bot: etwa 6–18 % langsamerer Fortschritt in den ersten 30 Minuten, die Einführungsschlacht dauert rund 10 s länger. Alex: unkritisch.

### Umbau „Belagerung“ – Etappe 1: Kampf rund um die Stadt (Alex, 30.12.2026)

Ersetzt die Schlacht von der Seite samt „Nahkampf vor der Mauer“ (oben nur noch als Verlauf). Kein Leveln im Kampf, Oberfläche wie bisher.

- **Feld** (`systems/field.ts`): Gekämpft wird um die gebaute Stadt, der Bergfried steht in der Mitte, Aliens kommen aus allen Richtungen (45 % aus einer je Stunde wechselnden Hauptrichtung).
- **Nacht statt Wellen** (`data/siege.ts`): acht Stunden bis Sonnenaufgang, 75 s auf Stufe 1, +20,5 s je Stufe, höchstens 300 s (mit Elitegegner 230 s). Wer dann noch steht, hat gewonnen. Der Elitegegner kommt zur Halbzeit; lebt er bei Sonnenaufgang noch, verglüht die übrige Horde und er kämpft wütend allein weiter.
- **Horde:** Jedes frühere Alien zerfällt in H = min(40, 3 × 1,26^Stufe) kleine mit je 1/H LP, Schaden und Beute: rund 125 Aliens auf Stufe 1, rund 5.000 auf Stufe 12. Höchstens 900 leben gleichzeitig. Überschüssiger Schaden springt auf Nachbarn. Härte je Stufe: LP und Schaden × (1 + 0,5 × Stufe).
- **Truppen** (`systems/hunt.ts`) werden nicht platziert: Sie treten aus ihrem Ausbildungsgebäude und jagen selbst. Gefallene kommen nach 15 s wieder, solange ihr Gebäude steht.
- **Hand des Königs:** Maus gedrückt halten schlägt alle 0,2 s im Umkreis. Zauber wie gehabt.
- **Schäden** (`systems/structures.ts`): Erst fällt die Mauer, dann Gebäude; fällt der Bergfried, ist die Nacht verloren. Schäden bleiben: Leistung = 1 − 0,6 × Schaden. Reparatur = 25 % der Ausbaukosten × Schaden, einzeln oder „Alles reparieren“. Der Bergfried wird umsonst geflickt.
- **Bild** (`render/siege-scene.ts`, `render/town-art.ts`): dieselben Gebäude und Figuren wie bisher, Kamera zoomt auf die Stadt.
- **Spielstand** Version 3: laufende Schlacht wird abgebrochen, Abschüsse zählen × 5 (es gibt jetzt viel mehr kleine Aliens).
- **Bot:** erster Zeitsprung nach etwa 44–48 Minuten (vorher 56–65), alle Nächte unter 5 Minuten. Finale und Epochen 2–5 sind noch nicht neu ausbalanciert.
