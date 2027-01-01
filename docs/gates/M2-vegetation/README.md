# M2-Vegetation — Realistische mediterrane Bäume, Zypressen, Sträucher & April-Pflanzen

- **Epoche / Setting:** Jerusalem, 1. Jh. n. Chr. (April/Nisan, neutrales ~5600-K-Morgenlicht)
- **Lizenz:** 100 % prozedurales Eigenwerk (MIT) in Blender 5.3 Cycles & NumPy ([`docs/CREDITS.md` §2h](../../CREDITS.md)) — keine Fremdmodelle, keine NC-Assets
- **Hardware-WebGPU-Nachweis:** NVIDIA Pascal (`isFallbackAdapter: false`, `chrome-headless-new`), `consoleErrors: 0`, `nodeMaterialsOnly: true`, `assertionsPassed: true`, zusätzlicher `?backend=webgl2`-Fallback-Lauf grün ([`runtime_metrics.json`](runtime_metrics.json))

---

## 1. Vorher / Nachher (Blender Cycles Detail-Vergleich)

![Vorher vs. Nachher Blender Cycles](00_vergleich_cycles_vorher_nachher.png)

## 2. Hardware-WebGPU Echtzeit-Übersicht (`isFallbackAdapter: false`)

![Hardware-WebGPU Übersicht](01_vergleich_webgpu_uebersicht.png)

### Einzel-Screenshots (Hardware-WebGPU & WebGL2-Fallback)

- [webgpu_01_courtyard_high_1280x720.png](webgpu_01_courtyard_high_1280x720.png) (16:9 High, 2K-Atlas, 10 Figuren)
- [webgpu_02_aliyah_window_390x844.png](webgpu_02_aliyah_window_390x844.png) (9:16 Medium, Aliyah-Fenster & Horizont)
- [webgpu_03_start_9x16.png](webgpu_03_start_9x16.png) (`CAM_Gate_1`, Startblick)
- [webgpu_04_konzept_9x16.png](webgpu_04_konzept_9x16.png) (`CAM_Gate_2`, Konzept-Winkel)
- [webgpu_05_trough_grass_9x16.png](webgpu_05_trough_grass_9x16.png) (`CAM_Hist_Trough`)
- [webgpu_06_tabun_skyline_9x16.png](webgpu_06_tabun_skyline_9x16.png) (`CAM_Hist_Tabun_Horizon`)
- [webgpu_07_window_wide_high_9x16.png](webgpu_07_window_wide_high_9x16.png) (`CAM_Interior_Window_Wide`, High 2K)
- [webgl2_fallback_start_390x844.png](webgl2_fallback_start_390x844.png) (WebGL2-Fallback)

---

## 3. Zusammenfassung der Änderungen

1. **Botanischer 2K-Alpha-Cutout-Atlas & gefurchte Rinde (`blender/m2_tex/flora_*.png`):**
   - 12 aus echter 3D-Geometrie in Blender Cycles orthografisch gerenderte Pflanzen-Sprays (`2048×2048` RGBA, edge-dilated gegen Mipmap-/ETC1S-Halos, `alphaMode: "MASK"`, `alphaCutoff: 0.30`):
     - *Olea europaea* (4 Varianten mit lanzettlichen Blättern, silbrig-grauen Blattunterseiten & Knospen)
     - *Ficus carica* (2 Varianten mit breiten 5-lappigen Feigenblättern, Aderung & frühen Nisan-Feigen)
     - Mandel-/Granatapfel-Frühlingsblüte (feine 5-blättrige zartrosé-weiße Blüten & junge Blätter)
     - *Cupressus sempervirens* (2 gefiederte Zypressen-Zweigvarianten mit dunklem Kern)
     - Hofgras mit Ackersenf & Kamille, reines Grasbüschel sowie getrocknetes Salbei-/Rosmarin-/Ysop-Kräuterbündel
   - Dazu `flora_atlas_normal_512.png`, `flora_bark_albedo_512.png` (für WebGPU-Tageslicht abgedunkelte, tief gefurchte mediterrane Rinde) und `flora_bark_normal_256.png`.
