# Chronokrone – Designbibel Figuren (Entwurf)

Stand 29.11.2026. Ziel: Jede Figur ist vorher genau beschrieben, damit wir bei SpriteCook möglichst wenige Runden brauchen. Die Prompts sind auf Englisch, weil die Modelle damit zuverlässiger arbeiten.

## 1. Gemeinsame Stilregeln (gelten für jedes Bild)

- **Technik:** Pixelart, Seitenansicht, transparenter Hintergrund, Licht von oben links, dunkler 1-px-Umriss, gedeckte Farben mit wenigen kräftigen Akzenten.
- **Stimmung:** „Albern, aber mit Biss“. Die Menschen sind humorvoll überzeichnet wie der Ritter v3. Die Aliens wirken düsterer und unheimlicher, haben aber einen komischen Zug (Glupschaugen, Schrott-Technik).
- **Blickrichtung:** Verteidiger schauen nach rechts, Aliens nach links (sie kommen von rechts).
- **Größen (Bildfläche):**
  - Menschen 64 px. Die Körper sind verschieden hoch, zwischen etwa 44 px (Mönch) und 60 px (Holzfäller).
  - Normale Aliens 64 px.
  - Elitegegner 96 px.
  - Mutterschiff 128 px.
- **Fester Prompt-Schwanz**, an jeden Prompt angehängt (seit 29.11. mit mehr Detail, damit die Menschen so detailreich sind wie die Aliens):
  `Highly detailed gritty textures, worn materials, dramatic dark shading, many small details. Detailed pixel art, rich shading, light from top left, dark 1-pixel outline, side view, full body, transparent background.`
  Im Motivteil zusätzlich Materialien beschreiben: Nähte, Flicken, Holzmaserung, Kratzer, Nieten. Nur **eine** Variante pro Figur bestellen (Wunsch von Alex).
- **Vorlagen:** Ritter v3 (`art-probe/knight-spritecook-v3.png`) für die Menschen, Saugling v2 (`art-probe/saugling-spritecook-v2.png`) für die Alien-Familie.

## 2. Menschen – Epoche 1

Unterschiedliche Körper. Jede Klasse hat eine **Leitfarbe**, damit man sie im Getümmel sofort erkennt.

| Klasse | Körper | Erkennungszeichen | Leitfarbe |
|---|---|---|---|
| Bauer | hager, krumm, schlaksig, zu lange Arme | Mistgabel, Strohhut, geflickter Kittel, Zahnlücke, nervöses Grinsen | Strohgelb/Braun |
| Ritter | ✅ fertig (v3): kompakt, stämmig | schiefer Topfhelm, roter Busch, zu großes Schwert | Stahl/Gold/Rot |
| Bogenschütze | groß und schlank, federnd | Kapuze mit Feder, Langbogen, Köcher, spitze Lederstiefel | Waldgrün |
| Hexenmeister | lang und dürr, gebeugt | spitzer, geknickter Hut, langer grauer Bart, Stab mit glühendem Kristall | Violett mit Glühen |
| Holzfäller | riesig, breit wie ein Schrank | Vollbart, Lederschürze, Riesenaxt über der Schulter, Holzspäne im Bart | Rotbraun |
| Bergmann | klein, gedrungen, breite Schultern | Spitzhacke, Lederkappe mit Kerze, rußiges Gesicht | Ocker/Grau |
| Kräuterhexe | klein, alt, bucklig | Kopftuch, Kräuterkorb, Holzlöffel als Stab, Warze, verschmitzt | Moosgrün/Lila |
| Mönch | klein und kugelrund | Tonsur, braune Kutte mit Strick, dickes Buch, Kerze | Braun/Kerzengelb |

**Prompt-Beispiel Bauer:**
`Full-body side view facing right: a funny scrawny medieval peasant, hunched lanky body with too-long arms, patched brown smock, straw hat, gap-toothed nervous grin, clutching a wooden pitchfork like a weapon. Humorous, charming.` + Prompt-Schwanz

## 3. Menschen – spätere Epochen (nur Skizze, erst entwerfen, wenn wir dort sind)

