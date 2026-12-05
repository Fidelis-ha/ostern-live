# Gate M2 – Hof am Brunnen (Vollständige 3D-Umgebung, Props, Cloth-Sim, Probes, Lightmaps & Tiere)

> Stand: 05.12.2026 · Referenzmaßstab: `docs/gates/M0.5-korrekturspike/`, `Konzeptbild.jpg`, `docs/ART_BIBLE.md`, `docs/PROJEKT_BIBEL.md` (§5, §6, §7) & `docs/DECISIONS.md` (`DEC-013`).
> Alle Links und Bildpfade sind relativ.

---

## 1. Visueller Vergleich (Konzeptbild vs. Cycles vs. Hardware WebGPU)

### Hauptvergleich: Konzeptbild · 9:16-Startkomposition (`CAM_Gate_1`) · Konzept-Blick (`CAM_Gate_2`)

![Vergleich M2: Konzeptbild vs. Cycles vs. Hardware WebGPU](00_vergleich_m2_konzept_cycles_webgpu.png)

### Alle 5 Gate-M2-Blickpunkte: Blender Cycles (oben) vs. Hardware WebGPU 390×844 Medium 1K (unten)

![Alle 5 Blickpunkte: Cycles vs. Hardware WebGPU](01_vergleich_m2_5_blickpunkte_cycles_vs_webgpu.png)

### Desktop 1280×720 High 2K (Hardware WebGPU) & WebGL2-Fallback (390×844)

| Desktop 1280×720 High 2K (Hardware WebGPU) | WebGL2-Fallback 390×844 (`CAM_Gate_1`) |
|---|---|
| ![Desktop High 2K WebGPU](webgpu_desktop_1280x720_high.png) | ![WebGL2 Fallback](webgl2_fallback_cam_gate_1_390x844.png) |

### Einzelaufnahmen der 5 festen Gate-Kameras (`CAM_Gate_1..5`)

| Kamera | Blickrichtung / Prüfung | Blender Cycles (Referenz) | Hardware WebGPU (390×844, Medium 1K) |
|---|---|---|---|
| **`CAM_Gate_1`** | Exakter 9:16-Startblick von `SPAWN_Player` (`1,62 m`, `26 mm`) — Botin, Mann-Position, Wassertrog & auslaufender Tonkrug vollständig oberhalb des Start-Overlays | [cycles_cam_gate_1_start_9x16.png](cycles_cam_gate_1_start_9x16.png) | [webgpu_cam_gate_1_start_390x844.png](webgpu_cam_gate_1_start_390x844.png) |
| **`CAM_Gate_2`** | Exakter Blick des `Konzeptbild.jpg` (Wassertrog vorne rechts, Botin Mitte, Brunnen, Wäscheleinen quer, Durchgang links hinten, Werkbank rechts hinten) | [cycles_cam_gate_2_konzept_9x16.png](cycles_cam_gate_2_konzept_9x16.png) | [webgpu_cam_gate_2_konzept_390x844.png](webgpu_cam_gate_2_konzept_390x844.png) |
| **`CAM_Gate_3`** | Hofbrunnen-Detail & Ost-Werkstatt (Schreiner-Werkbank, Hobelspäne, Bretter, Werkzeuge, geflochtene Körbe, Tonkrüge, Holzgitter-Fenster, Schatten-Lesbarkeit) | [cycles_cam_gate_3_well_east_9x16.png](cycles_cam_gate_3_well_east_9x16.png) | [webgpu_cam_gate_3_well_east_390x844.png](webgpu_cam_gate_3_well_east_390x844.png) |
| **`CAM_Gate_4`** | Westfassade, Amphoren-/Getreide-Ecke, abgedunkelter Türinnenraum mit Regal/Gefäßen, Kalkstein-Quader + `#AE9E8B`-Lehmputz & geriggte Ziege | [cycles_cam_gate_4_west_amphorae_9x16.png](cycles_cam_gate_4_west_amphorae_9x16.png) | [webgpu_cam_gate_4_west_amphorae_390x844.png](webgpu_cam_gate_4_west_amphorae_390x844.png) |
| **`CAM_Gate_5`** | Rückblick über den offenen Kalkstein-Hofbrunnen (lokale Brunnen-Reflection-Probe, Holzgalgen, Hanfseil) nach Süden Richtung Wassertrog & Süddurchgang | [cycles_cam_gate_5_reverse_south_9x16.png](cycles_cam_gate_5_reverse_south_9x16.png) | [webgpu_cam_gate_5_reverse_south_390x844.png](webgpu_cam_gate_5_reverse_south_390x844.png) |

