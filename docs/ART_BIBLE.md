# ostern-live.de – Art Bible (Szene „Hof am Brunnen“ & Serien-Grundlagen)

> **Verbindliches Art-Direction-Dokument** für alle 3D-, Textur-, Charakter-, Licht- und Kamera-Entscheidungen auf Basis von `docs/PROJEKT_BIBEL.md` (§1, §7, §8, §11) und der Hauptreferenz `Konzeptbild.jpg`.
> Stand: 02.12.2026 · Ziel-Epoche: Jerusalem / Judäa, 1. Jh. n. Chr. (Frühlingsmorgen, ca. 08:14 Uhr).

---

## Leitprinzip: Dokumentarischer Alltagsrealismus

`ostern-live.de` sieht **nicht** aus wie ein Bibelfilm, ein Historien-Epos oder ein stilisiertes Spiel, sondern wie eine **unbearbeitete Smartphone-Aufnahme mitten in einem gewöhnlichen Jerusalemer Nachbarschaftshof**.

- **Lichtstimmung:** Helles, klares, neutrales Frühlingstageslicht (~5600 K), wie in `Konzeptbild.jpg`. Keine „Golden Hour“, kein warmes Sepia, kein orientalistischer Gelb-Orange-Filter.
- **Oberflächen:** Trocken, mineralisch, staubig, von Hand bearbeitet, leicht unregelmäßig und sichtbar benutzt.
- **Erzählerischer Kontrast:** Nicht durch dramatische Beleuchtung oder Kameraeffekte, sondern **ausschließlich durch Verhalten und Tempo** — der Alltag im Hof läuft geschäftig weiter, während `NPC_Messenger` und `NPC_Listener` am Steintrog aus dem Takt geraten.

---

## 1. Farbpalette (kalibriert an `Konzeptbild.jpg`)

Alle Hex-Werte gelten für **sRGB Albedo / Base Color unter neutralem Tageslicht (~5600 K)** ohne Color Grading. Um die frühere „Plastik-Sandstein“-Optik dauerhaft auszuschließen, bleiben alle Architektur- und Bodenfarben **bewusst entsättigt und neutral grau-beige**.

### 1.1 Architektur, Boden & Props

| Kategorie | Rolle / Zustand | Primär-Hex (sRGB) | Varianz-Bereich (Hex) | HSV-Sättigung (Richtwert) | Hinweis zur Anwendung |
|---|---|---:|---:|---:|---|
| **Kalkstein hell** | Sonnenbeschienene Jerusalemer Quader, Trogkante | `#CFC3B4` | `#D9CFC2` – `#C2B5A5` | 10–15 % | Nie gelb-orange! Kühler bis neutraler Grau-Beige-Ton (Meleke/Mizzi-Kalkstein) |
| **Kalkstein verschattet** | Schattenflächen, Innenlaibungen, tiefe Fugen | `#847B72` | `#948B81` – `#5D524B` | 8–16 % | Durch Himmelslicht-Bounce leicht neutral-kühl, nicht warmbraun absaufen lassen |
| **Lehmputz** | Gealterter Wandputz, Ausbesserungen, Mörtelfugen | `#AE9E8B` | `#BDB09F` – `#9A8875` | 15–22 % | Matt, körnig, leichte Helligkeitsflecken durch Regen/Auswaschung |
| **Holz alt** | Vordach-Balken, Brunnengestell, Türstürze, Läden | `#665B51` | `#7A6E63` – `#52473F` | 14–22 % | Sonnenvergrautes, ausgetrocknetes Nadel-/Oliven-/Zypressenholz |
| **Holz neu** | Frisch gehobelte Bretter & Späne an der Werkbank | `#AD9277` | `#C0A78C` – `#8F755C` | 24–32 % | Nur an frischen Schnitt-/Hobelflächen bei `NPC_Carpenter`, nicht an Bauteilen |
| **Erde trocken** | Festgetretener Hofboden, Staubschicht, Kies | `#CBBBA5` | `#D7C7B2` – `#B3A08A` | 16–22 % | Heller Kalk-Lehm-Boden mit kleinen graubeigen Steinchen (`#9E9489`) |
| **Erde feucht** | Spritzwasserzone an Wassertrog & Brunnenfuß | `#675649` | `#7A6758` – `#524236` | 20–28 % | Deutlich dunkler & etwas glatter (`Roughness` abgesenkt) durch Nässe |
| **Terrakotta** | Unglasierte Tonkrüge, Amphoren, Schalen | `#9B6A50` | `#AD7B60` – `#82553E` | 32–42 % | Mattes, ungeglättetes Tongeschirr, häufig mit hellem Kalkstaub in Rillen |

### 1.2 Textilien (Kleidung, Kopftücher, Wäscheleinen, Planen)

| Material / Farbton | Primär-Hex (sRGB) | Varianz-Bereich (Hex) | HSV-Sättigung (Richtwert) | Typische Verwendung |
|---|---:|---:|---:|---|
| **Leinen ungefärbt** | `#C4B7A6` | `#D4C9BA` – `#A89B8A` | 12–18 % | Tuniken, Kopftücher, Vordach-Planen, Wäschetücher (nie Reinweiß!) |
| **Wolle grau** | `#77706A` | `#8E8780` – `#5D5650` | 6–12 % | Grobe Tuniken (`NPC_Well_1`, `NPC_Listener`-Variante), Arbeitstücher |
| **Wolle braun** | `#665344` | `#7D6857` – `#4E3D31` | 22–32 % | Mäntel/Überwürfe (`NPC_Messenger`), schwere Tuniken (`NPC_Grain`), Gürtel |
| **Gedecktes Indigo** | `#627182` | `#748496` – `#4D5B6B` | 18–26 % | Färberwaid-/Indigo-Tuch auf Wäscheleine, seltener Akzent (`NPC_Passerby_3`) |
| **Rost** | `#885C49` | `#9B6E59` – `#6D4636` | 30–38 % | Krapp-/Eisenoxid-gefärbte Tuniken (`NPC_Well_2`), Wäschetücher |

