# ostern-live.de – Projekt-Bibel (verbindlich für alle Agenten)

> Dieses Dokument ist der **gemeinsame Vertrag** zwischen allen Agenten (Antigravity/Carbon, AI Studio/Neon, Hydrogen, OpenCode/DeepSeek).
> Wer davon abweichen will, schreibt einen Änderungsvorschlag in `docs/DECISIONS.md` und wartet auf Freigabe des Projektleiters.
> Stand: 05.12.2026 · Ziel: Präsentations-Demo bis 31.01.2027, öffentliche Vollversion (mehrere Szenen) zu Ostern (28.03.2027).

---

## 1. Vision & Look (nicht verhandelbar)

- Ego-Perspektive, als würde man mit dem Smartphone eine Instagram-Story filmen.
- **Dokumentarischer Alltagsrealismus** nach `Konzeptbild.jpg`: helles, neutrales Frühlingstageslicht, hohe Schärfentiefe, staubige, gealterte Oberflächen, ablenkende Alltagsfülle.
- **Verboten:** God Rays, Kunstnebel, Bloom-Glühen, Bokeh/DOF, Color Grading/LUT-Looks, Vignetten, pathetische Musik, Comic-/Low-Poly-Stil, gesättigte Gelb-Orange-Steintöne.
- Der Kontrast entsteht **nur durch Verhalten und Tempo**: der Hof lebt weiter, zwei Menschen am Trog stehen still.
- Historische Plausibilität (Judäa, 1. Jh.): Hofhaus (Insula-Prinzip) aus hellem, leicht grau-beigem Kalkstein, Lehmputz, flache Dächer mit Holzbalken + Lehmestrich, kleine Fensteröffnungen **ohne Glas** (Holzgitter/Läden), Leinen/Wolle in ungefärbten bis gedeckten Naturtönen (Beige, Grau, Braun, gedecktes Blau/Rost), Sandalen, Kopftücher. Keine Knöpfe, kein Metallgeschirr im Alltag, Keramik dominiert.

## 2. Technologie-Stack (fest)

| Bereich | Wahl | Begründung |
|---|---|---|
| Build | Vite + TypeScript (strict) | bestehend, schnell, AI-Studio-kompatibel |
| 3D-Engine | **Three.js `WebGPURenderer`** (automatischer WebGL2-Fallback), TSL-Postprocessing (`NodeMaterial`, **kein** GLSL-`ShaderMaterial`) | WebGPU auf modernen Mobilgeräten; im M0-Spike `captureStream`/2D-Canvas-Copy prüfen (gekapselter Fallback auf `WebGLRenderer`, falls iOS Safari hakt) |
| UI-Schicht | React 19 + Zustand (nur DOM-UI; 3D-Loop bleibt Vanilla-TS, **kein** react-three-fiber) | klare Trennung Engine/UI, von allen Modellen sicher beherrscht |
| Kollision/Raycast | `three-mesh-bvh` | performante Boden-/Wand-Raycasts |
| Navigation | `recast-navigation` (+ `@recast-navigation/three`) | Tippen-zum-Gehen mit Pfadfindung, NPC-Wege |
| Dialoge | **Ink** (`inkjs`, Autorentool Inky) | verzweigte Dialoge, für spätere Szenen von Autoren pflegbar |
| Assets | glTF 2.0 + **Meshopt** + **KTX2 (Basis UASTC/ETC1S)**, `EXT_mesh_gpu_instancing` | kleinste Downloads, GPU-komprimierte Texturen |
| Asset-Pipeline | Blender 5.3 + Blender-MCP, MPFB2, `@gltf-transform/cli`, KTX-Software (`toktx`) | |
| Qualitätserkennung | `detect-gpu` + Laufzeit-FPS-Regler + `navigator.connection` | automatische Stufen |
| Audio | Web Audio API (`THREE.PositionalAudio` + eigener Mixer mit Fokus/Ducking) | |
| Video | Live: `MediaRecorder`; HQ: **WebCodecs `VideoEncoder` + `Mediabunny`** (MP4 H.264/AAC) | |
| Speicher | IndexedDB via `idb` | privat, kein Server |
| Lippensync | **Rhubarb Lip Sync** (`-r phonetic`) → Viseme-JSON pro Sprachzeile | kostenlos, sprachunabhängig |
| Stimmen | **Gemini TTS** (AI Studio / Gemini API), später 1:1 durch echte Sprecher ersetzbar | |
| Offline/PWA | `vite-plugin-pwa` (Präsentationsmodus ohne WLAN) | |
| Tests | Vitest (Logik), Playwright (E2E, Screenshots, Performance-Traces) | |
| Hosting | Cloudflare Pages (App) + Cloudflare R2 (große Assets) + Cloudflare Web Analytics (cookielos) | kostenlos, kein eigenes Backend |

