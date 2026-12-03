# Architektur-Dokumentation — ostern-live.de

Diese Dokumentation beschreibt die modulare Multi-Szenen-Engine, den Datenfluss zwischen 3D-Laufzeit und React-19-Oberfläche, die Steuerung auf Smartphone und Desktop sowie das Hinzufügen neuer Szenen gemäß `docs/PROJEKT_BIBEL.md` und `docs/DECISIONS.md` (insbesondere `DEC-002`, `DEC-008`, `DEC-012`, `DEC-013`).

---

## 1. Modulübersicht (`src/`)

Die Codebasis trennt strikt zwischen 3D-Engine (Vanilla TypeScript, kein React), Spiellogik, Medien-/Export-Pipeline und DOM-UI (React 19 + Zustand):

### `src/engine/` — Rendering, Taktung, Assets & Szenen-Laufzeit
- **`clock.ts`**: Zentrale austauschbare Engine-Uhr (`EngineClock`: `realtime` | `fixed-step`) und deterministischer Mulberry32-PRNG (`SeededRng` mit unabhängigen `.fork()`-Streams). Sämtliche Subsysteme (Animationen, Wasser-TSL-Shader, Partikel, NPC-Blinzeln, Audio-Scheduling, Demo-Zeitachse, Sensor-Watchdog, Handheld-Bewegung) beziehen Zeit und Zufall ausschließlich hierüber — Grundlage für bitgenauen Offline-HQ-Export.
- **`renderer.ts`**: Kapselt `WebGPURenderer` (`three/webgpu`) mit automatischem WebGL2-Fallback sowie einem klassischen `THREE.WebGLRenderer`-Ausweichpfad (`?renderer=webgl`, iOS-Safari-`captureStream`-Fallback oder Software-WebGL). Konfiguriert neutrales `AgX`-Tonemapping ohne Bloom/DOF/Vignette/Grading und zählt über `countVisibleRenderStats()` frustum-gecullte Draw Calls und Triangles unabhängig von WebGPURenderer-Zählfehlern.
- **`materials.ts`**: Ausschließlich TSL-`NodeMaterial`s (`three/tsl`, kein klassisches GLSL-`ShaderMaterial` und kein `onBeforeCompile`) für Himmel, Wasserfläche, Wasserstrahl, UV1-Lightmap-Integration inkl. TSL-Normal-Rekonstruktion (`normalMap` / `dFdx` / `dFdy`) und Legacy-Ground-AO.
- **`lighting.ts`**: Licht-Setup aus `scene.json` — lokales Echtzeit-Sonnenschatten-Frustum (1024/2048/4096 px, 3–4 m Radius, Texel-gesnappt, folgt dynamisch der nächsten Dialog-Figur bzw. dem Spieler), L2-SH-`LightProbe`, HDRI-PMREM, lokale Reflection-Probes für Wasserflächen (gebackene Textur oder lokaler `CubeCamera`-PMREM-Capture) sowie Low-Tier-Blob-Schatten.
- **`quality.ts`**: Qualitätsstufen (`low` / `medium` / `high` / `ultra`) nach Bibel §6 — Start-Erkennung via `detect-gpu` + `navigator.connection` (`effectiveType`, `saveData`) und `RuntimeFpsRegulator` (senkt bei Last zuerst die Auflösung/DPR, erst danach Post-Effekte/Schatten).
- **`lodManager.ts`**: Distanzbasiertes LOD-Management mit ±0,75 m Hysterese für alle 10 realistischen Personen (`hero`: LOD0/1; `npc`/`passerby`: LOD0/1/2; `animal`: LOD0/1/2).
- **`assetLoader.ts`**: `GLTFLoader` mit `MeshoptDecoder`, `KTX2Loader` (Basis-Transcoder via Vite-Plugin unter `/basis/`) und `DRACOLoader` (Legacy-Kompatibilität), Fortschritts-Callbacks sowie progressivem Nachladen (erst spielbares Basis-Tier <= 15 MB, danach optionales Tier-Upgrade).
- **`sceneManifest.ts`**: Laufzeit-Parser & URL-Resolver für `public/scenes/<sceneId>/scene.json` (inkl. `../../shared/...`-Auflösung und Bibel-§5-Präfix-Konstanten).
- **`sceneRuntime.ts`**: Datengetriebene Szenen-Laufzeit — lädt Assets ausschließlich über `scene.json`, indexiert alle Knoten-Präfixe (`ENV_*`, `PROP_*`, `NPC_*`, `ANIMAL_*`, `COL_*`, `NAV_*`, `POI_*`, `CAM_*`, `AUDIO_*`, `SPAWN_Player`), bindet Lightmaps, Reflection-Probes, Partikel, `AnimationMixer` und den `CharacterLodManager`.
- **`appController.ts`**: Vanilla-TS-Orchestrator (`EngineAppController`), der den Render-Loop betreibt und über das schmale Callback-Interface `EngineUiBridge` gedrosselt UI-Zustände meldet.