| Epoche | Klasse | Idee |
|---|---|---|
| 2 Dampf | Heizer | Muskelprotz voller Ruß, Kohleschaufel, Schweißband, Messingbrille auf der Stirn |
| 2 Dampf | Dampfritter | Ritter-Statur mit Dampfkessel auf dem Rücken, Messingrüstung, Dampf aus dem Helm |
| 3 Elektro | Leitungsknecht | dürr, Kupferkabelrollen über der Schulter, Steigeisen, abstehende Haare |
| 3 Elektro | Blitzlanzer | Turnierlanze mit Spule an der Spitze, knisternde Funken |
| 4 Atom | Uransucher | Bleischürze, Messgerät wie eine Wünschelrute, grünlich leuchtende Taschen |
| 4 Atom | Strahlenpaladin | schwere Bunker-Rüstung, grün glühender Heiligenschein, Schild mit Warnzeichen |
| 5 Sterne | Sternenpilger | Kutte über Raumanzug, Pilgerstab mit Sternenstaub-Kescher |
| 5 Sterne | Leere-Templer | dunkle Rüstung mit Kirchenfenster-Mustern, Neon-Leuchten |

## 4. Aliens – eine Familie, jede Art in eigener Farbe

**Gemeinsame Merkmale**, die bei allen gleich sind und im Prompt immer vorkommen:
- knolliger, glatter Kopfkörper mit **drei leuchtenden Augen**,
- Technik aus **Altmetall**: genietete Blechteile, Ringe, Kupferdraht,
- Tentakel statt Beine (Ausnahme: Blechkriecher).

Der Ton ist **düsterer** als beim Saugling v4: dunklere Haut, leuchtende statt Glupsch-Augen, kantigere Metallteile. Basis ist Version 2, die dir am besten gefiel.

| Alien | Farbe | Form | Erkennungszeichen |
|---|---|---|---|
| Saugling | dunkles Türkis | v2-Grundform | Metallrüssel vorn, saugt an der Mauer |
| Blechkriecher | Rostrot | flach, krabbenartig, schnell | viele dünne Blechbeine, klappert wie Besteck |
| Brummdrohne | Giftgelbgrün | schwebend, insektenhaft | Blech-Propeller auf dem Kopf, Stachel, keine Beine |
| Schildling | Dunkelviolett | gedrungen, geduckt | verbeulter Topfdeckel als Schild |
| **Elite** Muttersauger | Tiefseetürkis | riesiger Saugling, 96 px | durchsichtiger Bauch mit Zahnrad (Zeitmaschinenteil), zwei Rüssel |
| **Elite** Blechkoloss | rostiges Grau | Schrott-Golem, 96 px | kaum Haut sichtbar, Augen glühen aus dem Blech |
| **Elite** Brummkönigin | Magenta | große Drohne, 96 px | Krone aus Kupferdraht, Schleppe aus Kabeln |
| **Elite** Kommandant | Blaugrau | klein im Blech-Laufpanzer, 96 px | Pickelhaube aus Blech, Zeigestab, Orden aus Kronkorken |
| **Boss** Mutterschiff | Schwarz-Türkis | Untertasse aus Altmetall, 128 px | Tentakel und Rüssel hängen herab, ein riesiges Auge |

**Prompt-Beispiel Saugling (Neufassung, düsterer):**
`Full-body side view facing left: sinister little alien invader, smooth dark teal bulbous head-body, three glowing eyes, long segmented riveted metal trunk in front of its face ending in a flared nozzle, four curling tentacle legs, scrap-metal plates bolted on its back. Eerie but slightly comic.` + Prompt-Schwanz

## Stand 29.11.2026: alle 17 Standbilder von Epoche 1 abgenommen

Sie liegen in `art-probe/final/figures/`, die Asset-IDs stehen in `abgenommen.json`, die Übersicht ist `art-probe/final/alle-figuren.png`.
- Kräuterhexe und Mönch sind auf 52 px erzeugt, damit sie kleiner wirken.
- Elitegegner haben 96 px, das Mutterschiff 128 px.
- Bei der Brummdrohne wurde ein Hintergrundrest per `art-probe/clear-bg.mjs` lokal entfernt.
- Ein Hinweis für später: Einige Aliens schauen eher schräg nach vorn als streng nach links. Das ist gewollt, es wirkt lebendiger.