## 3. Repository-Struktur & Zuständigkeiten

```
docs/                         Bibel, KONZEPT.md, AGENTEN_PROMPTS.md, Art-Bible, DECISIONS.md, CREDITS.md
content/scenes/<sceneId>/     Quelltexte: drehbuch.md, dialog.ink, regie_tts.json
src/engine/                   Renderer, Qualitätsstufen, Loader, Szenen-Runtime, Licht
src/game/                     Spieler/Steuerung, Interaktion, NPC-Verhalten, Dialog-Runtime
src/media/                    Live-Recorder, HQ-Export (Replay), Editor, Archiv, Teilen
src/ui/                       React-Komponenten (Sucher, Dialog-UI, Editor, Archiv, Menüs)
public/scenes/<sceneId>/      scene.json, *.glb, lightmaps/, audio/, dialog.json (kompiliertes Ink)
public/shared/                szenenübergreifende Figuren, Props, Sounds
pipeline/                     Skripte: optimize_assets, generate_voices, lipsync, compile_ink, render_demo
mocap_src/                    Veo-Referenzvideos für Video-Mocap (1 Clip = 1 Datei, je ~2 MB, nicht in public/)
blender/        (nicht in Git) Master-.blend je Szene + shared_library.blend → Backup in Google Drive
exports/        (nicht in Git) gerenderte MP4s
```

