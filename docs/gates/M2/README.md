# Gate M2 – Hof am Brunnen (Vollständige 3D-Umgebung, Props, Cloth-Sim, Probes, Lightmaps & Tiere)

> Stand: 14.12.2026 (Audit & Polish Runde 2) · Referenzmaßstab: `docs/gates/M0.5-korrekturspike/`, `Konzeptbild.jpg`, `docs/ART_BIBLE.md`, `docs/PROJEKT_BIBEL.md` (§5, §6, §7) & `docs/DECISIONS.md` (`DEC-013`).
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

### 1b. 12-Winkel-Audit & direkt behobene Mängel (14.12.2026)

![12-Winkel-Audit Übersicht](02_audit_12_winkel_uebersicht.png)

In einer kritischen 12-Winkel-Sichtprüfung (Vogelperspektiven Süd/Nord + 10 Detail-Winkel) wurden 12 Mängel identifiziert und direkt in `blender/hof-am-brunnen_master.blend`, `tools/spike-viewer/main.ts` sowie `pipeline/optimize_assets.mjs` behoben:

1. **Schwarze Eckquader-Löcher & Brüstungsschlitze:** Durchgehende Mörtel-Eckfüllungen (`ENV_{West,East,NorthSouth}_CornerFill`) schließen alle Quaderfugen und Türlaibungen an allen 10 Häusern.
2. **Himmelsloch im Nordwest-Durchgang:** Geschlossen über abgedunkelte Gassen-Rückwand (`ENV_NW_AlleyClosure`) und Nord-Bodenverlängerung (`ENV_Ground_NorthExtension`).
3. **West-Außentreppe & Obergeschoss-Tür:** Treppe (`ENV_Stairs_West`) nach Süden versetzt, sauber im Boden verankert (`Z = -0,08 m`), führt nun zu einer echten zurückgesetzten Holztür im 1. OG (`ENV_West_South_UpperDoor`, überlappendes Fenster geschlossen).
4. **Süd- & Nordwest-Torbögen:** Mit je 11 radialen Keilsteinen (1,2 cm Mörtelfugen) und geschlossenen Zwickelwänden neu aufgebaut.
5. **Zebra-Holz-UVs:** Längs-Bretter-UVs über 20 Holz-Meshes (360 Balken-Inseln: Brunnen-Galgen, Werkbank, Bretter, Hocker, Vordächer, Beistelltisch) korrigiert.
6. **Hofbrunnen & Galgen:** Durchgehender innerer Steinschaft bündig bis `Z = 0,90 m` (kein schwarzer Ringspalt), 12 abgerundete Decksteine, schlanker handbehauener Holzgalgen mit Seilrolle und gedrehtem Hanfseil.
7. **Wäscheleinen & Dachvordach:** Neutrale Leinen-Basis + glTF-`Multiply`-`baseColorFactor` für 6 klar unterscheidbare Naturtöne in WebGPU; Ost-Seilanker aus dem Fenster auf massiven Kalkstein versetzt; Dach-Sonnensegel (`PROP_RoofCanopy_Cloth_1`) über die linke obere Terrasse geholt.
8. **Getreidesäcke & -körbe:** Geformte Jutesäcke mit Faltenwurf und prozeduralem Weizenkorn-PBR (`wheat_grain_*_512`) auf offenen Säcken und Getreidekörben (`PROP_Basket_Grain_1..2`).
9. **Wassertrog & Wasseroberfläche:** Trog-Stein-UVs entkoppelt, lokalisierte feuchte Ablaufspur unter dem auslaufenden Tonkrug gemalt; im WebGPU-Viewer künstliche konzentrische Zielscheiben-Ringe entfernt und natürliche Himmels-Fresnel-Reflexion verstärkt.
10. **Hoftiere (Ziege & 3 Hühner):** Anatomisch neu aufgebaut (`ANIMAL_Goat_Mesh`, `ANIMAL_Chicken_1..3_Mesh`) mit gespaltenen Hufen/3-Zehen-Füßen bündig auf dem Boden, Fell-/Gefieder-PBR (UV-V-Flip korrigiert) und sauberem Skinning auf die bestehenden Rigs.
11. **Helleres Frühlings-Morgenlicht:** World-HDRI (`1,78`), `SUN_Spring` (`6,8`) und WebGPU-Himmelskuppel unter AgX auf luftigen, neutralen Frühlingsmorgen angehoben, alle 4 HDR-Lightmaps (32-Bit EXR → KTX2) und beide Reflection-Probes neu gebacken.
12. **AO-Flecken & 25-MB-Limit:** Veraltete Tiled-UV0-AO-Nodes an 15 neu gemappten Prop-Materialien entfernt (0 AO-Flecken in WebGPU) und `env_high.glb` auf **21,57 MiB (22,62 MB < 25 MB)** optimiert.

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
| **Low (512 px)** | `public/scenes/hof-am-brunnen/env_low.glb` | **7,60 MiB** (7,97 MB) | **108.523** | **87** | 11 Batches (44 Props) | 50 / 50 | 10,66 MB | **PASS** (≤ 15 MB Base, ≤ 150k Tris, ≤ 150 DC, ≤ 180 MB VRAM) |
| **Medium (1K Albedo)** | `public/scenes/hof-am-brunnen/env_med.glb` | **9,88 MiB** (10,36 MB) | **108.523** | **87** | 11 Batches (44 Props) | 50 / 50 | 21,91 MB | **PASS** (alle 5 Medium-Checks grün!) |
| **High (2K Albedo)** | `public/scenes/hof-am-brunnen/env_high.glb` | **21,57 MiB** (22,62 MB) | **108.523** | **87** | 11 Batches (44 Props) | 50 / 50 | 61,90 MB | **PASS** (< 25 MB Git-Limit, ≤ 180 MB VRAM) |