## 5. Modellwahl (entschieden 29.11.2026)

- **Figuren:** Pixel Engine, 64 px, 6 Credits pro Bild. Grund: gleiche Pixelgröße wie der Ritter v3, passt ohne Nacharbeit zusammen. Nano Banana zeichnete doppelt so fein (128 px) und hätte nicht zum Ritter gepasst.
- **Gebäude:** Community-Preset „Isometric RPG buildings“ (@lodo), GPT-Image-2 in Stufe „low“, 2 Credits pro Bild. Das Ergebnis ist 1024 px groß und wird per Skript auf Bauplatz-Größe verkleinert (ca. 128–140 px breit). Die Details bleiben dabei erhalten (siehe `art-probe/modelltest.png`).

## 6. Gebäude – Epoche 1 (Preset)

- Ansicht wie im Preset: strenge 2:1-Isometrie, Fachwerk, Stein und warme Farben.
- **Kein eigenes Bodenstück**, denn der Bauplatz zeichnet Gras, Wald, Fels und Bach selbst. Prompt-Zusatz: `building only, no ground tile, no base, transparent background`.
- **Drei Ausbaustufen** wie heute (unter Level 10, ab Level 10, ab Level 25): 0 = klein und einfach, 1 = ausgebaut, 2 = prächtig mit Bannern, Anbauten und Licht. Stufe 2 entsteht zuerst. Stufen 1 und 0 werden mit Stufe 2 als Vorlage erzeugt („kleinere, frühere Version desselben Gebäudes“), damit alle drei zusammenpassen.
- 17 Gebäude: Bergfried, Holzfällerhütte, Steinbruch, Kaserne, Kloster, Mine, Kräutergarten, Lagerhaus, Sägewerk, Schmelze, Alchemieküche, Taverne, Schmiede, Schreibstube, Schießstand, Werkstatt, Magierturm.
- Kosten: 51 Bilder × 2 Credits ≈ 100 Credits pro Runde.
- **Wünsche von Alex (29.11.):** gröbere Pixel wie bei den Figuren und eher ein Dorf als eine Ritterburg.
  - Prompt-Zusatz: `Chunky low-resolution pixel art with big visible pixels, like a 64x64 game sprite, dark 1-pixel outline. Poor snowy medieval village, wood and thatch, humble and charming, a bit crooked.`
  - Danach per Skript (`art-probe/pixelate.mjs`) aufs Figurenraster bringen: normale Gebäude 64 px breit, der Bergfried als Hauptgebäude 80 px, 24–28 Farben, dunkler Umriss. **Abgenommen: Bergfried Variante B, 80 px** (`art-probe/buildings/keep-village-b-80.png`). So passen Gebäude und Figuren pixelgenau zusammen (siehe `art-probe/gebaeude-test.png`).

### Ausbaustufen 0 und 1 (29.11.2026)

- **Spartrick Stufen-Blatt:** Das Preset-Modell bekommt das Stufe-2-Bild als Vorlage (`edit_asset_id`) und zeichnet beide kleineren Stufen auf ein 16:9-Blatt, links Stufe 0, rechts Stufe 1. Das kostet **2 Credits pro Gebäude**.
- `art-probe/make-stages.mjs <gebäude>` schneidet das Blatt aus und verpixelt scharf aufs Raster von Stufe 2. Stufe 0 ist höchstens 60 %, Stufe 1 höchstens 80 % von Stufe 2, in Breite und Höhe.
- Alle 17 Gebäude haben jetzt 3 Stufen in `art-probe/final/buildings/<id>_0.png`, `<id>_1.png` und `<id>.png`. Kosten insgesamt 36 Credits (statt ~410 mit Nano Banana).
- Der Magierturm brauchte eine genauere Vorgabe (Turmstumpf, halber Turm), Skalierung nach Höhe.
- **Anbau-Logik (Wunsch von Alex):** Jede Stufe geht aus der vorherigen hervor, mit gleichem Kern, gleicher Ausrichtung und Tür an derselben Stelle. Anbauten kommen dazu. Im Prompt steht ausdrücklich „each stage is the core of the next“ und dazu, was genau hinzukommt. So nachgebessert: Bergfried (Halle → Langhaus mit Turmgerüst → Halle mit Turm), Kräutergarten, Lagerhaus, Alchemieküche, Werkstatt (10 Credits). Alte Fassungen liegen in `art-probe/buildings/stufen/v1/`.
- Kleine freistehende Pixelreste entfernt `art-probe/clean-islands.mjs`.
- Übersicht: `art-probe/stufen-alle-a.png`, `stufen-alle-b.png`.

