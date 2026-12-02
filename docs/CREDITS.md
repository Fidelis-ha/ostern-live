# ostern-live.de – Asset- & Lizenz-Inventur (CREDITS)

> Stand: 02.12.2026 (Meilenstein M0).
> Gemäß `docs/PROJEKT_BIBEL.md` §12 muss jedes neue Fremd-Asset vor Abschluss eines Meilensteins mit Quelle und Lizenz hier eingetragen werden.

---

## 1. 3D-Figuren & MPFB2 / MakeHuman Asset-Packs (`blender/`, `G:\tools\mpfb2_data\`)

| Asset / Paket | Pfad | Quelle / Urheber | Lizenz | Status |
|---|---|---|---|---|
| **MPFB2 Extension** (Build `20261010`) | Blender 5.3 Extension (`bl_ext.blender_org.mpfb`) | MakeHuman Community (`extensions.blender.org`) | AGPL-3.0 (Plugin-Code; erzeugte/CC0-Assets frei nutzbar) | Geprüft |
| **MakeHuman System Assets CC0** (`makehuman_system_assets_cc0.zip`) | `blender/mh_cc0_packs/makehuman_system_assets_cc0/`, `G:\tools\mpfb2_data\` | MakeHuman Community (`makehumancommunity.org`) | **CC0 1.0** (laut `packs/makehuman_system_assets.json`) | Geprüft |
| **Eyebrows 01 CC0** (`eyebrows01_cc0.zip`) | `blender/mh_cc0_packs/eyebrows01_cc0/`, `G:\tools\mpfb2_data\` | Mindfront (`makehumancommunity.org/node/1964` ff.) | **CC0 1.0** (laut `packs/eyebrows01.json`) | Geprüft |
| **Faceunits 01 (ARKit)** (`faceunits01.zip`) | `blender/mh_cc0_packs/faceunits01/`, `G:\tools\mpfb2_data\` | Mika Suominen (MakeHuman Community) | **CC0 1.0** (laut `packs/faceunits01.json`) | Geprüft |
| **Visemes 01** (`visemes01.zip`) | `blender/mh_cc0_packs/visemes01/`, `G:\tools\mpfb2_data\` | Mika Suominen (MakeHuman Community) | **CC0 1.0** (laut `packs/visemes01.json`) | Geprüft |
| **Rohdaten `blender/mpfb_data/`** (`base.obj`, `*.target.gz`, `brown_eye.png`, `mpfb_*.jpg`, `sss.png`) | `blender/mpfb_data/` | MakeHuman / MPFB2 Base Data | **CC0 1.0** (MPFB2/MakeHuman CC0-Daten) | Legacy-Ablage; ab M1 über echte MPFB2-Extension ersetzen |

## 2. 3D-Umgebung, Props & Texturen (`public/scenes/hof-am-brunnen/legacy/`, `blender/`)

| Asset | Pfad | Quelle / Urheber | Lizenz | Status |
|---|---|---|---|---|
| **Legacy-Szene `innenhof.glb`** (inkl. `ceramic_pot`, `ceramic_vase_04`, `handsaw_wood`, Architektur, Figuren) | `public/scenes/hof-am-brunnen/legacy/innenhof.glb`, `blender/innenhof_master.blend` | Eigenbau in Blender + eingebettete Poly-Haven-Props (`ceramic_vase_04`, `handsaw_wood`, `ceramic_pot`?) | **Poly Haven = CC0** (sofern von Poly Haven) | **OFFEN:** Exakte Poly-Haven-Asset-Slugs und ggf. weitere Fremd-Texturen aus `innenhof_master.blend` beim Neuaufbau in M1/M2 eindeutig dokumentieren |
| **HDRI `morning_sky.hdr`** (1024×512 RGBE) | `public/shared/hdri/morning_sky.hdr` | Vermutlich Poly Haven (Header enthält keine Quell-Metadaten) | Vermutlich **CC0** | **OFFEN:** Exakte Quelle/Slug verifizieren; wird in M1/M2 ohnehin durch `neutral_spring_1k.ktx2` (mit dokumentierter Poly-Haven-URL) ersetzt |
| **Gebackene Texturen (`blender/baked_tex/`)** | `blender/baked_tex/*.jpg`, `*.png` | Prozedural / in Blender gebacken aus Szene & CC0-Materialien | Eigenwerk / CC0-Basis | **OFFEN:** Prüfen, ob Fremd-Quelltexturen (z. B. AmbientCG / Poly Haven) als Basis genutzt wurden |
| **Ground AO `courtyard_ao.jpg`** | `public/scenes/hof-am-brunnen/legacy/courtyard_ao.jpg` | In Blender aus `innenhof_master.blend` gebacken | Eigenwerk (MIT) | Geprüft |

## 3. Audio & Stimmen (`public/scenes/hof-am-brunnen/legacy/audio/`)

| Asset | Pfad | Quelle / Urheber | Lizenz | Status |
|---|---|---|---|---|
| **Legacy-Sprachclips (`voices/*.mp3`, 22 Dateien)** | `public/scenes/hof-am-brunnen/legacy/audio/voices/` | Generiert via `scripts/generate_voices.py` mit `edge-tts` (Microsoft Edge Neural Voices) + FFmpeg | **Nur Prototyp / intern!** Microsoft Edge TTS ist nicht für öffentliche/kommerzielle Distribution lizenziert | **OFFEN (Pflicht vor Release):** Vor Veröffentlichung 1:1 durch **Gemini TTS** (API mit kommerzieller Nutzung) oder echte Sprecher ersetzen (Bibel §2 & §9) |
| **Legacy-Ambient-Loops (`ambient/*.mp3`, 5 Dateien)** | `public/scenes/hof-am-brunnen/legacy/audio/ambient/` | Prozedural synthetisiert via Python/NumPy/FFmpeg in `scripts/generate_voices.py` (teilweise gemischt mit Edge-TTS-Stimmen in `courtyard_murmur.mp3`) | Eigenwerk, **aber `courtyard_murmur.mp3` enthält Edge-TTS-Stimmen!** | **OFFEN (Pflicht vor Release):** `courtyard_murmur.mp3` neu erzeugen ohne Edge-TTS (z. B. CC0-Freesound oder eigene/Gemini-Stimmen) |
| **Legacy-Demo-Video** | `public/scenes/hof-am-brunnen/legacy/demo/ostern-live-demo-9x16.mp4` | Gerendert aus App + Legacy-Audio (`scripts/render_demo_clip.mjs`) | Enthält Legacy-Edge-TTS-Audio | Wird mit neuen M2/M3-Assets & Gemini-TTS neu gerendert |

## 4. Decoder, Bibliotheken & Pipeline-Tools

| Komponente | Pfad / Paket | Quelle | Lizenz | Status |
|---|---|---|---|---|
| **Google Draco Decoder/Encoder** | `public/draco/*` | Google (`google/draco`) | Apache-2.0 | Geprüft (wird nach Migration auf Meshopt entfernt) |
| **Three.js** | `npm: three` | Three.js Authors | MIT | Geprüft |
| **idb** | `npm: idb` | Jake Archibald | ISC | Geprüft |
| **glTF-Transform (`@gltf-transform/*`)** | `devDependencies` | Don McCurdy | MIT | Geprüft (Build-Tool) |
| **meshoptimizer** | `devDependencies` | Arseny Kapoulkine | MIT | Geprüft (Build-Tool) |
| **inkjs / inklecate** | `devDependencies` / `G:\tools\inklecate\` | inkle Ltd. | MIT | Geprüft |
| **KTX-Software (`toktx`)** | `G:\tools\KTX-Software\` | Khronos Group | Apache-2.0 | Geprüft (Build-Tool) |
| **Rhubarb Lip Sync** | `G:\tools\rhubarb\` | Daniel S. Wolf | MIT (inkl. PocketSphinx BSD-2-Clause) | Geprüft (Build-Tool) |
| **Vitest, Vite, TypeScript, Playwright, Ajv** | `devDependencies` | Open-Source-Projekte | MIT / Apache-2.0 | Geprüft (Dev/Test-Tools) |

---

## Offene Lizenzfragen (Zusammenfassung für Projektleiter)

1. **Edge-TTS in Legacy-Audio (`voices/*.mp3` und `courtyard_murmur.mp3`):** Darf **nicht** in die öffentliche Version auf `ostern-live.de` gelangen. Ist im Plan bereits durch Gemini TTS bzw. echte Sprecher abgedeckt; vor dem öffentlichen Launch muss der Ordner `legacy/` vollständig entfernt werden.
2. **Herkunft von `morning_sky.hdr`:** Im Radiance-Header fehlt die Quellenangabe. Empfehlung: In M1 eine frisch heruntergeladene Poly-Haven-CC0-HDRI (mit dokumentierter URL) als `public/shared/hdri/neutral_spring_1k.ktx2` einpflegen.
3. **Poly-Haven-Props in `innenhof_master.blend`:** Beim Neuaufbau der Szene in M1/M2 alle verwendeten Poly-Haven- / AmbientCG-Assets mit exakter URL & CC0-Nachweis hier nachtragen.
4. **Konzeptbild (`Konzeptbild.jpg`):** Internes Referenzbild im Repo (nicht im `public/`-Web-Bundle). Quelle/Nutzungsrechte sind intern geklärt; nicht öffentlich ausliefern, falls nicht vorgesehen.