2. **Ersetzte 3D-Vegetation (`blender/hof-am-brunnen_master.blend`):**
   - `PROP_CourtyardFoliage` (2.491 Tris, 2 statt 4 Primitives): knorriger Hof-Olivenbaum, NW-Feigen-/Blütenbaum und Ost-Feigen-/Blütenbaum mit Wurzelanlauf, gefurchten Ästen, weichen Ast-Kragen und gebogenen Spray-Karten.
   - `PROP_DistantFoliage` (2.392 Tris, 2 Primitives): reparierter Terrassen-Olivenbaum auf dem Aliyah-Ostdach (ersetzt den alten Stummel mit schwebenden Quadraten), 10 Dach-/Ölberg-Olivenbäume und 9 gefiederte Mittelmeer-Zypressen; `ENV_NorthSouth_V3_Cypress`-Kugel-Bäume vollständig entfernt.
   - `PROP_TroughGrass` (264 Tris, 1 Primitive): verankert alle Gras-/Wildblumenbüschel an Mauern, Ecken und am Trog (`Z = -0,046 m`, ohne die 5 isolierten Laufweg-Büschel und ohne Würfel-„Blumen“).
   - `PROP_Aliyah_HerbBraid` (28 Tris, 1 Primitive): gebündeltes Kräuterbündel direkt am Wandpflock im Obergemach.
3. **Engine- & Viewer-Unterstützung (`src/engine/materials.ts`, `tools/spike-viewer/main.ts`):**
   - TSL-Alpha-Cutout (`alphaTest: 0.30`, `opacityNode = mapSample.a`, `transparent: false`, `depthWrite: true`, `DoubleSide`) auch für `isAliyahProp`, plus abgestimmte warme Hintergrundbeleuchtung/Transluzenz (`#edf0cc`) und Rinden-Rauheit (`0.90`).

---

## 4. Budgets & Verifikation

| Datei | Bytes (dezimal) | MiB | `< 25 MB` | Dreiecke (GLB) | Draw-Calls (GLB) | VRAM | KTX2 |
|---|---:|---:|:---:|---:|---:|---:|:---:|
| `env_low.glb` | `10.741.872` B | 10,24 | PASS | 123.403 | 137 | 18,50 MB | 72 / 72 |
| `env_med.glb` | `14.161.016` B | 13,50 | PASS | 123.403 | 137 | 34,99 MB | 72 / 72 |
| `env_high.glb` | `24.864.600` B | 23,71 | PASS | 123.403 | 137 | 66,98 MB | 72 / 72 |

- **Szene-Validierung:** `node pipeline/validate_scene.mjs --strict` → `Validation PASSED (0 warning(s))`
- **Hardware-WebGPU ([`runtime_metrics.json`](runtime_metrics.json)):** `envTriangles: 146.423 <= 150.000`, `consoleErrors: 0`, `nodeMaterialsOnly: true`, `CAM_Gate_1`: `132` Draw-Calls, `CAM_Gate_2`: `125` Draw-Calls, `CAM_Hist_Trough`: `129`, `CAM_Hist_Tabun_Horizon`: `129`, `CAM_Interior_Window_Wide` (High): `145`, `webgl2_fallback`: `132` (`<= 150`).
- **Build & Lint:** `npm run lint` Exit 0, `npm run build` Exit 0.
- **Hinweis (vorbestehend, außerhalb dieser Änderung):** In `tests/` bestanden `27/29` Suites (`126/127` Tests); offen blieben `tests/studioAndPitchVideo.test.ts` (fehlendes `@google/genai`) und `tests/contentReferences.test.ts` (`trough_overhear_1` fehlt im Voices-Manifest). Zudem sind im Screenshot `webgpu_06_tabun_skyline_9x16.png` zwei winzige alte dunkle Boden-Flecken aus der bestehenden `lm_ground_hero`-Lightmap sichtbar.
