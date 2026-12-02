# ostern-live.de – Konzept für eine hochwertige Demo (Szene „Hof am Brunnen“)

Ziel: **Präsentations-Demo bis 31.01.2027** in der Qualität der späteren Vollversion; Vollversion mit mehreren Szenen zu **Ostern (28.03.2027)**.
Die technischen Verträge für alle Agenten stehen in [PROJEKT_BIBEL.md](./PROJEKT_BIBEL.md). Die fertigen Prompts findest du in [ostern-live_Agenten-Prompts.md](./AGENTEN_PROMPTS.md).

---

## 1. Befund: Warum der erste Wurf nicht überzeugt

Ziel-Referenz: siehe `../Konzeptbild.jpg` im Projektstamm.

| Problem | Ursache | Lösung im neuen Plan |
|---|---|---|
| Gelb-orange, „plastikhafte“ Steinwände, sichtbare Textur-Wiederholung | eine Textur hochskaliert, kein Licht-Baking, kein Weißabgleich | Licht in Cycles backen, neutrale Kalkstein-Materialien mit Variation/Schmutz, Art-Bible |
| Menschen wirken wie Schaufensterpuppen | echtes MPFB2-Addon war in Blender 5.3 gar nicht installiert (nur rohes `base.obj` + 4 Targets), keine Mimik, kein Lippensync, Standard-Animationen | echtes MPFB2-Extension-Setup (auf `G:`) + Poren-Haut/Haarkarten/Cloth-Sim + Visemes/Rhubarb + Video-Mocap |
| Flaches Licht, keine Kontaktschatten | nur Echtzeitlicht ohne AO/Bounce | Lightmaps + Figurenschatten + Light-Probe |
| Roboterhafte Stimmen | edge-tts | Gemini-TTS mit Regieanweisungen |
| Alles in einer 950-Zeilen-`main.ts`, keine Szenen-Struktur | Ein-Prompt-Bau ohne Architektur | Modulare Engine + Szenen-Pakete (für weitere Szenen) |
| Blender-Masterdateien nicht versioniert/gesichert | `blender/` in `.gitignore` | Backup in Google Drive (2 TB im AI-Pro-Abo) |

**Kernursache:** Alles wurde in *einem* Durchlauf von *einem* Modell gebaut – ohne Art-Direction, ohne Zwischen-Freigaben, ohne Arbeitsteilung. Der neue Plan arbeitet in **Meilensteinen mit Sicht-Gates**.

---

## 2. Getroffene Entscheidungen (aus unserem Interview)

| Thema | Entscheidung |
|---|---|
| Zweck | Präsentation für Unterstützer/Gemeinden/Geldgeber Ende Jan. 2027 |
| Budget | Kostenlos versuchen, kleines Budget als Fallback (v. a. Tiere/Props) |
| Grafik | **Echtzeit Three.js (WebGPU + WebGL2-Fallback)** mit gebackenem Licht; automatische Qualitätsstufen nach Gerät & Bandbreite |
| HQ-Story-Export | **Sinnvoll, wird umgesetzt:** Live-Aufnahme sofort verfügbar; zusätzlich deterministisches Replay → Offline-Neurendering in „Ultra“ (1080×1920, ruckelfrei, Supersampling, weiche Schatten, AO) |
| Menschen | Alle mit **MPFB2**, professionell aufgewertet; Referenzblätter per Nano Banana Pro |
| Bewegungen | **Veo-Referenzvideos → Video-Mocap** (Rokoko Vision Free / GVHMR) + Mixamo |
| Stimmen | **Gemini-TTS** (AI Studio), austauschbar gegen echte Sprecher |
| Backend | **Keins**: Cloudflare Pages + R2 + cookielose Web Analytics; Architektur andockfähig |
| Steuerung | Tippen-zum-Gehen + Gyroskop, Wischen als Fallback, **kein Joystick** |
| Funktionen | Erkunden/Lauschen, Charisma-Dialoge mit Lippensync, Live- + HQ-Aufnahme, Editor/Archiv/WhatsApp, Demo-Clip, Desktop-Smartphone-Rahmen |
| Drehbuch | Neon entwirft (Ink), du + ggf. Theologe gebt frei |
| Zielgeräte | Mittelklasse-Android + iPhone ≥ 12, 30 FPS stabil, ≤ 15 MB bis spielbar |
| AI Studio | per GitHub mit dem Repo verbunden, pusht auf `main` |