### 1.3 Referenz-Umgebungs- & Hautwerte

| Element | Primär-Hex (sRGB) | Varianz-Bereich (Hex) | Hinweis |
|---|---:|---:|---|
| **Frühlingshimmel (Zenit/Horizont)** | `#E4ECF2` | `#D4E1EC` – `#F0F3F5` | Sehr helles, leicht diesiges Morgenblau, kein tiefes Urlaubs-Azursättigen |
| **Sonnenlicht (`DirectionalLight`)** | `#FFF6EA` | – | Gemäß `PROJEKT_BIBEL.md` §4 (~5600 K neutral-warmes Sonnenlicht) |
| **Hauttöne Levante (Alltag/Sonne)** | `#B4876A` | `#C69D81` – `#8D6349` | Mediterran-levantinisch, sonnengegerbte Hände/Unterarme dunkler als bedeckte Haut |
| **Wasser im Steintrog** | `#6E787C` | `#404746` (Tiefe) – `#B7C3C9` (Spiegelung) | Leicht trüb-mineralisch, klare Himmelsreflexion, feine Ringe am Zulauf |

### 1.4 Explizit verbotene Farben (Anti-Gelb-Orange-Schutz)

- **Verboten für Stein & Boden:** Gesättigte Sandstein-, Ocker- oder Wüsten-Töne wie `#E8A852`, `#D9822B`, `#F2C17A`, `#C97A34` (HSV-Sättigung > 28 % auf Mauerwerk ist ein sofortiger Gate-Fehler!).
- **Verboten für Textilien:** Optisch aufgehelltes „Waschmittel-Reinweiß“ (`#FFFFFF` / `#F7F7F7`), leuchtendes Königsblau, reines Karminrot, giftiges Grün, Schwarz ohne Grauanteil (`#000000` vermeiden; tiefste Schattenstoffe bleiben bei `#36312D`).

---

## 2. Material-, Architektur- & Kleidungsregeln

### 2.1 Materialregeln (PBR, Rauheit, Abnutzung, Schmutz, Staub)

Alle Materialien arbeiten im **Metallness/Roughness-PBR-Workflow** (`Metallic = 0.0` für 99 % der Szene; einzig geschmiedetes Werkzeug-Eisen wie Hobelklinge/Stemmeisen nutzt `Metallic = 0.85`, `Roughness = 0.55–0.72`).

| Material | Roughness-Bereich | Normal / Detail | Abnutzung & Oberflächenbild |
|---|---:|---|---|
| **Kalkstein trocken** | `0.82 – 0.95` | Meißelspuren, poröse Löcher, abgesplitterte Kanten | Keine scharfen 90°-Kanten (Bevel 8–18 mm); Kanten an Durchgängen & Brunnenrand glatter (`0.68–0.75`) |
| **Kalkstein feucht (Trog/Brunnen)** | `0.32 – 0.58` | Wie oben, abgedunkelte Albedo (-35 % bis -45 %) | Feuchte Ränder durch Spritzwasser, matte Kalkränder oberhalb der Wasserlinie |
| **Lehmputz** | `0.88 – 0.97` | Feine Strohfaser-/Sandkörnung, rissige Abplatzungen | Unregelmäßige Übergänge zum freiliegenden Bruchstein |
| **Holz alt** | `0.78 – 0.92` | Tiefe Längsrisse, graue Faserung, Astlöcher | Abgegriffene Partien (Brunnengestell, Türrahmen) minimal glatter (`0.65`) |
| **Holz neu (Hobelbank)** | `0.62 – 0.78` | Feine Hobelmaserung | Nur frisch bearbeitetes Brett + Holzspäne am Boden |
| **Erde trocken / feucht** | `0.88 – 0.96` / `0.38 – 0.55` | Eingetretene Laufspuren, Kiesel, Strohhalme | Übergang weich über Vertex-Maske rund um Trog & Brunnen |
| **Terrakotta (unglasiert)** | `0.76 – 0.90` | Fein gerippte Drehscheiben-Rillen, matte Tonporen | Heller Kalkstaub in Rillen, dunklere Feuchtezone bei gefülltem Wasserkrug (`0.55`) |
| **Leinen & Wolle** | `0.86 – 0.98` | Sichtbare grobe Webstruktur (Kette/Schuss), Faser-Sheen | Kein synthetischer Glanz! Ausgefranste/handgesäumte Ränder, Knie-/Ellenbogen-Ausbleichung |
| **Leder (Sandalen/Riemen)** | `0.65 – 0.82` | Trockene Narbung, Staub in Riemenfalzen | Speckiger Griffglanz nur an Innensohle (`0.50`) |

**Schmutz- & Staubverteilung (verbindliche Höhenzonen):**
1. **Zone 0–35 cm (Bodenkontakt & Spritzwasser):** Maximale Staubanlagerung an allen Wandsockeln, Körben, Amphorenfüßen, Sandalen und unteren Kleidungssäumen; rund um Trog & Brunnen stattdessen dunkle Spritzwasser-Feuchtigkeit.
2. **Zone 35–80 cm (Aufwirbelungs- & Streifzone):** Weich auslaufender Kalkstaubgradient an Mauerwerk und Gewandsäumen (`Vertex Color` oder AO-kombinierte Dirt-Maske).
3. **Zone 80–150 cm (Griff- & Nutzungszone):** Subtil dunklere, leicht abgegriffene Stellen an Türlaibungen, Brunnenseil, Trog-Abstellkante und Werkbank.
4. **Waagerechte Flächen & Fugen:** Feiner heller Kalkstaub (`#D0C6B8`) sammelt sich in tiefen Mauerfugen, auf Fensterbänken, Balkenköpfen, Dachbrüstungen und Stoff-Falten.

---

### 2.2 Architektur-Regeln (Judäa, 1. Jh. n. Chr. – Hofhaus / Insula)