> **Speicherplatz-Regel (Arbeitsrechner):** Laufwerk `C:` hat nur ~9 GB frei, `G:` ~98 GB. Alle großen Tool-Daten (MPFB2-Datenordner `G:\tools\mpfb2_data`, Blender-Temp `G:\tmp\blender`, Rhubarb/KTX `G:\tools\`, lokale Mocap-Rohdaten/FBX-Exporte) liegen zwingend auf `G:`. Die kompakten 720p-Referenzclips in `mocap_src/` (~2–3 MB je Clip, weit unter dem 25-MB-Limit) liegen direkt im Repo (`DEC-015`). `docs/AGENTEN_PROMPTS.md` dient nur dem Projektleiter als Vorlage – Agenten führen ausschließlich den im jeweiligen Chat übergebenen Einzelauftrag aus.

| Bereich | Hauptverantwortung |
|---|---|
| `src/**`, `index.html`, UI | Neon (AI Studio, pusht auf `main`) |
| `blender/**`, 3D-Assets in `public/scenes/**/*.glb`, Lightmaps | Carbon (Antigravity + Blender-MCP) |
| `pipeline/**`, Audio-/Lipsync-Dateien, Deploy | Hydrogen (Antigravity) |
| `content/**` | Neon (Entwurf) → Projektleiter (Freigabe) |
| Reviews, Tests, Doku | DeepSeek (OpenCode) – schreibt nur in `tests/**`, `docs/reviews/**` |

**Git-Regeln:** Vor jeder Arbeit `git pull --rebase`. Kleine, thematische Commits mit Präfix (`engine:`, `ui:`, `assets:`, `audio:`, `pipeline:`, `docs:`). Niemals Dateien eines anderen Bereichs ändern, ohne dass der Auftrag es verlangt. Keine Dateien > 25 MB in Git. Keine API-Keys im Repo (`.env` ist ignoriert).

## 4. Szenen-Paket-Format (Erweiterbarkeit für weitere Szenen)

Jede Szene ist ein eigenständiges Paket unter `public/scenes/<sceneId>/`. Die Engine lädt Szenen ausschließlich über `scene.json` (TypeScript-Typ + JSON-Schema in `src/engine/sceneManifest.ts`).

```jsonc
{
  "id": "hof-am-brunnen",
  "title": "Hof am Brunnen",
  "timeOfDay": "08:14",
  "location": "Jerusalem · Hof am Brunnen",
  "environment": {
    "tiers": { "low": "env_low.glb", "medium": "env_med.glb", "high": "env_high.glb" },
    "lightmaps": { "low": "lightmaps/512/", "medium": "lightmaps/1k/", "high": "lightmaps/2k/" },
    "lightmapIntensity": 1.0,
    "hdri": "../../shared/hdri/neutral_spring_1k.ktx2",
    "sun": { "direction": [-0.4, -0.8, -0.3], "intensity": 3.2, "color": "#fff6ea" }
  },
  "characters": [
    { "id": "NPC_Messenger", "asset": "chars/messenger.glb", "tierAssets": { "low": "chars/messenger_lod1.glb" },
      "spawn": "POI_Messenger", "defaultClip": "Messenger_Talk_Urgent_01", "voiceSet": "messenger", "role": "hero" }
  ],
  "zones": [ { "id": "WaterTrough", "poi": "POI_WaterTrough", "radius": 3.5, "ambient": ["water_pour_loop"] } ],
  "dialog": "dialog.json",
  "audio": { "voices": "audio/voices/voices_manifest.json", "ambient": "audio/ambient/ambient_manifest.json" },
  "player": { "spawn": "SPAWN_Player", "eyeHeight": 1.62 },
  "demo": "demo_timeline.json"
}
```

## 5. Namenskonventionen (Blender ⇄ glTF ⇄ Code)

| Präfix | Bedeutung |
|---|---|
| `ENV_*` | statische Architektur (Lightmap auf UV1/`TEXCOORD_1`) |
| `PROP_*` | Props; Wiederholungen als GPU-Instanzen |
| `NPC_*` | Figuren (Armature + Meshes), z. B. `NPC_Messenger`, `NPC_Listener`, `NPC_Well_1..3`, `NPC_Carpenter`, `NPC_Grain`, `NPC_Passerby_1..3` |
| `ANIMAL_*` | Tiere (`ANIMAL_Goat`, `ANIMAL_Chicken_1..3`) |
| `COL_*` | unsichtbare Kollisionsgeometrie |
| `NAV_*` | Quellgeometrie für die Navmesh (begehbarer Boden) |
| `POI_*` | Empties für Zonen, Spawnpunkte, Blickziele |
| `CAM_*` | Kameramarker für den Demo-Clip |
| `AUDIO_*` | Empties für räumliche Klangquellen |
| `SPAWN_Player` | Startposition (+ Blickrichtung) |

**Animations-Clips:** `<Rolle>_<Aktion>[_<Variante>]`, z. B. `Messenger_Talk_Urgent_01`, `Messenger_Turn_To_Camera`, `Listener_Frozen_Breath`, `Listener_Look_Pitcher`, `Carpenter_Plane_Loop`, `Well_Draw_Water`, `Well_Chat_Laugh`, `Grain_Sort_Loop`, `Passerby_Walk`, `Goat_Idle`, `Chicken_Peck`.

**Gesichts-Shapekeys (alle sprechenden Figuren):** `viseme_A … viseme_H`, `viseme_X` (Rhubarb-Mundformen), dazu `eyeBlink_L`, `eyeBlink_R`, `browInnerUp`, `browDown`, `mouthSmile`, `mouthFrown`, `jawOpen` (ARKit-kompatible Namen).

**Audio-IDs:** `<speaker>_<kontext>_<nn>`, z. B. `messenger_react_01`. Datei: `public/scenes/<sceneId>/audio/voices/<id>.mp3` + `<id>.lipsync.json`.

## 6. Qualitätsstufen & Budgets

| Stufe | Zielgeräte | Renderauflösung | Schatten | Post | Env-Texturen | Figuren |
|---|---|---|---|---|---|---|
| **Low** | ältere Geräte, Stromsparmodus | DPR 1.0, dynamisch bis 0.7 | Lightmap + Blob-Schatten | keine | 512 | LOD1/LOD2 |
| **Medium** (Referenz: Galaxy A54/A55, Pixel 7a, iPhone 12) | 30 FPS stabil | DPR 1.5, dynamisch | Lightmap + Echtzeit-Sonnenschatten für Figuren (1024, lokaler 3–4-m-Gesichts-Frustum) | SMAA | 1K | Helden LOD0 nah / LOD1 fern · Nebenfiguren LOD0 nah / LOD1 mittel / LOD2 fern |
| **High** | aktuelle Flaggschiffe, Desktop | DPR 2.0 | 2048, weich | SMAA + GTAO | 2K Hauptbereich | LOD0 |
| **Ultra** (nur HQ-Export, offline) | jedes Gerät, nicht in Echtzeit | 1080×1920, 2× Supersampling | 4096, weich | GTAO hoch, SSR auf Wasser, 8 temporale Subframes | 2K | LOD0 überall |

- Stufe wird beim Start per `detect-gpu` + Netz (`effectiveType`, `saveData`) gewählt und zur Laufzeit per FPS-Regler (Auflösung zuerst, dann Effekte) angepasst. Nutzer kann manuell überschreiben.
- **Budgets Medium:** sichtbare Dreiecke ≤ 300k, Draw Calls ≤ 150, GPU-Texturspeicher ≤ 180 MB.
- **Polygone:** Helden LOD0 ≤ 32k (inkl. Kleidung/Haar), LOD1 ≤ 12k · Realistische Nebenfiguren LOD0 ≤ 20k (Nahbereich), LOD1 ≤ 10k (4–12 m), LOD2 ≤ 3k (> 15 m) · Umgebung Medium ≤ 150k.
- **Download:** bis spielbar ≤ 15 MB (Low/Medium-Basis), Medium komplett ≤ 45 MB, High ≤ 90 MB; Rest wird nachgestreamt.

## 7. Licht-Pipeline

- Umgebung: Licht (Sonne + HDRI-Himmel + Bounce + AO) in **Blender Cycles auf UV1 gebacken** → Lightmaps (KTX2). Kein Echtzeit-Schatten für statische Geometrie. Bewegliche `PROP_*`-Objekte erhalten eine eigene gebackene Objekt-AO (`occlusionTexture`) auf UV0.
- Reflektierende Wasserflächen (Steintrog, Brunnen): lokale gebackene **Umgebungs-Reflection-Probe (CubeMap / PMREM)** direkt an der Wasserposition, damit heller Himmel vs. verschattete Kalksteinwand realistisch im Wasser spiegeln.
- Figuren & bewegte Objekte: Sonne als `DirectionalLight` mit **dediziertem lokalem `1024×1024`-Schatten-Frustum (3–4 m Radius um die nahe Dialog-Figur / Spieler)** für echte Selbstverschattung im Gesicht (Kopftuchkante, Augenhöhlen, Nase, Oberlippe) sowie Schatten auf dem Boden-Shadowcatcher; indirektes Licht über Light-Probe (L2-SH aus HDRI + gebackener Hof-Umgebung).
- Weißabgleich neutral (Tageslicht ~5600 K), Belichtung so, dass Kalkstein hell-grau-beige wirkt (Referenz: Konzeptbild), ACES/AgX-Tonemapping neutral, **kein Grading**.

## 8. Figuren-Spezifikation (einheitlicher Fotorealismus für alle 10 Personen — 100 % Open-Source)

- **Kein Stilbruch zwischen Helden und Nebenfiguren:** Alle 10 Figuren nutzen **dieselbe 100 % offene Charakter-Pipeline** und **dasselbe einheitliche Master-Skelett** (Details siehe `docs/DECISIONS.md` `DEC-012` & `DEC-014`). Die Budget-Skalierung erfolgt ausschließlich über LODs (`LOD0`/`LOD1`/`LOD2`) und Textur-Tiers (`2K` Heldenkopf / `1K` Nebenfiguren-Kopf + geteilte Kleidungs-Atlanten).
- **100 % Open-Source-Pipeline (`DEC-014`, 0 € & GitHub-/EU-kompatibel):**
  1. **Hochauflösende 3D-Kopf- & Gewand-Sculpts inkl. PBR** aus den Charakter-Referenzen (`docs/art/refs/characters/`) via **`Microsoft TRELLIS.2-4B` (MIT-Lizenz)** (O-Voxel, native Albedo/Roughness/Metallic/Opacity; nutzbar über den kostenlosen offiziellen Hugging Face Space `huggingface.co/spaces/microsoft/TRELLIS.2` oder Cloud-GPU), optional ergänzt durch **`Hi3DGen` / `Direct3D-S2`** (MIT) sowie **Delighting** via **`Marigold V2` / `Lotus`** (Apache 2.0) bzw. **`StableDelight`**.
  2. **Saubere Animations-Topologie & Bake in Blender 5.3:** Unser topologie-identisches **CC0-Master-Kopf- & Körper-Template** (*Blender Studio Human Base Meshes CC0*, dedizierte **1:1-Kopf-UV-Insel**, alle 16 Rhubarb/ARKit-Shapekeys, 56-Bone-Master-Skelett; optional ergänzt um **Meta `MHR` (Apache 2.0)** und **`UniRig` (MIT)**) wird per **Shrinkwrap + Multires** auf den `TRELLIS.2`-Sculpt angepasst; Albedo, Roughness & Tangent-Space-Normals werden in Cycles (`Selected to Active`) sauber auf die 1:1-Master-UV gebacken.
- **Gesichts- & Augen-Realismus:** Reife, asymmetrische levantinische Gesichtszüge nach Figurenkarten, gebackene + CC0-Mikroporen-/Fältchen-Normals, natürliche Haut-Farbzonen + dezenter TSL-Terminator-Warmton (kein echtes Echtzeit-SSS), ausmodellierte Lidkante & Tränenkarunkel, dunkle obere **Lid-Occlusion-Karte** (gegen unnatürlich leuchtende Augen), feuchte Cornea (`IOR 1.376`) und realistisch abgedunkelte Mundhöhle mit natürlichen Zähnen.
- **Haare & Kleidung:** Sichtbarer Haaransatz bzw. Unterhaube unter dem Kopftuch (Haarkarten mit Alpha, keine Partikelhaare); mehrlagig drapierte Kleidung des 1. Jh. (aus `TRELLIS.2`-Faltenwurf-Vorlage + Blender-Retopo/Cloth-Sim) mit grober Leinen-/Woll-Webstruktur-PBR (`Poly Haven CC0`), Falten-AO und Staub am Saum – niemals glatte, texturlose Hüllen.
- **Rig & Animationen:** Einheitliches Master-Skelett für alle 10 Figuren (Animationen 100 % teilbar), alle 16 Rhubarb-/ARKit-Gesichts-Shapekeys gemäß Abschnitt 5 (einmal auf dem Master-Kopf gebaut und topologie-identisch geteilt). Video-Mocap aus Veo-Referenzvideos (Rokoko Vision Free / GVHMR), ergänzt durch Mixamo; Blickrichtung (Kopf/Augen) wird zur Laufzeit per Look-At überlagert.
- **Lizenz-Schutz (zwingend, 100 % Open-Source & EU-konform):** Keine Non-Commercial-Assets (*3DScanStore Free*, *FLAME/SMPL-X-NC*, *Alibaba LAM/LHM++* wegen FLAME/SMPL-X-Abhängigkeit, *Meshy/Tripo Free*), keine EU-ausgeschlossenen Lizenzen (**kein Tencent Hunyuan3D 2.x/3.x** wegen EU/UK-Ausschluss!) und keine proprietären EULA-Assets (*MetaHuman*, *Reallusion CC4*).

## 9. Dialog-, Audio- & Untertitel-Spezifikation

- Dialoge in Ink. Tags pro Zeile: `# speaker:NPC_Messenger # audio:messenger_react_01 # anim:Messenger_Talk_Urgent_01 # look:camera # emotion:atemlos`.
- Kein Dialog endet in Ablehnung oder Sackgasse; jede Figur reagiert individuell auf das „seltsame Gerät“.
- Räumlicher Mix: Hofgemurmel überall präsent; Gesprächszonen werden bei Annäherung (< 3,5 m) und Blickrichtung fokussiert (Ducking der Umgebung um ~6 dB). Untertitel standardmäßig an.
- Voice-Manifest pro Szene: `id, speaker, text, file, duration, emotion, source ("gemini-tts"|"studio")`. Austausch durch echte Sprecher = Datei mit gleicher ID ersetzen + `pipeline/lipsync` erneut laufen lassen.

## 10. Story-Aufnahme & HQ-Export

- **Live (schnell):** fester 720×1280-Compositing-Canvas, `MediaRecorder` (mp4/avc1 bevorzugt, sonst webm), max. 20 s, sofort im Editor.
- **Parallel wird ein deterministisches Replay-Protokoll gespeichert:** pro Frame Kamera-Pose, Zeitstempel, Dialog-/Audio-Ereignisse, Animationszeiten, Zufallsseed, Editor-Overlays.
- **HQ-Export (langsam, beste Qualität):** Szene wird offline Frame für Frame im Ultra-Preset neu gerendert (1080×1920, 30 FPS, ruckelfrei unabhängig von der Live-Framerate), Audio per `OfflineAudioContext` sauber neu gemischt, Encoding via WebCodecs + Mediabunny zu MP4 (H.264 High/AAC). Fortschrittsanzeige, abbrechbar, läuft auch auf Mittelklasse-Handys (Ziel: ≤ 3 min für 20 s).
- Overlays (Text, Sticker, Untertitel) werden in beiden Varianten eingebrannt.

## 11. Steuerung

- **Mobil:** Tippen auf den Boden → Spieler geht per Navmesh-Pfad dorthin (dezenter Zielring). Umschauen über **Gyroskop** (iOS-Permission-Dialog sauber). Wisch-Geste korrigiert/ersetzt das Gyroskop (Fallback, wenn verweigert/nicht vorhanden). **Kein Joystick.**
- **Desktop:** Klick auf den Boden → gehen; Maus-Drag → umschauen; WASD als versteckter Komfort-Fallback.
- Augenhöhe 1,62 m, sanfte Handheld-Bewegung beim Gehen (abschaltbar: „Bewegung reduzieren“).
- Breitbild: Szene füllt Bildschirm, außerhalb des 9:16-Streifens weich unscharf + leicht entsättigt, in der Mitte realistischer Smartphone-Rahmen mit der gesamten Story-UI.

## 12. Qualitäts-Gates (Definition of Done)

Jeder Meilenstein gilt erst als fertig, wenn:
1. Screenshots (Blender-MCP `look` bzw. Playwright 390×844 + 1280×720) neben dem Konzeptbild abgelegt in `docs/gates/<meilenstein>/` und vom Projektleiter freigegeben sind.
2. Budgets aus Abschnitt 6 gemessen und eingehalten sind (Messprotokoll im Gate-Ordner).
3. `npm run lint`, `npm run test` und `npm run build` fehlerfrei durchlaufen.
4. `docs/CREDITS.md` alle neuen Fremd-Assets mit Lizenz & Quelle enthält.