---

## 3. Frameworks & Werkzeuge

Vollständig in [PROJEKT_BIBEL.md §2](./PROJEKT_BIBEL.md). Kurzfassung:

- **App:** Vite · TypeScript · Three.js `WebGPURenderer` · React 19 + Zustand (nur UI) · three-mesh-bvh · recast-navigation · inkjs · idb · Mediabunny/WebCodecs · vite-plugin-pwa · Vitest/Playwright
- **3D:** Blender 5.3 + Blender-MCP · MPFB2 · Cycles-Lightmap-Baking · gltf-transform (Meshopt + KTX2) · Rokoko Vision/GVHMR · Mixamo
- **KI-Medien (AI Studio / Gemini-App mit AI Pro):** Nano Banana Pro (Referenzblätter, Texturvorlagen, Sticker) · Gemini-TTS (Stimmen) · Veo 3.1 (Mocap-Referenzvideos, optional Teaser) · Lyria wird *nicht* gebraucht (keine Musik erwünscht)
- **Audio:** Rhubarb Lip Sync · ffmpeg · Freesound (CC0) · Sonniss GDC-Bundles (lizenzfrei)
- **Betrieb:** Cloudflare Pages/R2/Web Analytics · GitHub · Google Drive (Rohdaten-Backup)

> [!NOTE]
> Kein Unreal, kein Pixel-Streaming, kein Gaussian Splatting: Splats sähen zwar sofort „fotoecht“ aus, sind aber schwer editierbar, groß und vertragen sich schlecht mit beleuchteten Figuren und dem HQ-Neurendering. Gebackenes Licht auf sauberem Mesh liefert auf Mittelklasse-Handys das beste Verhältnis aus Realismus und Performance.

---

## 4. Assets (grob)

| Gruppe | Inhalt | Quelle |
|---|---|---|
| Architektur-Kit | modulare Kalkstein-Quaderwände, Lehmputz, Holzstürze, Türen, Fenstergitter, Außentreppen, Dachbalken, Vordächer, Brunnen, Steintrog | in Blender modelliert (Carbon), PBR von Poly Haven/ambientCG, Variation per Vertex-Color/Decals |
| Alltags-Props | Amphoren, Krüge, umgekippter Krug, Körbe, Säcke, Getreide, Werkbank, Hobel/Säge/Stemmeisen, Bretter, Späne, Eimer, Seile, Holzgestell, Hocker, Matten, Steine, Pflanzen/Weinrebe | selbst modelliert + Poly Haven; Sketchfab CC0/CC-BY gezielt |
| Stoffe | Wäscheleinen mit Tüchern, Vordach-Planen, Kleidung | Blender-Cloth-Sim, gebacken |
| Menschen | 2 Helden + 8 Hintergrund-NPCs inkl. LODs, Haarkarten, Kleidung | MPFB2 + Nano-Banana-Referenzen |
| Tiere | 1 Ziege, 3–4 Hühner mit Idle-Loops | Sketchfab (CC-BY, realistisch, geriggt) – ggf. kleines Budget |
| Licht | neutrales Frühlings-HDRI, Sonne, gebackene Lightmaps (512/1K/2K) | Poly Haven + Cycles |
| Stimmen | ca. 35–45 Sprachzeilen, 6 Stimmen | Gemini-TTS |
| Ambient | Hofgemurmel, Wasserstrahl, Hühner, Ziege, Hobeln/Klopfen, Schritte, Brunnenseil, Wind/Tücher | Freesound CC0 / Sonniss |
| UI | Smartphone-Rahmen (SVG), Icons (Lucide), 3 Schriften (OFL), Story-Sticker, Auslöser-Sound | selbst erstellt / Nano Banana Pro |
| Mocap | 10–14 Veo-Clips (Botin gestikuliert, Mann erstarrt, Handwerker hobelt, Brunnen-Schöpfen, Lachen, Gehen, Getreide sortieren) | Veo → Rokoko Vision/GVHMR |

---

## 5. Meilensteine & Zeitplan