### Schärfe: Gebäude als echte Pixelart (entschieden 29.11.2026, ersetzt das Verpixeln)

Die heruntergerechneten Gebäude wirkten weicher als die Truppen. Deshalb bearbeitet jetzt **Nano Banana 2.1** jedes Preset-Gebäude (`edit_asset_id` = Preset-Bild, `pixel: true`) und zeichnet es als echte Pixelart neu. Entwurf und Farben bleiben gleich. Das kostet 12 Credits pro Bild.
- Prompt: `Redraw this exact same building as crisp low-resolution pixel art with a strict pixel grid: same shape, same colors, same dark brown timber, same snowy thatched roof and warm windows. Hard pixel edges, no blur, no anti-aliasing, dark 1-pixel outline, transparent background.`
- Die Ergebnisse sind 96–150 px groß, aber alle mit derselben Pixelgröße wie die Figuren. Sie werden **nicht** umgerechnet, weil das wieder Schärfe kostet.
- **Der Bauplatz läuft deshalb in feinen Pixeln** (Zoom 1 statt 2). Die Rauten sind dort 224 px breit (auf dem Bildschirm so groß wie die gewählten 112 bei Zoom 2), die Wege etwa 12 px.
- **Arbeiter auf dem Bauplatz = Kampf-Figuren in Originalgröße.** Das Verhältnis zu den Häusern stimmt so, und es braucht keine eigenen Arbeiter-Grafiken.
- Abgenommen: `art-probe/final/buildings/` (IDs in `abgenommen.json`). Vorschau: `art-probe/dorf-fein.png`.
- Die Stufen 0 und 1 entstehen genauso, mit dem Stufe-2-Bild als Vorlage.
- **Größen nach Rolle im Dorf** (sichtbare Breite in px, angepasst per `art-probe/resize-sprite.mjs`, das scharf bleibt): Bergfried 149 › Kirche 130 › Kaserne 125 › Lagerhaus 123 › Sägewerk, Schießstand, Taverne ~115 › Mine, Steinbruch, Schmiede, Kräutergarten ~110 › Werkstatt 105 › Holzfällerhütte 100 › Schmelze, Alchemieküche, Schreibstube ~95. Der Magierturm ist schmal (79), aber mit 149 px der höchste.

### Boden-Rauten (29.11.2026)

- Die KI kann flache Rauten nicht sauber: Nano Banana hat das Raster der Preset-Graskachel falsch erkannt und 36 px geliefert. Deshalb wird der **Boden komplett im Code gezeichnet** (`art-probe/make-tile.mjs`): gedämpftes Wintergrün mit Dither, Schneeflecken mit Schattenkante, Büschel, Steine, Halme und ringsum ein Erdweg mit Schneeresten. Der Seed steuert die Variante, 3 Varianten wechseln sich ab. Das kostet keine Credits und passt exakt.
- Noch offen sind Wald, Fels und Bach: Grasboden aus Code plus kleine Deko-Sprites per KI (Tannen, Felsbrocken). Den Bach zeichnet der Code.
- Vorschau: `art-probe/dorf-fein-v3.png`.
- **Gewählt: Preset-Look per Code** (`STYLE=preset node art-probe/make-tile.mjs <aus> <seed> 224 16`): helles, frostiges Salbeigrün und Farben aus der Preset-Kachel, Weg mit Schneerand und zwei Fahrspuren. Vorschau: `art-probe/dorf-fein-frost.png`.

### Oberfläche – UI-Kit (29.11.2026)