Die Architektur folgt dem archäologisch belegten **palästinisch-judäischen Hofhaus (Insula-Prinzip)** und `Konzeptbild.jpg`:

- **Steinformate & Mauerverband:**
  - Unregelmäßig geschichtetes Kalkstein-Mauerwerk aus handbehauenen Quadern und Bruchsteinen.
  - Größere, fester behauene Eckquader (`45–65 cm × 25–35 cm`) stabilisieren Hausecken, Tür- und Fensterlaibungen.
  - Wandfüllung aus kleineren Steinen (`15–35 cm × 12–22 cm`) mit gelegentlichen Ausgleichskeilen; **keine** uniforme Kachel-Wiederholung (Textur-Breakup über Großflächen-Variation, Putzinseln und Vertex-Colors).
- **Fugen & Putz:**
  - `1–3 cm` breite, unregelmäßig zurückgesetzte (`8–15 mm`) Mörtelfugen aus hellem Kalk-Lehm-Mörtel, stellenweise ausgebröckelt.
  - Partielle, abgewaschene Lehmputz-Zonen (v. a. Erdgeschoss-Sockel oder Ausbesserungen), aus denen Steinkanten hervorschauen.
- **Fensteröffnungen (strikt OHNE Glas):**
  - Kleine, tief eingeschnittene Öffnungen (`45–70 cm` breit × `65–95 cm` hoch) in `45–60 cm` dicken Außenwänden — Schutz gegen Sommerhitze.
  - Entweder offen mit dunklem Innenraum, mit einfachem **Holzgitter** aus gekreuzten genagelten/verzapften Latten (wie im rechten Obergeschoss von `Konzeptbild.jpg`) oder mit simplen hölzernen Innen-/Außenläden.
  - **Niemals** Fensterglas, glänzende Scheiben oder Vorhangstangen.
- **Türen & Stürze:**
  - Gerader, massiver Holz- oder behauener Steinsturz über jeder Öffnung (`12–18 cm` Überstand links/rechts).
  - Schlichte, leicht verzogene Brettertüren ohne moderne Metallbeschläge; offene Eingänge zeigen tiefen Schatten mit angedeuteten Vorratskrügen/Regalen.
- **Dachkonstruktion:**
  - Flache, begehbare Balkendächer (als Arbeits-/Schlaffläche genutzt): geschälte Holzstämme (Balkenköpfe ragen teils `15–25 cm` unregelmäßig aus der Fassade), darauf Reisig/Schilf und festgestampfter Kalk-Lehm-Estrich.
  - Niedrige gemauerte Dachbrüstung (`45–70 cm` hoch) mit leicht verwitterter, niemals messerscharfer Oberkante.
- **Vordächer & Verschattung:**
  - Einfache Pultdächer aus krumm gewachsenen/behauenen Holzpfosten, Querlatten und Brettern oder Reisig (z. B. über der Zimmermanns-Werkstatt rechts und über Nebentüren).
  - Ergänzend gespannte, grobe ungefärbte Leinen-Sonnensegel auf dem Obergeschoss sowie Wäscheleinen quer über den Hof (Hanfseil mit locker überhängenden, leicht durchhängenden Stofftüchern — keine modernen Wäscheklammern!).
- **Außentreppen:**
  - Massiv aus Kalkstein an die Hofwand gemauert, führen zu Obergeschossen oder Dachterrassen.
  - Unregelmäßige, leicht ausgetretene Stufenkanten (`Auftritt ~30 cm`, `Steigung ~20 cm`), niedrige gemauerte Wange oder offene Kante, **kein** Metallgeländer.
- **Brunnen & Steintrog:**
  - **Brunnen (Hofmitte):** Runder gemauerter Kalksteinbrunnen (`Ø ~1,5 m`, `Höhe ~0,85 m`) mit breiten, abgegriffenen Decksteinen und rustikalem Holz-Galgen/A-Rahmen + Holzrolle + gedrehtem Hanfseil.
  - **Steintrog (Vordergrund rechts):** Massiver, rechteckiger ausgehöhlter Kalksteintrog mit groben Meißelspuren, feuchtem Rand, schlichtem Ton-/Metall-Zulauf und spiegelnder Wasseroberfläche (Abstellfläche für den umgekippten Tonkrug neben `NPC_Messenger`).

---

### 2.3 Historische Kleidungsregeln (Judäa, 1. Jh. n. Chr.)

Grundlage sind archäologische Textilfunde aus der Judäischen Wüste (Höhle der Briefe / Nahal Hever, Masada, Murabba’at) kombiniert mit der visuellen Linie von `Konzeptbild.jpg`.

- **Tunika (*Ketonet* / *Chiton*):**
  - Grundkleidungsstück aus zwei zusammengenähten (oder am Stück gewebten) Rechteckbahnen aus grobem Handweb-Leinen oder Wolle.
  - **Männer:** Bei körperlicher Arbeit knie- bis wadenlang (wie `NPC_Listener`, `NPC_Carpenter`), bei älteren Männern / Passanten auch knöchellang (`NPC_Passerby_1`); kurze bis halblange weite Ärmel, schlichter runder oder geschlitzter Halsausschnitt ohne Kragen.
  - **Frauen:** Knöchellang, weite 3/4- bis lange Ärmel, schlichter Halsausschnitt; gelegentlich dezente eingewebte senkrechte Streifen (*Clavi*) in dunklerem Naturbraun oder gedecktem Rost/Indigo.
- **Mantel / *Himation* (*Simla* / *Tallit*):**
  - Rechteckiges gewebtes Wolltuch, über Schultern drapiert oder als offenes Übergewand getragen (wie der braungraue Wollmantel von `NPC_Messenger` in `Konzeptbild.jpg`).
  - Schützt am kühlen Frühlingsmorgen (08:14 Uhr) und dient unterwegs als Decke/Tragetuch.
- **Gürtel (*Chagor* / *Zone*):**
  - Gedrehtes Hanf- oder Flachsseil (wie bei `NPC_Listener`), einfach verknotet mit herabhängenden Enden, **oder** schmaler gewebter Stoffstreifen (wie bei `NPC_Messenger`).
  - Einfache Ledergürtel allenfalls gebunden/geschlungen, ohne moderne Dornschnalle.