```mermaid
flowchart LR
  M0["M0 Fundament & Look-Spike (02.-08.12.)"] --> M2["M2 Umgebung (08.-23.12.)"]
  M0 --> M1["M1 Drehbuch, Stimmen, Referenzen (02.-16.12.)"]
  M0 --> M4["M4 App-Engine & Features (08.12.-17.01.)"]
  M1 --> M3["M3 Figuren & Animation (14.12.-14.01.)"]
  M2 --> M5["M5 Integration & Demo-Clip (12.-24.01.)"]
  M3 --> M5
  M4 --> M5
  M5 --> M6["M6 Geräte-QA, Politur, Deploy (20.-31.01.)"]
```

| # | Meilenstein | Ergebnis | Gate (deine Freigabe) |
|---|---|---|---|
| **M0** | Fundament & Look-Spike | Repo-Struktur, Szenen-Manifest, Pipeline-Gerüst, CREDITS, Backup; **Look-Spike**: eine Hofecke fertig texturiert + gebacken im Browser auf deinem Handy | Look-Spike-Screenshot neben Konzeptbild: „Ja, so soll es aussehen“ |
| **M1** | Drehbuch, Referenzen, Stimmen | Drehbuch + Ink-Dialogbaum, Art-Bible, Figuren-Referenzblätter, Veo-Clips, TTS-Stimmen + Lipsync | Drehbuch-Freigabe (mit Theologe), Stimmen-Casting anhören |
| **M2** | Umgebung | kompletter Hof inkl. Props, Tiere, Lightmaps, 3 Qualitätsstufen, Navmesh | Screenshots aus 5 festen Blickpunkten vs. Konzeptbild; Budgets eingehalten |
| **M3** | Figuren & Animation | 2 Helden (Nahaufnahme-tauglich) + 8 NPCs, Mocap-Animationen, Visemes | Nahaufnahme-Screenshots + kurzer Animations-Clip je Held |
| **M4** | App-Engine & Features | Modulare Engine, Qualitätsstufen, Tippen/Gyro, Dialoge, Audio-Mix, Live- + HQ-Export, Editor, Archiv, Teilen, Desktop-Rahmen | Feature-Checkliste auf Handy + Desktop |
| **M5** | Integration & Demo-Clip | echte Assets in der App, Demo-Choreografie (22 s), MP4 über HQ-Pfad | Demo-MP4 abnehmen |
| **M6** | QA, Politur, Deploy | Gerätetests, Performance, Barrierefreiheit, Impressum/Datenschutz, PWA-Präsentationsmodus, Live auf ostern-live.de | Generalprobe der Präsentation |

> [!IMPORTANT]
> M2/M3 (Carbon) und M4 (Neon) laufen **parallel**. Das funktioniert nur, weil M0 zuerst die Verträge (Szenen-Manifest, Node-/Clip-Namen, Budgets) festlegt. Bis echte Assets kommen, arbeitet die App mit dem Greybox-/Bestandsmodell.

---

## 6. Welches Modell macht was?

| Aufgabe | Modell | Wo | Begründung |
|---|---|---|---|
| Alles in Blender (Architektur, Props, Figuren, Kleidung, Rig, Animation-Retarget, Baking, LODs, Export) | **Carbon** | Antigravity + Blender-MCP | stärkstes 3D-Modell; teures Kontingent nur hier |
| App-Code (Engine-Refactor, Features, UI, HQ-Export) | **Neon** | **AI Studio** (pusht auf `main`) | gleich gut wie Carbon bei Code, deutlich mehr Kontingent |
| Drehbuch, Ink-Dialoge, TTS-Regieanweisungen, Art-Bible-Texte | **Neon** | AI Studio | gutes Deutsch, lange Kontexte, kostenlos im Kontingent |
| Referenzbilder, Texturvorlagen, Sticker | **Nano Banana Pro** | AI Studio / Gemini-App | |
| Mocap-Referenzvideos | **Veo 3.1** | Gemini-App/Flow (AI Pro) | |
| Stimmen | **Gemini-TTS** | AI Studio (oder API-Key in Skript) | |
| Lokale Integration nach AI-Studio-Pushes, Playwright-Tests auf deinem PC, Geräte-Debugging | **Neon** | Antigravity | braucht lokale Werkzeuge; kritischer als Routine |
| Pipeline-Läufe (TTS-Batch, ffmpeg, Rhubarb, gltf-transform, Demo-Render, Deploy) | **Hydrogen** | Antigravity | klar spezifizierte Routinejobs, Qualität hängt am Skript, nicht am Modell |
| Code-Reviews gegen die Bibel, Unit-Tests, Doku, Lizenzregister | **DeepSeek v4.1 Flash** | OpenCode | kostenlos; Review/Tests liefern bei klarer Vorgabe gleichwertige Qualität |