- SpriteCook-UI-Kit „Chronokrone Dorf-HUD Epoche 1“ (id `5f9e7742-8539-4eac-89fa-0c7e24fc259b`). Stilvorlage war die Taverne, Entwurfsmodell GPT-Image-2.
- 3 Entwürfe (21 Credits), Alex hat **Entwurf 2** gewählt. Daraus entstanden 2 Bauteil-Bögen (44 Credits). Ausschneiden und Abschließen waren kostenlos.
- **118 Teile** in `art-probe/ui/kit/` mit `manifest.json`: Holz- und Pergamentrahmen, Leisten, Schilder, Banner, Siegel, runde Reiter-Knöpfe mit Icons, quadratische Knöpfe, Holzknöpfe (normal/hover/gesperrt), Balken in 4 Farben, Schalter, Regler, Kontrollkästchen, Felder, Ressourcen-Icons (Gold, Holz, Stein, Erz, Schrott, Krone), Status-Icons, Sanduhr, Fackel, Laterne, Mauszeiger.
- Die Teile sind fein gemalt (2K-Bogen). Beim Einbau werden sie per CSS skaliert, bei Bedarf scharf verpixelt. Die Randangaben (`nine_slice`) sind geschätzt und werden im CSS (`border-image`) pixelgenau nachgestellt.
- Entwürfe und Bögen: `art-probe/ui/entwurf-*.png`, `art-probe/ui/bogen-*.png`.
- Vorschau des Dorf-Bildschirms: `art-probe/ui/vorschau.html` bzw. `vorschau-dorf.png`. Alex: „sieht cool aus“. **Schrift (gewählt 29.11.):** **Pirata One** für Überschriften und Schilder, **MedievalSharp** für Text und Zahlen. Beide stehen unter der OFL und dürfen ins Spiel. In den Vorschauen werden sie noch aus dem Netz geladen, im Spiel lokal unter `src/assets/fonts/` (vorher Download-Freigabe von Alex holen) und mit Lizenz in `ASSETS.md`.
- **Regel fürs Strecken:** Nur schlichte Rahmen dürfen gedehnt werden (`border-image`). Teile mit Schmuck (Schild mit Ketten, Siegel, Banner, Icons) behalten immer ihr Seitenverhältnis. Das Siegel ist ein eigenes Bild (`red_seal_medallion`) auf einem Pergament ohne Siegel (`snowy_parchment_panel`). Text auf dem Schild „Zur Mauer!“ steht mittig im Brett-Bereich (40–99 % der Bildhöhe).
- Achtung: SpriteCook hat einige Teile falsch benannt. Korrigiert sind: Truhe (`chest_icon`), Holz (`wood_icon`), Zahnrad/Schrott (`gear_scrap_icon`), Gold (`gold_coin_icon`), Stein (`stone_icon`), Barren (`iron_bar_icon`), Kristall (`blue_crystal_icon`), Schloss (`lock_icon`), Sanduhr (`hourglass_icon`). Der Originalname steht als `name_spritecook` in `manifest.json`.

### Schlachtfeld-Kulisse (29.11.2026)

- Entwürfe vom Preset-Modell (2 Credits pro Bild), Alex hat **Hintergrund A + Mauer A** gewählt: wolkiger Nachthimmel, Berge, verschneiter Wald, Meteor mit grünem Leuchten rechts, leeres Schneefeld im unteren Drittel. Dazu die Mauer als eigenes Bild in Seitenansicht (Torturm mit Banner und Fackeln, Wehrgang für die Truppen).
- Dateien: `art-probe/final/battle/backdrop.png` (2048×1152) und `wall.png` (scharf verpixelt, 110×135). Kosten: 16 Credits für alle Entwürfe.
- **Tag/Nacht wie bisher** (Tönung per Code).

### Übergänge (29.11.2026)

