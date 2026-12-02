# ostern-live.de – Entscheidungslog (ADR / Decisions)

> Verbindliche Architektur-, Design- und Prozessentscheidungen gemäß `docs/PROJEKT_BIBEL.md`.
> Abweichungen von der Bibel müssen hier als neuer Eintrag (Status: `Vorschlag`) dokumentiert und vom Projektleiter freigegeben werden.

---

## DEC-001: Dokumentarischer Alltagsrealismus statt „Kino-Look“
- **Datum:** 02.12.2026
- **Status:** Freigegeben (Bibel §1)
- **Entscheidung:** Ego-Perspektive wie eine Smartphone-Story („Instagram-Story-Cam“). Helles, neutrales Frühlingstageslicht (~5600 K), hohe Schärfentiefe, staubige Oberflächen, ablenkende Alltagsfülle. **Verboten:** God Rays, Kunstnebel, Bloom, Bokeh/DOF, Color Grading/LUT, Vignetten, pathetische Musik, Low-Poly-/Comic-Stil.
- **Begründung:** Glaubwürdigkeit der Begegnung entsteht durch Kontrast in Verhalten und Tempo (lebendiger Hof vs. zwei stille Menschen am Trog), nicht durch filmische Effekte.

## DEC-002: Engine- & UI-Architektur (Three.js WebGPURenderer + React 19 DOM-UI)
- **Datum:** 02.12.2026
- **Status:** Freigegeben (Bibel §2)
- **Entscheidung:** Build mit Vite + TypeScript (`strict`). 3D-Loop bleibt Vanilla-TypeScript mit `WebGPURenderer` (automatischer WebGL2-Fallback, TSL/`NodeMaterial`, kein GLSL-`ShaderMaterial`, kein `react-three-fiber`). React 19 + Zustand ausschließlich für DOM-UI (Sucher, Dialoge, Editor, Archiv, Menüs).
- **Hinweis M0/M1:** `captureStream` / 2D-Canvas-Copy mit `WebGPURenderer` auf iOS Safari explizit prüfen; gekapselter `WebGLRenderer`-Fallback bleibt vorgesehen.

## DEC-003: Multi-Szenen-Paketformat (`scene.json`)
- **Datum:** 02.12.2026
- **Status:** Freigegeben (Bibel §4)
- **Entscheidung:** Jede Szene liegt eigenständig unter `public/scenes/<sceneId>/` und wird ausschließlich über `scene.json` beschrieben (`src/engine/sceneManifest.ts`, Schema in `public/scenes/scene.schema.json`). Gemeinsame Assets liegen unter `public/shared/`.
- **Begründung:** Ermöglicht parallele Arbeit mehrerer Agenten und spätere Erweiterung um weitere Oster-Szenen ohne Engine-Umbau.

## DEC-004: Asset- & Textur-Pipeline (Meshopt + KTX2 + Cycles Lightmaps)
- **Datum:** 02.12.2026
- **Status:** Freigegeben (Bibel §2, §6, §7)
- **Entscheidung:** Ablösung von Draco/WebP durch glTF 2.0 + **Meshopt** + **KTX2** (UASTC für Normal-/Occlusion-/Roughness-/Lightmaps, ETC1S für Albedo/BaseColor) + `EXT_mesh_gpu_instancing`. Statisches Umgebungslicht wird in Blender Cycles auf `UV1` gebacken; Echtzeit-Sonnenschatten nur für Figuren/bewegte Objekte. Drei Laufzeit-Qualitätsstufen (`low` 512 / `medium` 1K / `high` 2K) plus Offline-Preset `ultra` für HQ-Videoexport.
- **Begründung:** Kleinste Downloads (≤ 15 MB bis spielbar) und geringer GPU-Texturspeicher (≤ 180 MB Medium) auf Mittelklasse-Smartphones.