- **Kopftuch / Kopfbedeckung:**
  - **Frauen:** Locker um Kopf, Kinn/Hals und Schultern gelegtes Leinen- oder feineres Wolltuch (ungefärbt, hellgrau-beige oder gedämpft braungrau); Haaransatz an der Stirn teils sichtbar, natürliche Faltenwürfe (wie bei `NPC_Messenger`, `NPC_Well_1..3`, `NPC_Grain`). Kein straff moderner Hijab-Stil, kein Gesichtsschleier.
  - **Männer:** Im eigenen Nachbarschaftshof meist barhäuptig (`NPC_Listener`, `NPC_Carpenter`); bei älteren Männern gelegentlich einfaches, locker gewickeltes/geknotetes Leinentuch gegen Sonne (`NPC_Passerby_1`).
- **Sandalen:**
  - Flache, mehrlagige Rindsledersohlen mit schlichten naturbraunen Lederriemen über Vorfuß/Zehen und um den Knöchel (wie bei `NPC_Listener` und `NPC_Messenger` in `Konzeptbild.jpg`). Verstaubt bis zu den Knöcheln.
- **Farben:**
  - Dominanz ungefärbter Naturtöne (Hafer-Beige, Rohleinen, Grauwolle, Naturbraun).
  - Gefärbte Stoffe bleiben gedeckt, ungleichmäßig pflanzlich/mineralisch (verblasstes Färberwaid-Indigo, gedecktes Krapp-/Eisenoxid-Rostrot, blasses Walnuss-Braun).
- **Was strikt VERBOTEN ist (Anachronismen-Liste):**
  - **Keine** Knöpfe, Druckknöpfe, Reißverschlüsse, Hakenösen oder Gummibünde.
  - **Keine** modernen Metall-Gürtelschnallen, sichtbaren Maschinen-Steppnähte oder aufgesetzten Taschen.
  - **Keine** glänzenden/synthetischen Stoffe (Satin, Seide im Alltag, Polyester).
  - **Keine** Mittelalter-Klischees (keine Gugel/Kapuzen-Mäntel, keine geschnürten Stiefel, keine Leder-Armschienen, keine taillierten Mieder).
  - **Keine** römischen Togen für judäische Zivilisten, **keine** modernen Beduinen-Kufiyas mit schwarzem Agal-Kopfring.
  - **Kein** Metallgeschirr (Zinn/Kupferkannen) im normalen Hofalltag — Keramik (Tonkrüge, Amphoren) und Flechtkörbe dominieren.
  - **Kein** klinisch reines Weiß und keine sauberen Säume ohne Staub/Gebrauchsspuren.

---

## 3. Figurenkarten (alle 10 Figuren)

Alle 10 Figuren basieren auf **MPFB2** (einheitliches Rig, Haarkarten für Haare/Bärte/Augenbrauen, gebackene Blender-Cloth-Simulation gemäß `PROJEKT_BIBEL.md` §8) und orientieren sich unmittelbar an den Personen in `Konzeptbild.jpg`.

> **Hinweis zu `scene.json` (Legacy vs. M1/M3):** Im alten M0-Legacy-GLB hieß ein Platzhalter `NPC_Helper`. Gemäß `PROJEKT_BIBEL.md` §5 und dieser Art-Bible umfasst die verbindliche Besetzung von „Hof am Brunnen“ die folgenden 10 Figuren (`NPC_Messenger`, `NPC_Listener`, `NPC_Well_1..3`, `NPC_Carpenter`, `NPC_Grain`, `NPC_Passerby_1..3`).

### 3.1 Hauptfiguren (Helden – LOD0 ≤ 35k Dreiecke, Nahaufnahme-tauglich, vollständige Visemes + ARKit-Shapekeys)

#### 1. `NPC_Messenger` (Botin – Heldin, Vordergrund rechts am Steintrog)
- **Vorbild in `Konzeptbild.jpg`:** Die lebendig gestikulierende Frau vorne rechts direkt neben dem Steintrog.
- **Alter & Größe:** 30–34 Jahre · 1,64 m.
- **Körperbau:** Durchschnittlich-mittelkräftig, natürliche Alltagshaltung, ausdrucksstarke Hände.
- **Gesicht:** Ovales, offenes levantinisches Gesicht, ausgeprägte dunkle Augenbrauen, große dunkelbraune Augen mit wachem Blick, leicht gerundeter Nasenrücken, feine Lach-/Mimikfalten um Augen und Mundwinkel.
- **Haut:** Warm-olive mediterrane Haut (`#BA8E70`), natürliche Porenstruktur, leichte Sonnensprossen auf Nasenrücken und Wangen, etwas dunklere sonnengegerbte Hände (`#A6795C`), kein Make-up.
- **Haare / Bart:** Dunkelbraunes, leicht welliges Haar (`#2D231C`), am Mittelscheitel vorne unter dem Kopftuch sichtbar.
- **Kleidung (mit Hex-Werten):**
  - Locker um Kopf, Hals und Schultern gewickeltes grobes Leinenkopftuch in ungefärbtem Hafergrau (`#CCC1B2`).
  - Knöchellange, locker fallende Tunika aus ungefärbtem grobem Leinen (`#C2B5A3`) mit 3/4-Ärmeln, schlichtem Rundhalsausschnitt und Staubspur am Saum (`#A89A89`).
  - Schmaler gewebter Hüftgürtel in gedämpftem Dunkelbraun (`#5E4B3E`), vorne einfach verknotet mit herabhängenden Enden.
  - Darüber offener, wadenlanger ärmelloser Überwurf/Wollmantel in staubigem Graubraun (`#6E5D4E`) mit sichtbarem Staub am unteren Saum.
  - Schlichte, flache Riemensandalen aus naturbraunem Leder (`#6B4E3B`).
  - Optional: schlichte dünne gezwirnte Schnur um den Hals (kein metallischer Schmuck).