### `src/game/` — Steuerung, Navigation, NPCs & Audio
- **`navigation.ts`**: Generiert zur Laufzeit ein NavMesh aus `NAV_*`-Geometrie via `recast-navigation` + `@recast-navigation/three` (`NavMeshQuery.computePath`) und beschleunigt Boden-/Kollisions-Raycasting via `three-mesh-bvh`.
- **`gyroMath.ts`**: Reine Quaternion-Umrechnung (`QuaternionGyroTracker`, `deviceOrientationToQuaternion`) für kippstabiles Gyroskop-Tracking ohne Gimbal-Flip bei > 90° Neigung, Bildschirmorientierungs-Kompensation, Start-Heading-Kalibrierung, Re-Center sowie iPadOS-/Touch- und iFrame-Erkennung.
- **`player.ts`**: Joystick-freie Steuerung nach Bibel §11:
  - **Gehen**: Tippen/Klicken auf den Boden (Recast-NavMesh-Pfad, sanfte Beschleunigung, dezenter Zielring) sowie **WASD / Pfeiltasten** am Desktop (inkl. sofortigem Canvas-Fokus und `blur`-Reset).
  - **Umschauen & Drehen (Mobil)**: Quaternion-Gyroskop (`deviceorientationabsolute` + `deviceorientation`, iOS-13+-Permission-Dialog, 1,5-s-EngineClock-Signal-Watchdog für iFrame-Blockaden, manueller Ein-/Aus- & Zentrieren-Schalter) plus Wischen als nahtlose Korrektur/Fallback.
  - **Umschauen & Drehen (Desktop)**: Links- oder Rechts-Mausziehen, `Q`/`E`-Drehen sowie optionaler Pointer-Lock-Modus (**Freie Mauskamera**, Taste `M` oder Button, `Esc` zum Freigeben).
  - **Kamera-Haptik**: 1,62 m Augenhöhe, dezentes Handheld-Wackeln (über `EngineClock`), vollständig abschaltbar über „Bewegung reduzieren“.
- **`npc.ts`**: Deterministisches Blinzeln (`SeededRng`), Lip-Sync-Morphs (ARKit / Rhubarb / Legacy), Kamera-Blickkontakt, Sucher-Fokus-Erkennung und Schatten-Fokus-Auswahl für das lokale Sonnen-Frustum.
- **`interaction.ts`**: Zustandslogik für mehrstufige Charisma-Gespräche vor der Kamera.
- **`soundscape.ts`**: Räumliche Web-Audio-Klangwelt (`EngineClock`- & `SeededRng`-basiert), lädt Stimmen/Ambience aus `scene.json` und duckt Umgebungsklang bei Interviews/Zonen-Fokus um ca. 6 dB.
- **`demoDirector.ts`**: 22-Sekunden-Demo-Kamerafahrt rein über `EngineClock` (ohne direkte DOM-Zugriffe).

### `src/media/` — Story-Aufnahme, Burn-In & Archiv
- **`storyRecorder.ts`**: 9:16-Live-Aufnahme (720×1280, `EngineClock`-Timer) inkl. Protokollierung der Kamera-Posen + RNG-Seed für den späteren Offline-HQ-Export.
- **`videoBurnIn.ts`**: Brennt Text-/Sticker-Overlays und Untertitel ins 9:16-Story-Video ein.
- **`storyStore.ts`**: Lokale Speicherung in IndexedDB (`idb`) und WhatsApp-Status-/Web-Share-Export.

### `src/ui/` — React 19 + Zustand (reine DOM-UI)
- **`store.ts`**: Zustand-Store (`useAppStore`) ohne Three.js-Referenzen (inkl. `gyroStatus`, `gyroNoticeKind` und `pointerLockActive`).
- **`App.tsx`**: Mountet das Vollbild-`<canvas>` einmalig isoliert, instanziiert `EngineAppController` und rendert die UI-Overlays.
- **`components/PhoneFrame.tsx`**: Hochkant 100dvh Vollbild-Sucher mit Safe-Areas; Breitbild Vollbild-Szene hinter maskiertem `backdrop-filter: blur(12px)`-Hintergrund mit realistischem zentriertem SVG-Smartphone-Rahmen und ruhigem Desktop-Steuerungshinweis inkl. „Freie Mauskamera [M]“-Schalter.
- **`components/`**: `LoadingScreen`, `ErrorScreen`, `StartOverlay`, `DemoEndOverlay`, `GyroPermissionModal`, `ViewfinderHud` (inkl. iFrame-/Gyro-Hinweis & Pointer-Lock-Badge), `SettingsDrawer` (Bewegung reduzieren, Grafikqualität, manueller Gyro-Schalter + Blick zentrieren), `DebugOverlay` (`?debug=1`), `StoryEditorModal`, `StoryArchiveModal`.