## DEC-005: Figuren-Pipeline (MPFB2 in Blender 5.3)
- **Datum:** 02.12.2026
- **Status:** Freigegeben (Bibel §8)
- **Entscheidung:** Alle Figuren basieren auf der offiziellen MPFB2-Extension in Blender 5.3 mit einheitlichem Standard-Skelett, CC0-Asset-Packs, Haarkarten (keine Partikelhaare), Cloth-simulierter Kleidung und ARKit-/Rhubarb-kompatiblen Gesichts-Shapekeys (`viseme_A..H`, `viseme_X`, Blinzeln, Ausdruck).

## DEC-006: Dialoge, Stimmen & Lippensync (Ink + Gemini TTS + Rhubarb)
- **Datum:** 02.12.2026
- **Status:** Freigegeben (Bibel §2, §9)
- **Entscheidung:** Dialoge werden in **Ink** (`content/scenes/<sceneId>/dialog.ink`) gepflegt und zu `dialog.json` kompiliert. Stimmen entstehen per Gemini TTS und sind über identische Audio-IDs 1:1 durch Studio-Sprecher ersetzbar. Lippensync erfolgt lokal und sprachunabhängig mit **Rhubarb Lip Sync** (`-r phonetic`).

## DEC-007: Video-Aufnahme & Offline-HQ-Export
- **Datum:** 02.12.2026
- **Status:** Freigegeben (Bibel §10)
- **Entscheidung:** Live-Aufnahme über 720×1280-Compositing-Canvas + `MediaRecorder` (max. 20 s) bei gleichzeitigem deterministischem Replay-Protokoll. HQ-Export rendert die Szene offline Frame für Frame im Ultra-Preset (1080×1920, 30 FPS) mit `OfflineAudioContext` und encodiert via WebCodecs `VideoEncoder` + Mediabunny zu MP4 (H.264/AAC). Lokale Speicherung ausschließlich privat in IndexedDB (`idb`).

## DEC-008: Steuerung ohne Joystick
- **Datum:** 02.12.2026
- **Status:** Freigegeben (Bibel §11)
- **Entscheidung:** Tippen/Klicken auf den Boden für Navmesh-Pfadfindung (`recast-navigation`), Umschauen per Gyroskop (mit sauberem iOS-Permission-Flow) bzw. Wisch-Geste / Maus-Drag. Kein virtueller Joystick. WASD nur als versteckter Desktop-Fallback.

## DEC-009: Hosting & Datenschutz (Cloudflare Pages + R2)
- **Datum:** 02.12.2026
- **Status:** Freigegeben (Bibel §2)
- **Entscheidung:** Statisches Hosting über Cloudflare Pages, große 3D-/Audio-Assets über Cloudflare R2, Reichweitenmessung über cookielose Cloudflare Web Analytics. Keine User-Accounts, kein eigenes Backend, Nutzer-Videos verlassen das Gerät nur auf explizite Share-Aktion.

## DEC-010: Speicherplatz-Regel am Arbeitsrechner (Laufwerk `G:`)
- **Datum:** 02.12.2026
- **Status:** Freigegeben (Bibel §3)
- **Entscheidung:** Da Laufwerk `C:` nur ~5–9 GB freien Speicher hat, liegen alle großen Tool-Daten, Caches und temporären Verzeichnisse zwingend auf Laufwerk `G:` (`G:\tools\`, `G:\tools\mpfb2_data`, `G:\tmp\blender`, `G:\tmp\npm-cache`).

## DEC-011: M0 Legacy-Bridge (`legacy/` + `scene.json`)
- **Datum:** 02.12.2026
- **Status:** Freigegeben (Meilenstein M0)
- **Entscheidung:** Bestehende Prototyp-Assets (`innenhof.glb`, `courtyard_ao.jpg`, Legacy-Audio, Legacy-Demo-MP4) werden nach `public/scenes/hof-am-brunnen/legacy/` und `public/shared/hdri/` verschoben, während `src/` zunächst nur Pfadanpassungen erhält. `public/scenes/hof-am-brunnen/scene.json` trägt `"legacy": true`, bis M1/M2 neue Bibel-§5-konforme Assets liefern.