- **Requisiten:** Umgestürzter, unglasierter Terrakotta-Wasserkrug (`#9B6A50`) liegt neben ihr auf dem Rand des Steintrogs und gießt noch Wasser aus (Szene-Prop, nicht permanent in der Hand).
- **Haltung:** Leicht vorgebeugt, atemlos, gestikuliert mit beiden offenen Händen vor dem Brustkorb (`Messenger_Talk_Urgent_01`), wendet bei Annäherung den Kopf direkt zur Kamera (`Messenger_Turn_To_Camera`).
- **Referenzen:** `docs/art/refs/characters/npc_messenger_sheet.jpg`, `npc_messenger_face_front.jpg`, `npc_messenger_face_3quarter.jpg`.

#### 2. `NPC_Listener` (Zuhörer – Held, Vordergrund links vor dem Steintrog)
- **Vorbild in `Konzeptbild.jpg`:** Der bärtige Mann vorne links mit Rücken/Halbprofil zur Kamera, der der Botin zuhört.
- **Alter & Größe:** 34–38 Jahre · 1,76 m.
- **Körperbau:** Kräftiger, geerdeter Handwerker-/Alltagskörperbau, breite Schultern, sehnige sonnengebräunte Unterarme und Waden.
- **Gesicht:** Markantes, ruhiges levantinisches Gesicht, gerade leicht verwitterte Nase, kräftige dunkle Augenbrauen, tiefbraune Augen, feine Stirn- und Augenfalten, im Spiel überwiegend konzentriert-erstarrter Blick.
- **Haut:** Sonnengegerbte mittlere Olivenhaut (`#A87C5E`), deutlichere Wetterspuren an Nacken, Unterarmen und Unterschenkeln (`#946A4F`), sichtbare Poren.
- **Haare / Bart:** Kurz geschnittenes, leicht zerzaustes dunkelbraunes Haar (`#2A221D`) mit ersten grauen Strähnen an den Schläfen; dichter, natürlich gepflegter dunkler Vollbart (`#261F1A`).
- **Kleidung (mit Hex-Werten):**
  - Knielange, kurzärmelige Arbeitstunika aus grobem, verwittertem grau-oliv-beigem Rohleinen (`#8F8676` bis `#7D7465`) mit schlichtem Schlitzausschnitt, leicht ausgefranstem Handweb-Saum und Staub-/Schmutzspuren im unteren Drittel.
  - Gedrehtes, naturbelassenes Hanfseil als Hüftgürtel (`#9E8B70`), seitlich geknotet.
  - Schlichte, verstaubte braune Ledersandalen (`#654B39`) mit Vorfuß- und gekreuzten Knöchelriemen.
- **Requisiten:** Keine in der Hand (leere, leicht angewinkelte Hände verstärken das Innehalten).
- **Haltung:** Fest geerdeter Stand, Oberkörper leicht zu `NPC_Messenger` gedreht, Arme auf halber Höhe erstarrt (`Listener_Frozen_Breath`), kurzer Blick hinüber zum umgekippten Krug (`Listener_Look_Pitcher`).
- **Referenzen:** `docs/art/refs/characters/npc_listener_sheet.jpg`, `npc_listener_face_front.jpg`, `npc_listener_face_3quarter.jpg`.

---

### 3.2 Sprechende & aktive Hof-NPCs (LOD0 ≤ 12k, LOD1 ≤ 5k, LOD2 ≤ 2k, Visemes bei sprechenden Rollen)

#### 3. `NPC_Well_1` (Brunnen-Frau 1 – links am Brunnen)
- **Vorbild in `Konzeptbild.jpg`:** Die junge Frau links direkt am runden Steinbrunnen im hellen Kopftuch und graublauen Kleid.
- **Alter & Größe:** 21–24 Jahre · 1,59 m (deutlich jünger und zierlicher als `NPC_Messenger`).
- **Körperbau:** Zierlich-schlank, wendige Bewegungen.
- **Gesicht:** Weiche, jugendlich gerundete Wangen, kleine feine Nase, vollere natürliche Lippen, große dunkelbraune Augen mit geschwungenen Brauen.
- **Haut:** Warm-mittelgebräunte levantinische Olivenhaut (`#BA8E70`), noch ohne tiefere Altersfalten, leicht gerötete Finger vom kalten Brunnenwasser.
- **Haare / Bart:** Dunkelbraunes, leicht welliges Haar hinten geflochten, schmaler Haaransatz unter dem weiter zurückgesetzten Kopftuch sichtbar.
- **Kleidung (mit Hex-Werten):**
  - Helles Kopftuch aus ungefärbtem Leinen (`#D0C6B8`), locker hinter den Ohren nach hinten über Rücken/Schultern fallend (klare Silhouette-Abgrenzung zu `NPC_Messenger`).
  - Knöchellange Tunika aus grober blaugrauer Naturwolle (`#7B7C7B` / `#6F767B`) mit 3/4-Ärmeln, locker gegürtet (`#63564B`), feuchte Spritzer & Staub am unteren Saum.
  - Schlichte braune Ledersandalen (`#684E3C`).
- **Requisiten:** Unglasierter bauchiger Terrakotta-Wasserkrug (`#9B6A50`) auf dem Brunnenrand / in beiden Händen.
- **Haltung:** Leicht seitlich zum Brunnen gewandt, stützt Krug ab, plaudert lebhaft mit `NPC_Well_2` und `NPC_Well_3` (`Well_Chat_Laugh`).
- **Referenzen:** `npc_well_1_sheet.jpg`, `npc_well_1_face_front.jpg`, `npc_well_1_face_3quarter.jpg`.