---

## 2. 9:16-Startbild-Komposition (`SPAWN_Player`)

- **`SPAWN_Player`**: Position `(-0,30, 1,62, 6,55)` (Three.js Y-up; Blender `(-0,30, -6,55, 0,0)`), Augenhöhe `1,62 m`, `26 mm` Äquivalent (`68°` vFOV), Rotation `-3,2°` Yaw, `-0,04 rad` Default-Pitch.
- **Sichtbarkeit oberhalb des Start-Overlays (`StartOverlay.tsx` deckt die unteren ~35 % des 390×844-Viewports ab):**
  - `POI_Listener` (Mann): `x = 20,8 %`, `y = 55,2 %`
  - `POI_Messenger` (Botin): `x = 50,4 %`, `y = 53,2 %`
  - `PROP_SpilledPitcher` (auslaufender Tonkrug): `x = 76,5 %`, `y = 38,9 %`
  - `ENV_WaterTrough` (Wassertrog + Wasserstrahl): `x = 84,1 %`, `y = 38,6 %`
  - Alle vier Schlüssel-Elemente stehen unbeschnitten und klar lesbar im Bild oberhalb der Start-Overlay-Karte.

---

## 3. Asset-Budgets & Optimierung (`budget_report.json`, Bibel §6)

Vollständiges maschinenlesbares Protokoll: [budget_report.json](budget_report.json)

| Exportstufe | Datei | Downloadgröße | Dreiecke (Statisch) | Draw-Calls (GLB) | GPU-Instanzen | KTX2-Texturen | Gesch. GPU-VRAM | Bibel-§6-Medium-Status |
|---|---|---:|---:|---:|---:|---:|---:|---|
| **Greybox (Schritt 1)** | `public/scenes/hof-am-brunnen/env_greybox.glb` | 1,13 MB | 31.494 | 68 | — | — | — | Commit `0630145` |
| **Low (512 px)** | `public/scenes/hof-am-brunnen/env_low.glb` | **7,26 MB** | **113.105** | **84** | 11 Batches (44 Props) | 59 / 59 | 10,66 MB | **PASS** (≤ 15 MB Base, ≤ 150k Tris, ≤ 150 DC, ≤ 180 MB VRAM) |
| **Medium (1K Albedo)** | `public/scenes/hof-am-brunnen/env_med.glb` | **9,64 MB** | **113.105** | **84** | 11 Batches (44 Props) | 59 / 59 | 21,91 MB | **PASS** (alle 5 Medium-Checks grün!) |
| **High (2K Albedo)** | `public/scenes/hof-am-brunnen/env_high.glb` | **24,28 MB** | **113.105** | **84** | 11 Batches (44 Props) | 59 / 59 | 70,89 MB | **PASS** (< 25 MB Git-Limit, ≤ 180 MB VRAM) |

### Zusätzliche M2-Datenpakete (Lightmaps & Reflection-Probes)

| Paket | Dateien | Gesamtgröße |
|---|---|---:|
| **Lightmaps Low (`512`)** | `lightmaps/512/lm_{ground_hero,west,east,north_south}.ktx2` (UASTC + Zstd) | 0,61 MB |
| **Lightmaps Medium (`1k`)** | `lightmaps/1k/lm_{ground_hero,west,east,north_south}.ktx2` (UASTC + Zstd) | 2,07 MB |
| **Lightmaps High (`2k`)** | `lightmaps/2k/lm_{ground_hero,west,east,north_south}.ktx2` (UASTC + Zstd) | 6,53 MB |
| **Lokale Reflection-Probes** | `probes/{trough,well}_reflection_probe.{ktx2,hdr}` (Wassertrog + Hofbrunnen) | 0,42 MB |
| **Medium-Gesamtladung (Env + 1K Lightmaps + Probes)** | `env_med.glb` + 4× 1K Lightmaps + Probes | **12,13 MB** (Budget ≤ 45 MB: **PASS**) |

**Aktive glTF-Extensions:** `EXT_mesh_gpu_instancing`, `EXT_meshopt_compression`, `KHR_mesh_quantization`, `KHR_texture_basisu`, `KHR_texture_transform`.
**Eingebettete Tier-Rigs & Animationen:** 4 Skins (`ANIMAL_Goat`, `ANIMAL_Chicken_1..3`), 4 NLA-Loops (`Goat_Idle`, `Chicken_Peck`, `Chicken_Peck_2`, `Chicken_Peck_3`).