### Zusätzliche M2-Datenpakete (Lightmaps & Reflection-Probes)

| Paket | Dateien | Gesamtgröße |
|---|---|---:|
| **Lightmaps Low (`512`)** | `lightmaps/512/lm_{ground_hero,west,east,north_south}.ktx2` (UASTC + Zstd) | 0,60 MiB |
| **Lightmaps Medium (`1k`)** | `lightmaps/1k/lm_{ground_hero,west,east,north_south}.ktx2` (UASTC + Zstd) | 1,92 MiB |
| **Lightmaps High (`2k`)** | `lightmaps/2k/lm_{ground_hero,west,east,north_south}.ktx2` (UASTC + Zstd) | 5,74 MiB |
| **Lokale Reflection-Probes** | `probes/{trough,well}_reflection_probe.{ktx2,hdr}` (Wassertrog + Hofbrunnen) | 0,41 MiB |
| **Medium-Gesamtladung (Env + 1K Lightmaps + Probes)** | `env_med.glb` + 4× 1K Lightmaps + Probes | **12,21 MiB** (Budget ≤ 45 MB: **PASS**) |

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
| **`CAM_Gate_1`** (390×844, DPR 2) | WebGPU | medium | 118.723 | 139 | 19 | 138.579 B (`avc1`) | **PASS** |
| **`CAM_Gate_2`** (390×844, DPR 2) | WebGPU | medium | 118.723 | 131 | 19 | 89.302 B (`vp8`) | **PASS** |
| **`CAM_Gate_3`** (390×844, DPR 2) | WebGPU | medium | 118.723 | 64 | 15 | 166.031 B (`avc1`) | **PASS** |
| **`CAM_Gate_4`** (390×844, DPR 2) | WebGPU | medium | 118.723 | 54 | 15 | 68.873 B (`avc1`) | **PASS** |
| **`CAM_Gate_5`** (390×844, DPR 2) | WebGPU | medium | 118.723 | 79 | 15 | 25.647 B (`vp8`) | **PASS** |
| **Desktop 1280×720** | WebGPU | high | 118.723 | 141 | 19 | 70.566 B (`avc1`) | **PASS** |
| **WebGL2-Fallback** (390×844) | WebGL2 | medium | 118.723 | 139 | 19 | 88.105 B (`vp8`) | **PASS** |

---

## 5. Validierung & Übergabehinweise für M3

- **`node pipeline/validate_scene.mjs --strict`**: **PASSED (0 Fehler, 0 Warnungen)** im strengen Bibel-§5-Modus.
  - Bibel-§5-Knoten in `env_med.glb`: `ENV_` (31 atlas-gruppierte Meshes), `PROP_` (29 inkl. 11 GPU-Instanz-Batches), `ANIMAL_` (8 Rig/Mesh-Knoten), `COL_` (1), `NAV_` (1), `POI_` (16), `CAM_` (12), `AUDIO_` (6), `SPAWN_Player` (1).
- **Übergabe an M3 (Figuren):** In `public/scenes/hof-am-brunnen/scene.json` zeigen die 10 menschlichen `NPC_*`-Einträge noch auf `legacy/innenhof.glb` (mit neuen `POI_*`-Spawns), bis M3 die eigenständigen Charakter-GLBs (`chars/*.glb`) liefert; die vier Hoftiere (`ANIMAL_Goat`, `ANIMAL_Chicken_1..3`) sind bereits vollständig in `env_{low,med,high}.glb` eingebettet und im Manifest verknüpft.

---

## 6. Fremd-Assets & Lizenz-Prüfung (vgl. `docs/CREDITS.md` §2c)

- **PBR-Texturen & HDRI (100 % CC0 1.0 Public Domain, Poly Haven):** `qwantani_morning_puresky` (Jarod Guest), `rock_surface` (Amal Kumar), `plaster_stone_wall_01` & `plaster_stone_wall_02` (Charlotte Baglioni), `dirt` (Charlotte Baglioni), `plank_flooring_03` (Jenelle van Heerden / Matterfield), `reed_roof_04` & `riet_01` (Rob Tuytel), `hessian_380` & `rough_linen` (Rico Cilliers / colormass).
- **Eigenwerk (Projektlizenz MIT):** Gesamtes modulares 18×24-m-Hof-Architektur-Kit, 72 Hof-Props inkl. Objekt-AO-Maps, physikalisch gebackene Cloth-Sim-Wäscheleinen & Sonnensegel, 4 HDR-Cycles-Lightmap-Atlanten, 2 lokale 360°-Wasser-Reflection-Probes (Wassertrog & Brunnen), L2-SH-Hofsonde sowie geriggte & animierte Hoftiere (`ANIMAL_Goat`, `ANIMAL_Chicken_1..3`).
- **Keine** Non-Commercial-Assets (NC), **keine** Sketchfab-Fremdmodelle, **kein** `generate_3d` eingesetzt.