#### 4. `NPC_Well_2` (Brunnen-Frau 2 – rechts am Brunnen)
- **Vorbild in `Konzeptbild.jpg`:** Die Frau rechts am runden Steinbrunnen im dunkleren Kopftuch und rostbraunen Gewand.
- **Alter & Größe:** 40–44 Jahre · 1,64 m.
- **Körperbau:** Kräftig-fester, fülligerer Körperbau, breitere Hüften und starke Arbeitsarme.
- **Gesicht:** Breiteres, markantes Gesicht mit hohen Wangenknochen, ausgeprägter gebogener Nase, tiefliegenden dunkelbraunen Augen und kräftiger Kinnlinie.
- **Haut:** Dunklere sonnengegerbte Olivenhaut (`#9D7256`).
- **Haare / Bart:** Tief dunkelbraunes Haar unter eng gebundenem Tuch verborgen; markante Augenbrauen.
- **Kleidung (mit Hex-Werten):**
  - Dunkles graubraunes Leinenkopftuch (`#5D524A`), eng wie eine praktische Haube/Kappe um den Kopf gebunden mit kurzen geknoteten Enden im Nacken.
  - Knöchellange Tunika in gedecktem Rost-/Krappbraun (`#825747`), darunter helle ungefärbte Leinen-Unterärmel (`#C0B3A2`), einfacher dunkelbrauner Stoffgürtel (`#59463B`), Staub am Saum.
  - Robuste braune Ledersandalen (`#604837`).
- **Requisiten:** Terrakotta-Wasserkrug (`#93634A`) mit schmalem Hals auf dem Brunnenrand, daneben kleiner Flechtkorb am Boden.
- **Haltung:** Mit einer Hand am Krug, die andere entspannt am Brunnenrand, leicht vorgebeugt im Gespräch (`Well_Draw_Water` / `Well_Chat_Laugh`).
- **Referenzen:** `npc_well_2_sheet.jpg`, `npc_well_2_face_front.jpg`, `npc_well_2_face_3quarter.jpg`.

#### 5. `NPC_Well_3` (Ältere Brunnen-Frau 3 – hinter dem Brunnen)
- **Vorbild in `Konzeptbild.jpg`:** Die ältere Frau an der Rückseite des Brunnens beim Wasserschöpfen.
- **Alter & Größe:** 52–58 Jahre · 1,58 m.
- **Körperbau:** Kompakt, kräftige arbeitsgewohnte Arme, leicht gerundeter oberer Rücken.
- **Gesicht:** Wettergegerbtes, ausdrucksstarkes Gesicht mit tiefen Lachfalten an den Augen, gütiger aber bestimmter Ausdruck.
- **Haut:** Stärker sonnengegerbte Olivenhaut (`#A57B60`) mit Altersflecken und feinen Falten an Gesicht und Händen.
- **Haare / Bart:** Grau meliertes dunkles Haar (`#5A5550`), wenige Strähnen am Rand des Kopftuchs sichtbar.
- **Kleidung (mit Hex-Werten):**
  - Schlichtes graubeiges Leinenkopftuch (`#B5A99B`).
  - Schwere knöchellange Tunika aus grober graubrauner Wolle (`#756A61`), darüber kurzes verblasstes Indigo-graues Schultertuch (`#606D7A`) gegen die Morgenkühle, einfacher gedrehter Stoffgürtel (`#5A4B3E`).
  - Schlichte flache Ledersandalen (`#5C4636`).
- **Requisiten:** Zieht am Hanfseil des Brunnens / hält einfachen Ton-Schöpfkrug (`#8E5F47`).
- **Haltung:** Aktiv am Brunnenseil stehend, lacht oder ruft den beiden anderen Frauen zu (`Well_Draw_Water`).
- **Referenzen:** `npc_well_3_sheet.jpg`, `npc_well_3_face_front.jpg`, `npc_well_3_face_3quarter.jpg`.

#### 6. `NPC_Carpenter` (Zimmermann – rechts unter dem Vordach an der Hobelbank)
- **Vorbild in `Konzeptbild.jpg`:** Der über die Holzwerkbank gebeugte Mann rechts unter dem Vordach.
- **Alter & Größe:** 46–50 Jahre · 1,74 m.
- **Körperbau:** Untersetzt-breitschultrig, sehr kräftige Unterarme, stämmiger Nacken und große arbeitsraue Hände (klar abgegrenzt von `NPC_Listener`).
- **Gesicht:** Breiter, eckiger Kiefer, tiefe Stirnfalten, leicht schiefe kräftige Nase, ernst-konzentrierter Handwerkerblick.
- **Haut:** Stark sonnengegerbte, raue Haut (`#A67B5D`), feiner heller Holzstaub auf Unterarmen und Handrücken.
- **Haare / Bart:** Zurückweichender Haaransatz mit kurzem, lichter werdendem grau-meliertem Haar (`#3E352E`), kurzer stoppelig-robuster grau-meliert Vollbart (`#4A433C`).
- **Kleidung (mit Hex-Werten):**
  - Knielange, strapazierfähige Arbeitstunika aus grobem ungefärbtem/staubigem Leinen (`#B3A490`) mit kurzen Ärmeln, bestäubt mit hellem Sägemehl (`#C8B59B`).
  - Kräftiger gewebter Stoffgürtel (`#6D5A49`), robuste verstaubte braune Ledersandalen (`#624A38`).
- **Requisiten:** Hölzerner Blockhobel mit geschmiedetem Eisen (`#6F5947` / `#4A4A4C`) auf einem frisch behobelten Brett (`#AD9277`), Holzspäne rund um die Werkbank.
- **Haltung:** Stabiler Ausfallschritt, Oberkörper weit über die Werkbank gebeugt, rhythmische Vor- und Zurückbewegung beim Hobeln (`Carpenter_Plane_Loop`).
- **Referenzen:** `npc_carpenter_sheet.jpg`, `npc_carpenter_face_front.jpg`, `npc_carpenter_face_3quarter.jpg`.

