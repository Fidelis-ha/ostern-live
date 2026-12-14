# Pipeline-Werkzeuge & Pfade (Stand: 02.12.2026)

> Alle großen CLI-Tools, Asset-Daten und temporären Verzeichnisse liegen gemäß `docs/PROJEKT_BIBEL.md` §3 auf Laufwerk `G:` (`C:` hat nur ~5,3 GB freien Speicher, `G:` ~97,7 GB).

---

## Installierte Werkzeuge & Versionen

| Werkzeug | Version | Pfad / Paket | Zweck |
|---|---|---|---|
| **@gltf-transform/cli** (+ `core`, `extensions`, `functions`) | `4.5.1` | `node_modules/.bin/gltf-transform` (lokal im Repo) | glTF-Optimierung (`dedup`, `prune`, `instance`, `meshopt`, KTX2) |
| **KTX-Software (`toktx`, `ktx`)** | `v4.4.2` | `G:\tools\KTX-Software\bin\toktx.exe`<br>`G:\tools\KTX-Software\bin\ktx.exe` | KTX2-Transcoding (UASTC für Normal-/Lightmaps, ETC1S für Albedo) |
| **Rhubarb Lip Sync** | `1.14.0` | `G:\tools\rhubarb\Rhubarb-Lip-Sync-1.14.0-Windows\rhubarb.exe` | Sprachunabhängiges Lippensync (`-r phonetic` → Viseme-JSON) |
| **inklecate** | `1.2.1` | `G:\tools\inklecate\inklecate.exe` | Ink-Dialog-Compiler (`dialog.ink` → `dialog.json`, Fallback: `inkjs`) |
| **Blender** | `5.3.0` (`02f0899d78e3`) | `C:\Program Files\Blender Foundation\Blender 5.3\blender.exe` | 3D-Szene, Cycles-Lightmap-Baking, Figuren-Rigging, glTF-Export |
| **MPFB2 (Blender Extension)** | Build `20261010` (`bl_ext.blender_org.mpfb`) | Extension-Repo `extensions.blender.org`<br>User-Data: **`G:\tools\mpfb2_data`** | Parametrische Menschenfiguren inkl. CC0-Packs (Skins, Eyes, Hair, Clothes, Eyebrows, Faceunits, Visemes) |
| **FFmpeg** | `9.1` (WinGet) | `%LOCALAPPDATA%\Microsoft\WinGet\Packages\Gyan.FFmpeg_...\bin\ffmpeg.exe` | Audio-Normalisierung & Demo-MP4-Encoding |
| **Node.js / npm** | lokal installiert | `C:\Program Files\nodejs\node.exe`<br>npm-Cache empfohlen: `G:\tmp\npm-cache` | Vite, TypeScript, Pipeline-Skripte, Vitest, Playwright |
| **Python** | `3.14` (`google-genai 3.9.0`) | `C:\Python314\python.exe` | Gemini-TTS-Voice-Pipeline (`pipeline/generate_voices.py`) |

---

## Blender 5.3 & MPFB2 Konfiguration (auf `G:`)

In Blenders gespeicherten User Preferences (`userpref.blend`) sind verbindlich gesetzt:

- **Blender Temp-Verzeichnis:** `G:\tmp\blender` (`preferences.filepaths.temporary_directory`)
- **MPFB2 User-Data-Pfad:** `G:\tools\mpfb2_data` (`preferences.addons['bl_ext.blender_org.mpfb'].preferences.mpfb_user_data`)
- **Geladene CC0-Asset-Packs in `G:\tools\mpfb2_data\data\`:**
  - `makehuman_system_assets_cc0` (23 Skins, 3 Eyes, 10 Hair, 20 Clothes, 4 Eyelashes, Teeth, Tongue, Proxymeshes)
  - `eyebrows01_cc0` (26 Eyebrows)
  - `faceunits01` (ARKit-Faceunits)
  - `visemes01` (Viseme-Targets)

---

## Optionale Umgebungsvariablen

Die Skripte in `pipeline/` suchen automatisch unter `G:\tools\...` und im `PATH`. Bei abweichenden Pfaden auf anderen Rechnern können diese Variablen überschrieben werden:

```powershell
$env:TOKTX_PATH     = 'G:\tools\KTX-Software\bin\toktx.exe'
$env:INKLECATE_PATH = 'G:\tools\inklecate\inklecate.exe'
$env:RHUBARB_PATH   = 'G:\tools\rhubarb\Rhubarb-Lip-Sync-1.14.0-Windows\rhubarb.exe'
$env:npm_config_cache = 'G:\tmp\npm-cache'
```

## Pipeline-npm-Skripte

| Befehl | Skript | Beschreibung |
|---|---|---|
| `npm run scene:validate` | `pipeline/validate_scene.mjs` | Prüft `scene.json` gegen `scene.schema.json`, Dateien und GLB-Node-Namen (Bibel §5) |
| `npm run assets:optimize` | `pipeline/optimize_assets.mjs` | Erzeugt `low`/`medium`/`high` GLBs mit Meshopt + KTX2 (UASTC/ETC1S) |
| `npm run ink:compile` | `pipeline/compile_ink.mjs` | Kompiliert `content/scenes/<id>/dialog.ink` → `public/scenes/<id>/dialog.json` und prüft Audio-IDs |
| `npm run budget:report` | `pipeline/report_budget.mjs` | Zählt Dreiecke, Draw Calls, GPU-Texturspeicher und vergleicht mit Bibel §6 |
| `npm run voices:casting` | `pipeline/generate_voices.py --casting` | Erzeugt je 3 Gemini-TTS-Kandidatenstimmen pro Sprecher nach `pipeline/out/casting/` und stoppt zur Auswahl |
| `npm run voices` | `pipeline/generate_voices.py` | Erzeugt alle 42 Sprachzeilen (2 Takes, automatische Ziel-Dauer-Wahl, -18 LUFS trocken, MP3 96k) + `voices_manifest.json` |
| `npm run lipsync` | `pipeline/lipsync.mjs` | Führt Rhubarb (`-r phonetic --extendedShapes GHX --dialogFile`) pro Sprachdatei aus → `<id>.lipsync.json` |
| `npm run ambient:build` | `pipeline/process_ambient.mjs` | Schneidet Rohdateien aus `pipeline/in/ambient/` zu nahtlosen Crossfade-Loops (-24 LUFS, OGG+MP3) + `ambient_manifest.json` |