- Grafiken vom Preset-Modell (GPT-Image-2 low, 16:9, 2 Credits je Bild, keine Nachschärfung nötig): **Burgtor** `art-probe/uebergang/tor-a.png` (frontal, Querriegel, Fackeln) und **Panorama** `pano-a.png` (Dorf links, Weg mit Fackeln, Mauer rechts, Meteor dahinter). Varianten B liegen daneben.
- Klickbare Vorschau: `art-probe/uebergang/demo.html`.
  1. Dorf → Mauer: Kamerafahrt über das Panorama (1,6 s), Tor schlägt zu (Wackeln, Staub, Text „Zur Mauer!“), Tor öffnet zur Schlacht.
  2. Mauer → Dorf: Ergebnisfenster (Pergament mit Siegel, Banner rollen ab, Beute zählt hoch), Tor „Ins Dorf“, Fahrt zurück.
  3. Raumwechsel: Holzschild mit Raumnamen schwingt ein und pendelt aus, Inhalt gleitet herein.
  4. „Bewegung reduzieren“ ersetzt alles durch kurzes Überblenden.
- Überarbeitet nach Alex' Rückmeldung: Die Schritte überlappen jetzt (Dorf zoomt heran und blendet in die Fahrt über, Tor schließt noch während der Fahrt, neue Szene zoomt beim Öffnen sanft heraus). Das Ergebnisfenster ist kompakt. Filmstreifen: `art-probe/uebergang/filmstreifen.png`.
- Raumwechsel startet im Spiel per Klick auf ein Raum-Icon. Die Rauminhalte in der Vorschau sind nur Platzhalter.
- Später für die Epochen: je Epoche ein eigenes Panorama und Tor (je ~4 Credits).

### Icons (29.11.2026)

- **Spartrick Icon-Blatt:** GPT-Image-2 (low, `mode: ui`) zeichnet 12 Icons in einem 4×3-Raster auf einem Bild, das kostet 2 Credits pro Blatt statt pro Icon. Stilvorlage sind die Kit-Icons Gold und Holz. Ausgeschnitten wird mit `art-probe/slice-sheet.mjs … grid=4x3`. Der Rastermodus ist nötig, weil Funken und Striche sonst als eigene Icons zählen.
- 6 Blätter = **12 Credits für 64 Icons** (statt ~120 Credits einzeln). Sie liegen in `art-probe/ui/icons/alle/` und sind benannt wie die heutigen Spieldateien (`sk-…`, `re-…`, `co-…`, `bk-…`, `eq-…`, `ic-…`, `res-…`), dazu neu `tab-kaserne`, `tab-chronik`, `tab-archiv`, `ic-timemachinePart`.
- Übersicht alt gegen neu: `art-probe/ui/icons/uebersicht.png`.
- Noch ohne neues Icon: die Ressourcen der späteren Epochen (Kohle, Zahnräder, Kupfer, Draht, Uran, Brennstäbe, Sternenstaub, Sternenglas) und `hourglass-0…4`. Die Sanduhr gibt es im Kit, die Stufen kann der Code erzeugen.

### Gelände-Rauten (29.11.2026)

- **Grundsatz von Alex: so viel wie möglich aus dem Preset**, weil es mit 2 Credits pro Bild günstig ist. Kleine Deko-Sprites (Tannen, Felsbrocken) vom Preset werden scharf verpixelt (`pixelate.mjs … 60 28 scharf`) und passen ohne Nano Banana ins Raster (`art-probe/deko/preset-*.png`).
- `art-probe/make-terrain.mjs` baut daraus Wald (5–6 Tannen), Fels (Brocken plus eine Tanne) und Bach (Wasser im Code, Eisrand, Strömungsstriche, Ufersteine). Alles mit Schatten, alles nur auf dem Grundstück.
- Vorschau: `art-probe/gelaende-vorschau.png`.

### Gebäude einblenden (29.11.2026)