---

## 2. Datenfluss

```text
public/scenes/<sceneId>/scene.json
        │
        ▼
AssetLoader + parseSceneManifest()
        │
        ▼
EngineClock (realtime | fixed-step) + SeededRng
        │
        ▼
EngineAppController (Vanilla-TS-Loop)
  ├── SceneRuntime (Lighting, Lightmaps, Reflection-Probes, TSL-Materialien, AnimationMixer, LOD-Manager)
  ├── NavigationSystem (Recast NavMesh + three-mesh-bvh) ◄── PlayerController + QuaternionGyroTracker
  ├── NpcSystem + InteractionController + CourtyardSoundscape + DemoDirector
  ├── EngineRenderer (WebGPU / WebGL2-Fallback / WebGLRenderer) ──► <canvas>
  └── EngineUiBridge (Events & <= 4 Hz Telemetrie)
            │
            ▼
       useAppStore (Zustand) ──► React-19-Komponenten (PhoneFrame, HUD, Modals, Settings, DebugOverlay)
            │
            └── Benutzeraktionen (Start, Zoom, Fokus, Dialog, Aufnahme, Gyro/Mauskamera, Settings)
                      └──► EngineAppController
```

---

## 3. Neue Szene hinzufügen

Die Engine enthält keinerlei fest verdrahtete Szenenpfade. Eine neue Szene wird rein datengetrieben angelegt:

1. **Ordner erstellen**: `public/scenes/<neue-szene>/` anlegen (Slug in Kleinschreibung mit Bindestrichen, z. B. `markt-am-tor`).
2. **Assets exportieren** (nach Namenskonventionen in Bibel §5):
   - Statische Architektur-GLBs pro Qualitätsstufe (`env_low.glb`, `env_med.glb`, `env_high.glb`) mit `ENV_*`, `PROP_*`, `NAV_*`, `COL_*`, `POI_*`, `SPAWN_Player` und zweitem UV-Kanal (`uv1`) für Lightmaps.
   - Optionale gebackene Lightmaps (`lightmaps/512/`, `1k/`, `2k/` als `.ktx2`) samt `lighting.json` (Atlas-Zuordnung) sowie lokale Reflection-Probes für Wasserflächen.
   - Charaktere unter `characters/` mit optionalen `tierAssets` und distanzbasierten `lodAssets` (`lod0`, `lod1`, `lod2`).
   - Sprach- und Ambience-Dateien unter `audio/` samt `voices_manifest.json`.
3. **Manifest schreiben**: `public/scenes/<neue-szene>/scene.json` gemäß `public/scenes/scene.schema.json` anlegen (inkl. `environment.tiers`, `lightmaps`, `reflectionProbes`, `sun`, `hdri`, `characters`, `zones`, `audio`, `player`).
4. **Validieren & starten**:
   - Schema-Prüfung mit `npm run scene:validate` und `npm run test`.
   - Direkt im Browser über `/?scene=<neue-szene>` (und optional `&debug=1`) aufrufen.

---

## 4. Befehle, Tests & URL-Parameter

- **Entwicklung & Prüfung**: `npm run dev` (Port `3000`), `npm run lint` (`tsc --noEmit`), `npm run test` (Vitest-Unit-Tests für Clock, RNG, Quality/FPS-Regler, LOD-Manager, Manifest-Parser, Quaternion-Gyroskop), `npm run build`.
- **Playwright-E2E-Smoke-Test**: `tests/e2e/smoke.spec.ts` (prüft `390×844` & `1280×720` sowie WebGPU- und WebGL2-Fallback-Pfad).
- **URL-Parameter**:
  - `?scene=<id>` — lädt ein anderes Szenenpaket unter `public/scenes/<id>/scene.json`.
  - `?debug=1` — zeigt das Engine-Debug-Overlay (FPS, Draw Calls, Tris, Tier/DPR, NavMesh, NPC-LODs, Backend).
  - `?renderer=webgl` — erzwingt den klassischen `WebGLRenderer`-Ausweichpfad.
  - `?autostart=1` — überspringt das Start-Overlay direkt in den freien Erkundungsmodus.