**Nicht an DeepSeek/Hydrogen geben:** 3D-Arbeit, Architekturentscheidungen, Drehbuch, HQ-Export-Kern (Qualitätsverlust wahrscheinlich).

---

## 7. Arbeitsablauf zwischen den Werkzeugen

```mermaid
sequenceDiagram
  participant AS as AI Studio (Neon)
  participant GH as GitHub main
  participant AG as Antigravity (Carbon/Hydrogen/Neon)
  participant OC as OpenCode (DeepSeek)
  participant DU as Du
  AS->>GH: Feature-Commit (src/**)
  AG->>GH: git pull --rebase
  AG->>AG: Assets/Pipeline (blender, public/scenes, pipeline)
  AG->>GH: Commit assets/pipeline
  OC->>GH: pull, Review + Tests (tests/**, docs/reviews/**)
  AG->>DU: Gate-Screenshots (Handy + Desktop)
  DU->>AS: Freigabe / Korrekturen
```

Regeln: **ein Bereich = ein Agent** (siehe Bibel §3), vor jeder Arbeit `git pull --rebase`, nach jedem Meilenstein Gate-Ordner `docs/gates/<M>/`.

---

## 8. Was dem Projekt bisher fehlte (und jetzt eingeplant ist)

1. **Art-Bible + Referenzboard** (historische Kleidung, Architektur, Farbwerte) – sonst rät jedes Modell anders.
2. **Szenen-Paket-Architektur** – Grundlage für alle weiteren Szenen; gemeinsame Figuren-/Prop-Bibliothek.
3. **Präsentationsmodus (PWA, offline vorgeladen)** – damit die Demo beim Vortrag ohne WLAN/Beamer-Probleme läuft.
4. **Lizenzregister `CREDITS.md`** (CC-BY-Nennungen, Gemini/Veo-Nutzungsbedingungen).
5. **Rechtliches:** Impressum + Datenschutzerklärung (DSGVO), cookielose Statistik → kein Cookie-Banner.
6. **Barrierefreiheit:** Untertitel standardmäßig, Schriftgröße, „Bewegung reduzieren“, Wisch-Alternative zum Gyroskop.
7. **Lade- und Fehlerbildschirme** (Fortschritt, kein WebGL/WebGPU, Stromsparmodus, Gyro verweigert).
8. **Performance-Messung** pro Gate (FPS, Draw Calls, Speicher) auf echten Geräten (Chrome Remote Debugging / Safari Web Inspector).
9. **Backup/Versionierung der Blender-Dateien** (aktuell ungesichert!) → Google-Drive-Sync des `blender/`-Ordners.
10. **Inhaltliche Prüfung** durch Theologe/Pastor vor der Vertonung.
11. **Kleine Landingpage** auf ostern-live.de (Demo starten, Teaser-MP4, Kontakt für Unterstützer).
12. **Arbeitsrechner-Engpässe:** C: hat nur 9 GB frei → Blender-Temp, npm-Cache und Mocap-Tools auf G: legen; GTX 1070 reicht fürs Baking (dauert, über Nacht).

## 9. Risiken

| Risiko | Gegenmaßnahme |
|---|---|
| MPFB2-Gesichter erreichen in Nahaufnahme nicht Konzeptbild-Niveau | Look-Spike in M0 mit *einem* Heldenkopf; bei Misserfolg Fallback: Kamera-Choreografie auf Halbtotale, oder kleines Budget für ein gekauftes Kopf-/Haut-Paket |
| Veo-Clips liefern unsaubere Mocap (Füße rutschen, Finger) | statische Kamera, Ganzkörper, neutraler Hintergrund im Veo-Prompt; Cleanup in Blender; Handposen aus Mixamo |
| AI-Studio-Pushes kollidieren mit lokalen Commits | strikte Bereichsaufteilung, `pull --rebase`, kleine Commits |
| WebGPU-/Safari-Eigenheiten | automatischer WebGL2-Fallback, Tests auf echtem iPhone ab M4 |
| HQ-Export auf schwachen Geräten zu langsam | Ultra-Parameter skalierbar (Subframes/Supersampling), Fortschritt + Hintergrund-Rendern |
| Zeitplan über Weihnachten | Puffer 22.12.–03.01. eingeplant; Baking-Jobs über Nacht |