Gebäude sollen im Boden stehen statt aufgeklebt zu wirken (`BLEND=1` in `art-probe/make-village.mjs`, im Spiel später genauso im Code):
- weicher Schatten nach rechts unten (Gras abgedunkelt, Licht von oben links),
- Trittfläche aus festgetretenem, bläulichem Schnee mit wenig Erde, weiches Rauschen, gerasterter Übergang zum Gras. Sie deckt **alles** auf dem Grundstück ab (auch die Schneeflecken des Bodens, sonst scheinen sie durch) und nie den Weg. Geprüft wird das über die Rautenform, nicht über die Farbe.
- Schatten auf Schnee wird bläulich getönt statt grau,
- kleine Schneewehen an der Unterkante der Wände.
- **Optisch mittig:** Ausgerichtet wird nach der Grundfläche, nicht nach der Bildmitte. Horizontal zählt die Mitte aus linker/rechter Basisecke und vorderer Ecke. Vertikal steht die vordere Ecke 27 % der Rautenhöhe unter der Rautenmitte. Für einzelne Ausreißer bekommt im Spiel jedes Gebäude einen optionalen Feinversatz (dx/dy) in `src/data/buildings.ts`.
- Vorschau: `art-probe/dorf-fein-blend.png`, Vergleich: `art-probe/einblenden-vergleich.png`.

### Bauplatz-Raster (entschieden 29.11.2026)

Bei 64er-Rauten standen die Gebäude zu dicht und verdeckten sich gegenseitig. Deshalb:
- **Rauten 112 px** breit (56 hoch) statt 64. **Gebäude 56 px** breit, der Bergfried 70.
- **Schmale Wege** zwischen den Feldern (ca. 6 px), dazwischen ein großes Grundstück. So sind die Felder klar getrennt.
- **Design auf den Rauten:** Die Grundstücke bekommen eigene Kacheln (Gras mit Schneeflecken, Steinen, Büschen sowie Wald, Fels und Bach als Gelände) im selben Preset-Stil. Das reine Grün ist nur ein Platzhalter.
- **Gebäude sitzen mittig** auf ihrem Grundstück und dürfen nach oben über die Raute hinausragen.
- **Hover:** Gebäude, die vor dem Feld unter der Maus stehen, werden leicht durchsichtig (ca. 60–70 % Deckkraft, nicht stärker).
- Bei vollem Raster (bis 12×12) bekommt der Bauplatz Zoom und Verschieben mit der Maus.
- Vorschau: `art-probe/dorf-9-r112-schmal.png` (erzeugt von `art-probe/make-village.mjs`).

### Wandel durch die Epochen

Es sind dieselben Gebäude, die mit jeder Epoche „mitwachsen“. Die Grundform bleibt erkennbar, das Material und die Anbauten wechseln. Technisch läuft das wie bei den Ausbaustufen: Das Epoche-1-Gebäude dient als Vorlage, die Prompt-Zeile beschreibt den Umbau.

| Epoche | Material und Stimmung | Typische Anbauten |
|---|---|---|
| 1 Finsteres Mittelalter | Holz, Stroh, Schnee, Fackellicht | Wachturm, Brennholzstapel, Banner aus Stoff |
| 2 Dampf & Zahnrad | Messing, Kupfer, Nebel, Ziegel | Schornsteine, Kessel, Zahnräder, Rohre am Strohdach |
| 3 Elektro-Lehnswesen | warmes Glühbirnenlicht | Leitungsmasten, Kabel, Lichterketten, Blitzableiter |
| 4 Atomare Kreuzzüge | Beton, Wellblech, Gelbgrün, Wüste | Sandsäcke, Bunkertüren, Warnschilder, Kühlrohre |
| 5 Sternenorden | Neon, Kirchenfenster, Weltraum | Antennen, Kuppeln aus Buntglas, Leuchtstreifen |

## 7. Reihenfolge, um Runden zu sparen

1. **Familien-Vorlagen zuerst:** neuer Saugling und Bauer, je bis zu 3 Runden. Danach steht der Stil fest.
2. **Dann alle anderen**, jeweils mit der Familien-Vorlage als Stilreferenz, wenn das Modell Referenzen kann (siehe Modellfrage).
3. **Übersichtsbild** aller Figuren nebeneinander, damit du sie als Gruppe beurteilen kannst. Erst danach einzeln nachbessern.
4. **Animationen erst ganz zum Schluss**, wenn alle Standbilder abgenommen sind.

### Dorf-Hintergrund und Erzähler (29.11.2026)

