# ostern-live.de · Story-Cam im Hof am Brunnen

Dokumentarische **First-Person 3D-Story-Cam** im Browser (Three.js WebGPU/TSL + TypeScript + React 19 + Zustand + Recast NavMesh + Vite) für Smartphone-Hochkant (`100dvh`) und Desktop-Breitbild (vollflächige 3D-Szene hinter entsättigtem Unschärfe-Hintergrund + realistischer `9:16`-Smartphone-Rahmen).

## Schnellstart

```bash
npm install
npm run dev
```

Die App läuft lokal auf:
- **`http://localhost:3000/`** — Klassische `ostern-live.de`-Startseite (inkl. `/timeline/`, `/impressum.html`, `/datenschutz.html`)
- **`http://localhost:3000/demo`** — Versteckte (unverlinkte) Unterseite mit der interaktiven 3D Story-Cam Demo-App

- **Echtes Smartphone-Gyroskop (Android / iOS):** Bewegungssensoren erfordern **HTTPS** und einen **eigenen Browser-Tab** (in eingebetteten Preview-iFrames blockieren Browser `DeviceOrientationEvent` aus Sicherheitsgründen). In den Einstellungen lässt sich das Gyroskop jederzeit manuell ein-/ausschalten und die Blickrichtung neu zentrieren.

## Steuerung

- **Smartphone:** Auf den Boden tippen zum Gehen (Recast-NavMesh-Pfad) · Gerät schwenken (Quaternion-Gyroskop) oder wischen zum Umschauen.
- **Computer:** `WASD` / Pfeiltasten oder Bodenklick zum Gehen · Maus ziehen (links oder rechts) oder `Q`/`E` zum Umschauen & Drehen · Taste `M` (bzw. Button *„Freie Mauskamera“*) für freie Pointer-Lock-Maussteuerung (`Esc` zum Beenden).

## Wichtige Skripte

```bash
npm run lint            # TypeScript-Prüfung (tsc --noEmit)
npm run test            # Vitest-Unit-Tests (Clock, RNG, Quality, LOD, Manifest, Gyro-Math)
npm run build           # Produktions-Build
npm run scene:validate  # Prüft public/scenes/*/scene.json gegen scene.schema.json
npm run render:demo     # Rendert den 22-Sekunden-9:16-Demo-Clip
```

## Architektur & Dokumentation

- **`docs/ARCHITECTURE.md`** — Modulaufbau (`src/engine`, `src/game`, `src/media`, `src/ui`), Datenfluss, URL-Parameter (`?debug=1`, `?scene=`, `?renderer=webgl`) und Anleitung zum Hinzufügen neuer Szenen.
- **`docs/PROJEKT_BIBEL.md`** & **`docs/DECISIONS.md`** — Verbindliche Design-, Qualitäts-, Audio- und Asset-Spezifikationen.
- **Szenen-Assets (`public/scenes/hof-am-brunnen/`):** Die Engine lädt Geometrie, Lightmaps, HDRI, Stimmen (`voices_manifest.json`) und Charaktere ausschließlich über `scene.json`.