---

## 4. Hardware-WebGPU-Laufzeitprüfung (`runtime_metrics.json`)

Vollständiges Laufzeitprotokoll: [runtime_metrics.json](runtime_metrics.json)
- **Adapter:** NVIDIA Pascal Hardware WebGPU (`chrome-headless-new`, `isFallbackAdapter: false`)
- **Console-Errors:** **0**
- **NodeMaterials Only:** **`true`** über alle 7 Läufe (keine GLSL-`ShaderMaterial`)

| Lauf | Backend | Tier | Sichtbare Env-Tris | Draw-Calls (inkl. Shadow-Pass) | AO-Materialien | MediaRecorder (Bytes) | Status |
|---|---|---|---:|---:|---:|---:|---|
| **`CAM_Gate_1`** (390×844, DPR 2) | WebGPU | medium | 123.305 | 133 | 31 | 201.495 B (`avc1`) | **PASS** |
| **`CAM_Gate_2`** (390×844, DPR 2) | WebGPU | medium | 123.305 | 124 | 31 | 91.689 B (`vp8`) | **PASS** |
| **`CAM_Gate_3`** (390×844, DPR 2) | WebGPU | medium | 123.305 | 56 | 27 | 73.364 B (`avc1`) | **PASS** |
| **`CAM_Gate_4`** (390×844, DPR 2) | WebGPU | medium | 123.305 | 46 | 27 | 158.642 B (`avc1`) | **PASS** |
| **`CAM_Gate_5`** (390×844, DPR 2) | WebGPU | medium | 123.305 | 74 | 27 | 47.342 B (`avc1`) | **PASS** |
| **Desktop 1280×720** | WebGPU | high | 123.305 | 135 | 31 | 167.234 B (`avc1`) | **PASS** |
| **WebGL2-Fallback** (390×844) | WebGL2 | medium | 123.305 | 133 | 31 | 99.819 B (`vp8`) | **PASS** |

---

## 5. Validierung & Übergabehinweise für M3

- **`node pipeline/validate_scene.mjs --strict`**: **PASSED (0 Fehler, 0 Warnungen)** im strengen Bibel-§5-Modus.
  - Bibel-§5-Knoten in `env_med.glb`: `ENV_` (26 atlas-gruppierte Meshes), `PROP_` (28 inkl. 11 GPU-Instanz-Batches), `ANIMAL_` (8 Rig/Mesh-Knoten), `COL_` (1), `NAV_` (1), `POI_` (16), `CAM_` (12), `AUDIO_` (6), `SPAWN_Player` (1).
- **Übergabe an M3 (Figuren):** In `public/scenes/hof-am-brunnen/scene.json` zeigen die 10 menschlichen `NPC_*`-Einträge noch auf `legacy/innenhof.glb` (mit neuen `POI_*`-Spawns), bis M3 die eigenständigen Charakter-GLBs (`chars/*.glb`) liefert; die vier Hoftiere (`ANIMAL_Goat`, `ANIMAL_Chicken_1..3`) sind bereits vollständig in `env_{low,med,high}.glb` eingebettet und im Manifest verknüpft.

---

## 6. Fremd-Assets & Lizenz-Prüfung (vgl. `docs/CREDITS.md` §2c)

- **PBR-Texturen & HDRI (100 % CC0 1.0 Public Domain, Poly Haven):** `qwantani_morning_puresky` (Jarod Guest), `rock_surface` (Amal Kumar), `plaster_stone_wall_01` & `plaster_stone_wall_02` (Charlotte Baglioni), `dirt` (Charlotte Baglioni), `plank_flooring_03` (Jenelle van Heerden / Matterfield), `reed_roof_04` & `riet_01` (Rob Tuytel), `hessian_380` & `rough_linen` (Rico Cilliers / colormass).
- **Eigenwerk (Projektlizenz MIT):** Gesamtes modulares 18×24-m-Hof-Architektur-Kit, 72 Hof-Props inkl. Objekt-AO-Maps, physikalisch gebackene Cloth-Sim-Wäscheleinen & Sonnensegel, 4 HDR-Cycles-Lightmap-Atlanten, 2 lokale 360°-Wasser-Reflection-Probes (Wassertrog & Brunnen), L2-SH-Hofsonde sowie geriggte & animierte Hoftiere (`ANIMAL_Goat`, `ANIMAL_Chicken_1..3`).
- **Keine** Non-Commercial-Assets (NC), **keine** Sketchfab-Fremdmodelle, **kein** `generate_3d` eingesetzt.