#### 7. `NPC_Grain` (Getreide-Sortiererin – links im Mittelgrund zwischen Körben & Säcken)
- **Vorbild in `Konzeptbild.jpg`:** Die links hockende Frau zwischen offenen Getreidesäcken und Geflechtkörben.
- **Alter & Größe:** 62–66 Jahre · 1,56 m (älteste Figur im Hof, klar von `NPC_Well_3` unterscheidbar).
- **Körperbau:** Schmal-hager, drahtige wettergegerbte Arme mit sichtbaren Sehnen, leicht gerundete Schultern.
- **Gesicht:** Schmale, eingefallene Wangen, scharfe Wangenknochen, längere dünne leicht gebogene Nase, tiefe Sonnenfalten, ruhiger konzentrierter Ausdruck.
- **Haut:** Stark sonnengegerbte, ledrige Olivenhaut (`#9B7155`), mehl-/getreidestaubige Finger.
- **Haare / Bart:** Silberweißes Haar (`#BDB9B3`), einzelne Strähnen an den Schläfen unter dem straff gebundenen Kopftuch sichtbar.
- **Kleidung (mit Hex-Werten):**
  - Schlichtes hellbeiges grobes Leinenkopftuch (`#C9BCAA`), praktisch im Nacken festgeknotet (Hals/Kinnlinie frei).
  - Knöchellange, weite Arbeitstunika aus grober graubrauner Wolle (`#7C6B5C`) mit hochgekrempelten 3/4-Ärmeln und hellem Getreidestaub auf Schoß und Saum.
  - Schlichter gedrehter Stoffgürtel (`#5F4F42`), abgetragene Ledersandalen (`#644B39`).
- **Requisiten:** Flacher geflochtener Getreidekorb / offener grober Jute-/Leinensack mit Weizenkörnern (`#CBB58E`).
- **Haltung:** Hockend oder auf niedrigem Holzhocker sitzend, Oberkörper ruhig vorgebeugt, streicht und verliest Getreide mit beiden Händen (`Grain_Sort_Loop`).
- **Referenzen:** `npc_grain_sheet.jpg`, `npc_grain_face_front.jpg`, `npc_grain_face_3quarter.jpg`.

---

### 3.3 Hintergrund-Passanten (LOD0 ≤ 10k, LOD1 ≤ 5k, LOD2 ≤ 2k)

#### 8. `NPC_Passerby_1` (Älterer Nachbar / Handwerker – Hof-Hintergrund rechts)
- **Vorbild in `Konzeptbild.jpg`:** Der stehende bärtige Mann in der knöchellangen taupefarbenen Tunika rechts neben der Werkstatt.
- **Alter & Größe:** 50–56 Jahre · 1,73 m.
- **Körperbau:** Schlank bis mittel, ruhige aufrechte Haltung.
- **Gesicht:** Schmaler, würdevoller levantinischer Typ, gealterte Augenpartie, bedächtiger Ausdruck.
- **Haut:** Sonnengegerbte mittlere Olivenhaut (`#A77C5F`).
- **Haare / Bart:** Grau melierter mittellanger Vollbart (`#5B554E`), schlichtes geknotetes helles Leinenkopftuch/Kappe (`#BEB2A2`) über grauem Haar.
- **Kleidung (mit Hex-Werten):**
  - Knöchellange, gerade geschnittene Tunika aus grober grau-taupefarbener Wolle (`#8B7F71`) mit halblangen Ärmeln und verstaubtem Saum.
  - Schmaler dunkelbrauner Stoffgürtel (`#5B493C`), schlichte braune Ledersandalen (`#634B39`).
- **Requisiten:** Trägt ein schmales behauenes Holzbrett oder eine kleine zusammengerollte Bastmatte (`#9E886D`).
- **Haltung:** Gemächlicher Gang oder ruhiges Stehenbleiben nahe der Werkstatt (`Passerby_Walk`).
- **Referenzen:** `npc_passerby_1_sheet.jpg`, `npc_passerby_1_face_front.jpg`, `npc_passerby_1_face_3quarter.jpg`.

#### 9. `NPC_Passerby_2` (Nachbarin – Hof-Hintergrund links / Gasse)
- **Vorbild in `Konzeptbild.jpg`:** Die stehende Frau in sandfarbenem Überwurf und langer brauner Tunika links hinter dem Brunnen.
- **Alter & Größe:** 26–30 Jahre · 1,69 m (größte Frau im Hof, markant schlanke Silhouette).
- **Körperbau:** Hochgewachsen, schmal-sehnig, lange Gliedmaßen, zügiger alltäglicher Gang.
- **Gesicht:** Längliches, schmal-kantiges Gesicht mit feinem spitzerem Kinn, gerade schmale Nase, haselnussbraune mandelförmige Augen.
- **Haut:** Hellere mediterrane Olivenhaut (`#C49C81`) mit feinen natürlichen Sommersprossen über Nasenrücken und Wangen.
- **Haare / Bart:** Dunkles Haar zu einem Zopf im Nacken geflochten (hinten unter dem asymmetrischen Tuch sichtbar).
- **Kleidung (mit Hex-Werten):**
  - Langes, asymmetrisch über eine Schulter geworfenes Leinenkopftuch in gedämpftem Sand-Taupe (`#B9AA96`).
  - Knöchellange Tunika aus grobem dunklerem Umbra-Taupe (`#7D6B5A`) mit weiten halblangen Ärmeln, schmaler dunkelbrauner Stoffgürtel (`#554539`), staubiger ausgefranster Saum.
  - Schlichte braune Ledersandalen (`#674E3C`).
- **Requisiten:** Kleiner geflochtener Tragekorb (`#A58F73`) oder gefaltetes ungefärbtes Leinenbündel auf der Hüfte.
- **Haltung:** Aufrechter, geschäftiger Alltagsgang durch den Hof (`Passerby_Walk`).
- **Referenzen:** `npc_passerby_2_sheet.jpg`, `npc_passerby_2_face_front.jpg`, `npc_passerby_2_face_3quarter.jpg`.