- **Dorf-Hintergrund** `art/village/back.png` (256×144, Preset-Modell, 2 Credits): verschneite Lichtung im Bergtal bei Nacht, Tannen am Rand, Mond und grüner Meteor am Horizont. Die Mitte bleibt ruhig, dort liegt der Bauplatz. Das Spiel skaliert grob gepixelt auf Bildschirmgröße; Sterne, Schnee, Tageslicht und ein pulsierendes Meteorleuchten laufen per Code darüber.
- **Erzähler** `art/ui/narrator.png` (70×70, Preset-Modell mit Ritter und Bauer als Stilvorlage, 2 Credits): gelangweilter Geist mit schiefer Krone, Monokel und verschränkten Armen.
- Asset-IDs in `art/village/abgenommen.json`.
- **Im Spiel (29.11.2026):** `src/ui/transitions.ts` spielt Kamerafahrt und Burgtor für Epoche 1 (andere Epochen: altes Code-Tor). Ergebnisfenster springt auf, blaues und rotes Banner rollen ab. Beim Reiterwechsel schwingt ein Holzschild mit dem Raumnamen herein (`rooms-render.ts`). „Bewegung reduzieren“: harter Schnitt, Schild blendet nur ein.
- **Neue Mauer (29.11.2026, 2 Credits):** Torturm mit Banner, Mauerteil mit breitem Wehrgang, Tor mit Fackeln (`art/battle/wall.png`, 202×244, im Spiel 166×200). Fernkämpfer stehen auf dem Wehrgang, Nahkämpfer unten vor dem Tor. Die Mauerkante liegt jetzt bei x = 90, der Startpunkt der Aliens bei 348, ihr Laufweg ist also gleich lang wie vorher. Asset-ID `41a2a812-9e51-48b8-9fed-5053a22ca4d5`.

### Animationen (29.11.2026)

- **Bewegungen:** Laufen, Angriff und Fallen für alle 13 Kämpfer. Der Bauer hat zusätzlich „Getroffen“. Fernkämpfer haben nur einen Angriff, weil sie auf dem Wehrgang stehen. Quellen liegen in `art/anim/<figur>/<bewegung>.png`, die IDs in `art/anim/abgenommen.json`.
- **Logische Angriffe (Wunsch von Alex):**
  - Bauer: Stich mit der Mistgabel
  - Ritter: Schwerthieb
  - Bogenschütze: spannt und schießt
  - Hexenmeister: Kristallblitz
  - Saugling: Rüssel
  - Schildling: Pfannenhieb
  - Blechkriecher: Klauen
  - Brummdrohne: Stachel
  - Muttersauger: Tentakelpeitsche
  - Blechkoloss: Fausthammer
  - Brummkönigin: Stachel
  - Kommandant: Haken
  - Mutterschiff: grüner Strahl
- **Spartricks:**
  - Ein Durchgang mit dem Charakter-Workflow (`generate_character_animations`, unsere Figur als `character_id`) kostet 20 Credits für die erste Bewegung und 14 für jede weitere.
  - **Gruppen-Trick:** 4 Figuren in einem 2×2-Bild werden gemeinsam animiert. Das kostet 20 Credits für alle vier. Danach zerlegt `scripts/art/slice-group-anim.mjs` das Ergebnis. Die Figuren werden dabei um etwa 2–8 % kleiner gerechnet.
- **Im Spiel:**
  - Aliens laufen und greifen an der Mauer oder im Griff eines Nahkämpfers an. Treffer zeigt ein rötlicher Blitz.
  - Besiegte Aliens spielen ihre Fall-Animation, bleiben kurz liegen und blenden dann aus.
  - Gefallene Nahkämpfer bleiben bis zum Ende der Schlacht liegen.
- **Kampfeffekte (30.11.2026, 22 Credits):** Ein 2×2-Bild mit Zauberexplosion, Schwerthieb, Alien-Schleim und Krit-Stern (Preset-Modell, 2 Credits) wurde gemeinsam animiert (20 Credits). Das letzte Bild mit grauen Resten ist entfernt, Quellen in `art/fx/`. Dazu kommen Code-Effekte (`render/effects.ts`): leuchtende Funken, Staub, Stoßwellen und Lichtblitze. Schadenszahlen springen in der Kopfschrift auf, Krits sind groß, golden und leicht schräg.