#### 10. `NPC_Passerby_3` (Junger Träger / Nachbar – Hof-Hintergrund Mitte/Rechts)
- **Vorbild in `Konzeptbild.jpg`:** Die Hintergrundfiguren im Hofdurchgang hinter dem Brunnen (ergänzt die Alters- und Farbvielfalt durch gedecktes Indigo).
- **Alter & Größe:** 22–27 Jahre · 1,72 m.
- **Körperbau:** Drahtig, schmal, beweglich.
- **Gesicht:** Junges, offenes levantinisches Gesicht, kräftige Augenbrauen, wache braune Augen, noch ohne tiefe Falten.
- **Haut:** Sonnengebräunte Olivenhaut (`#B28567`).
- **Haare / Bart:** Kurzes, dichtes, leicht gelocktes schwarzbraunes Haar (`#261F1A`), leichter kurzer Bartflaum/Stoppelbart.
- **Kleidung (mit Hex-Werten):**
  - Knielange, kurzärmelige Tunika aus verblasstem, gedecktem Indigo-Leinen (`#627182`, leicht ausgewaschen an Schultern `#748496`, staubiger Saum).
  - Einfaches gedrehtes Hanfseil als Gürtel (`#9E8B70`).
  - Abgelaufene flache Ledersandalen (`#644B38`).
- **Requisiten:** Kleiner verschnürter Leinensack (`#B8AA97`) über der Schulter oder einfacher Tonkrug.
- **Haltung:** Zügiger, leichter Schritt durch den hinteren Hofbereich (`Passerby_Walk`).
- **Referenzen:** `npc_passerby_3_sheet.jpg`, `npc_passerby_3_face_front.jpg`, `npc_passerby_3_face_3quarter.jpg`.

---

## 4. Kamera-Look-Regeln (Smartphone-Story-Perspektive)

Die Kamera simuliert eine **aktuelle Smartphone-Hauptkamera (1×-Weitwinkel)** in der Hand eines Besuchers, der eine Story im 9:16-Hochformat filmt.

### 4.1 Brennweite, Blickwinkel & Perspektive

| Parameter | Verbindlicher Wert | Begründung / Umsetzung in Three.js |
|---|---|---|
| **Brennweite (KB-Äquivalent)** | **~26 mm** | Entspricht der typischen 1×-Hauptkamera moderner Smartphones (iPhone / Pixel / Galaxy) |
| **Vertikales FOV (9:16 Hochformat)** | **`68°`** (Toleranz `66°–70°`) | Bei 26 mm KB (36 × 24 mm) liegt das lange Seiten-FOV bei ~69,4°. Da im 9:16-Hochformat die vertikale Bildachse die lange Achse ist, liefert `PerspectiveCamera.fov = 68` den authentischen, leicht offenen Smartphone-Weitwinkel ohne Fischaugen-Verzerrung (horizontales FOV im 9:16-Streifen ≈ 42,5°) |
| **Desktop-Breitbild-Rahmung** | Zentraler 9:16-Sucher mit identischem 68°-vFOV | Gemäß `PROJEKT_BIBEL.md` §11 füllt die Szene den Bildschirm; nur der Bereich *außerhalb* des zentralen Smartphone-Rahmens wird weich unscharf + leicht entsättigt |
| **Augenhöhe** | **`1,62 m`** über Navmesh-Boden | Verbindlich laut `PROJEKT_BIBEL.md` §4 & §11 (`player.eyeHeight = 1.62`) |
| **Near / Far Clip** | `0.12 m` / `120 m` | Verhindert Z-Fighting auf Mobil-GPUs, erlaubt nahe Detail-Aufnahmen an Trog/Krug |
| **Handheld-Bewegung** | Minimal beim Gehen (`±1,2 cm` vertikal, `±0,35°` Roll); Stillstand nahezu ruhig (`±0,15°` Mikro-Atmung) | Authentisches Handgefühl, **vollständig abschaltbar** über Barrierefreiheits-Option „Bewegung reduzieren“ |

### 4.2 Schärfentiefe, Belichtung & Tonemapping

- **Schärfentiefe (DOF):** **Unendlich / tief scharf** — kleine Smartphone-Sensoren (1/1.3" bis 1/1.7") bilden bei 26 mm alles von ~0,8 m bis zum Horizont scharf ab. Sowohl `NPC_Messenger` im Vordergrund als auch der Brunnen und die Obergeschosse im Hintergrund bleiben gestochen scharf (genau wie in `Konzeptbild.jpg`).
- **Weißabgleich & Belichtung:** Neutrales Tageslicht (~5600 K), **AgX Neutral** (oder neutrales ACES Filmic ohne Kontrast-/Sättigungs-Boost). Belichtung so justiert, dass sonnenbeschienener Kalkstein bei sRGB `#C9BDAE–#D6CCC0` landet (keine ausgebrannten weißen Flächen, keine abgesoffenen tiefschwarzen Schatten).
- **Antialiasing & AO:** SMAA (Medium/High) und dezentes GTAO (nur High/Ultra) für glaubwürdige Kontaktschatten an Sandalen, Körben und Krügen.

### 4.3 Verbotene Kino- & Gaming-Effekte (Checkliste für Gates)

Die folgenden Effekte sind in der gesamten App (Live & HQ-Export) **strikt verboten**:

- ❌ **God Rays / Lichtschächte**
- ❌ **Kunstnebel / atmosphärischer Dunst / Höhen-Fog im Hof**
- ❌ **Bloom / Glühen auf hellen Flächen**
- ❌ **Bokeh / Depth of Field (DOF)** im Sucherbild
- ❌ **Color Grading / LUTs** (kein Teal-Orange, kein warmes „Bibel-Sepia“, kein Vintage-Filter)
- ❌ **Vignette** (keine abgedunkelten Bildecken)
- ❌ **Lens Flare / Anamorphic Streaks / Chromatic Aberration**
- ❌ **Filmkorn / künstliches Rauschen**
- ❌ **24-fps-Stottern oder starker Motion Blur** (flüssige 30/60 FPS wie echte Handy-Videos)
- ❌ **Pathetische Hintergrundmusik** (nur authentischer räumlicher Hof-O-Ton)
