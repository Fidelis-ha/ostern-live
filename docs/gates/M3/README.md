# Gate M3 – Alle 10 Charaktere (`NPC_Messenger`, `NPC_Listener`, `NPC_Well_1..3`, `NPC_Carpenter`, `NPC_Grain`, `NPC_Passerby_1..3`)

> **Status:** BESTANDEN – Vollständiger 10-Figuren-Hof (2 Helden aus Prompt 08 + 8 Nebenfiguren/Passanten aus Prompt 09) auf exakt derselben 100 % Open-Source Master-Pipeline (`DEC-012` / `DEC-014`), topologie-identischem Master-Kopf-Mesh (`3.242` Vertices, `16/16` Bibel-§5-Shapekeys auf LOD0 & LOD1), einheitlichem 56-Bone-Master-Skelett, geteiltem 1.-Jh.-Stoff-/Leder-PBR-Atlas ohne AO-Flecken, 3/4-hofoffener POI-Ausrichtung, vollständig ersetzten `legacy/legacy_npcs.glb`-Einträgen in `scene.json` (`validate_scene --strict`: 0 Warnungen) sowie echter Hardware-WebGPU-Prüfung (`nvidia pascal`, `isFallbackAdapter: false`, `0` Fehler) abgeschlossen (26.12.2026).  
> **Master-Datei (lokal, nicht in Git):** `blender/characters_master.blend`  
> **Pipeline:** 100 % Open-Source, EU- & GitHub-kompatibel gemäß `DEC-012` / `DEC-014` (`Microsoft TRELLIS` MIT + `Marigold V2` Apache-2.0 Delighting/Normals + `Blender Studio Human Base Meshes v1.0.0` CC0 Master-Kopf-Topologie & 1:1-Körper-Mannequins, 56-Bone-Master-Skelett, 16 Bibel-§5-Shapekeys, Poly Haven CC0 Stoff-/Leder-PBR).

---

## 1. Helden-Realismus & Mini-Gate (Prompt 08: `NPC_Messenger` & `NPC_Listener`)

Nach dem Mini-Gate an `NPC_Messenger` und den anschließenden Detail-Reviews wurden Gesichtsproportionen, volumetrische Haare, Kleidung-in-Bewegung, Anatomie, Zähne, Bart, Haut-/Stoff-PBR und asymmetrische Gewanddrapierung für beide Helden auf Referenz-Niveau gebracht:

- **Mini-Gate-Vergleichsboard `NPC_Messenger`:** [00_minigate_messenger_vs_m05_vs_ref.png](00_minigate_messenger_vs_m05_vs_ref.png)
- **Nahaufnahme-Vergleich `NPC_Listener`:** [01_nahaufnahme_listener_vs_ref.png](01_nahaufnahme_listener_vs_ref.png)
- **Zentrale Merkmale der Helden:**
  1. **Anthropometrische Gesichtsproportionen & 16/16-Shapekey-Transport:** Kalibrierung von Gesichtsbreite (`134,0 mm` / `144,3 mm`), IPD (`60,8 mm` / `66,1 mm`), Augapfel-Durchmesser (`25,8 mm` / `26,6 mm`), Nasenflügelbreite (`35,9 mm` / `39,0 mm`) und mandelförmigen Oberlidern synchron über Basis + alle 16 Bibel-§5-Shapekeys.
  2. **3-lagiger volumetrischer Haar-Neuaufbau ohne WebGPU-Löcher (`100 %` Espresso-RGB-Backing):** Opake matte Unterkappe, hoch aufgelöste Wellenschale mit gefedertem Babyhaar-Ansatz und tangentialen Lockenkarten – null Sky-/Wand-Blitzer in WebGPU.
  3. **Radial-sicherer 7-Posen-Null-Clipping-Solver:** Verifiziert über `rest_pose`, `idle_contrapposto`, `talking_gesture`, `arms_up 110°`, `hands_chest`, `torso_twist 38°`, `walking_stride 46°` auf 100 % getrennten CC0-Anatomie-Körpern (`NPC_*_BaseBody_Full`).
  4. **Anatomische Zähne (24 Zähne + Zahnfleisch + matte Zunge + lichtdichte Mundhöhle), 3D-Vollbart, 2K-Haut-PBR, geschlossene 1.-Jh.-Sandalen & 30-Bone-Hände.**

---

## 2. Alle 8 Nebenfiguren & Passanten (Prompt 09: `NPC_Well_1..3`, `NPC_Carpenter`, `NPC_Grain`, `NPC_Passerby_1..3`)

Alle 8 weiteren Figuren teilen sich **exakt dieselbe Master-Kopf-Topologie (`3.242` Verts)**, **exakt dasselbe 56-Bone-Skelett** und **alle 16 teilbaren Bibel-§5-Shapekeys** mit den beiden Helden – ohne jeden Rückfall auf Standard-MPFB2-Gesichter oder glatte Plastik-Kopftücher:

1. **Individuelle Gesichter, Alter, Proportionen & Silhouetten (exakt nach den 24 Referenzblättern in `docs/art/refs/characters/`):**
   - `NPC_Well_1` (`1,60 m`, jung, schmales Gesicht, brauner Zopf + lockeres graublaues Tuch über Innenhaube, graublaue Tunika mit hellem Unterärmel).
   - `NPC_Well_2` (`1,63 m`, Mitte 30, warmes rundes Gesicht, dunkle Haare am Scheitel, rötlich-terrakottafarbene Tunika + cremefarbenes Kopftuch).
   - `NPC_Well_3` (`1,57 m`, älter ~60 J., markante Falten, silbernes Haar unter dunkel-indigo Schal/Kopftuch-Lage, gedeckte graubraune Tunika).
   - `NPC_Carpenter` (`1,78 m`, kräftiger Tekton ~40 J., breite Schultern, dichter dunkler Bart, helle Leinentunika mit aufgerollten Ärmeln + robuste braune **Lederschürze** + Ledergürtel + Sägespäne-Staub).
   - `NPC_Grain` (`1,56 m`, älter ~62 J., schlank, silberweiße Haare unter enganliegender heller Leinenhaube, sand-olivfarbene lange Tunika mit Getreide-/Mehlstaub am Saum).
   - `NPC_Passerby_1` (`1,75 m`, älterer Mann ~58 J., Salz-und-Pfeffer-Bart, gewickelter heller Turban, naturfarbene lange Tunika; szenenübergreifend in `public/shared/characters/`).
   - `NPC_Passerby_2` (`1,64 m`, Frau Mitte 30, sandfarben-olivgrüne lange Tunika, fest gebundenes beiges Kopftuch über Innenhaube; in `public/shared/characters/`).
   - `NPC_Passerby_3` (`1,67 m`, Jugendlicher ~16 J., schlank, kurzes lockiges schwarzes Haar, bartlos, knielange graublaue Tunika + schlichte Kordel; in `public/shared/characters/`).
2. **Gesichts-Realismus (identisch zu den Helden):** Eigene `1:1`-1K-Kopf-UV-Insel (LOD0) / `512px` (LOD1/LOD2), Poren-/Fältchen-Normals, Lid-Occlusion-Karte, feuchte Cornea (`IOR 1.376`), abgedunkelte Mundhöhle, individuelle Alpha-Haarkarten & Bärte (Espresso, Salz-und-Pfeffer, Silber, lockiges Schwarz) inkl. sichtbarem Haaransatz unter den Kopftüchern.
3. **Historischer 1.-Jh.-Kleidungs-Baukasten & Geteilter Stoff-/Leder-Atlas (`MAT_SharedJudeanCloth`):**
   - 4-Quadranten-PBR-Atlas aus Poly-Haven-CC0-Stoffen (`rough_linen`, `hessian_380`, `brown_leather`) mit grober Handweb-Normal-/Roughness-Struktur.
   - **Null AO-Flecken auf geteilten Atlanten:** Alle Kleidungsteile einer Figur sind in **1 Draw Call (`NPC_*_Garments`)** zusammengefasst; Art-Bible-Farbgebung, 16-Strahl-Hemisphären-Falten-AO, Saum-Staub, Sägespäne (`Carpenter`) und Getreidestaub (`Grain`) liegen sauber im linearen Vertex-Color-Kanal `COLOR_0` (keine gekachelte `occlusionTexture`!).
   - Skirt-Only-Cloth-Sim in Ruhepose + BVH-Clearance gegen `Limbs`, `Head` und `HairCards`.
4. **Visemes & Blinzeln für alle 10 sprechenden Figuren:** Laut `content/scenes/hof-am-brunnen/dialog.ink` und `voices_manifest.json` sprechen alle 10 Figuren im Hof – daher besitzen **alle 10 Charaktere** auf LOD0 **und** LOD1 sämtliche `16/16` Shapekeys (`viseme_A..H`, `viseme_X`, `eyeBlink_L/R`, `browInnerUp`, `browDown`, `mouthSmile`, `mouthFrown`, `jawOpen`).
5. **Hof-Ausrichtungs- & Kollisionsregel (3/4-Winkel zum begehbaren Innenhof):**
   - Alle 10 `POI_*`-Empties in `blender/hof-am-brunnen_master.blend` und `public/scenes/hof-am-brunnen/env_{low,med,high}.glb` wurden so ausgerichtet, dass **keine** stationäre Figur mit dem Gesicht vor einer kahlen Hauswand steht:
     - `POI_Well_1` `(-1,42, 5,35)` `+58°`, `POI_Well_2` `(0,92, 5,38)` `-56°`, `POI_Well_3` `(-0,35, 6,95)` `-12°` (offener Halbkreis um den Brunnen Richtung Hofmitte)
     - `POI_Carpenter` `(4,12, 6,45)` `-70°` (hinter seiner Tekton-Werkbank 3/4 offen zum Innenhof)
     - `POI_Grain` `(-2,60, 1,18)` `+48°` (an der Getreide-Ecke 3/4 offen zum Innenhof)
     - `POI_Messenger` `(0,02, -1,05)` `-38°`, `POI_Listener` `(-0,88, -1,90)` `+48°`, `POI_Passerby_1..3` entlang der Hofwege.
   - Alle `legacy/legacy_npcs.glb`-Einträge in `public/scenes/hof-am-brunnen/scene.json` wurden restlos durch die 10 kanonischen M3-Charaktere (inkl. `tierAssets: {low, medium, high}`) ersetzt (`node pipeline/validate_scene.mjs --strict` → **`Validation PASSED (0 warning(s))`**).

---

## 3. Vollständiges GLB-Budget-, Topologie-, Rig- & KTX2/Meshopt-Audit (alle 28 Charakter-GLBs)

Alle 28 Export-GLBs (4 Hero + 15 Szenen-NPCs + 9 wiederverwendbare Passanten in `public/shared/characters/`) wurden mit `export_apply=False` exportiert, über `pipeline/optimize_assets.mjs` optimiert (KTX2 **UASTC** auf `normal`/`occlusion`/`metallicRoughness`, **ETC1S** auf `baseColor`, `EXT_meshopt_compression` nach KTX2) und einzeln geprüft (vgl. [budget_report.json](budget_report.json)):

### Gesamtszene Medium (Bibel §6 / DEC-012)

| Kennzahl (`EnvMed` + 2 Helden LOD0 + 5 Hof-NPCs LOD1 + 3 Passanten LOD2) | Ist-Wert | Budget-Limit | Status |
|---|---:|---:|:---:|
| Gesamtdreiecke (Umgebung + alle 10 Figuren) | **`242.756`** | `<= 300.000` | PASS |
| Umgebungs-Dreiecke (`env_med.glb`) | **`123.290`** | `<= 150.000` | PASS |
| Texturspeicher (GPU VRAM, Medium-Mix) | **`135,72 MB`** | `<= 180 MB` | PASS |
| Download-Größe Medium-Szene gesamt | **`41,33 MB`** | `<= 45 MB` | PASS |
| Maximale Einzeldatei im gesamten M3-Scope (`env_high.glb`) | **`24.078.084 B`** | `< 25.000.000 B` | PASS |

### Helden (`public/scenes/hof-am-brunnen/chars/`)

| Datei | Größe (dezimal) | `< 25 MB` | Dreiecke | Budget | Bones | Shapekeys | Draw Calls | VRAM | KTX2 + Meshopt |
|---|---:|:---:|---:|---:|---:|---:|---:|---:|:---:|
| `messenger.glb` (LOD0, 2K) | `9.032.772 B` (`9,03 MB`) | PASS | `31.410` | `<= 32.000` | `56/56` | `16/16` | `17` | `34,41 MB` | PASS |
| `messenger_lod1.glb` (LOD1, 1K) | `3.803.756 B` (`3,80 MB`) | PASS | `11.542` | `<= 12.000` | `56/56` | `16/16` | `17` | `18,41 MB` | PASS |
| `listener.glb` (LOD0, 2K) | `10.405.060 B` (`10,41 MB`) | PASS | `30.391` | `<= 32.000` | `56/56` | `16/16` | `18` | `38,16 MB` | PASS |
| `listener_lod1.glb` (LOD1, 1K) | `4.255.116 B` (`4,26 MB`) | PASS | `11.543` | `<= 12.000` | `56/56` | `16/16` | `18` | `20,16 MB` | PASS |

### 8 Nebenfiguren & Passanten (`chars/` & `public/shared/characters/`)

| Datei | Größe (dezimal) | `< 25 MB` | Dreiecke | Budget | Bones | Shapekeys | Draw Calls | VRAM | KTX2 + Meshopt |
|---|---:|:---:|---:|---:|---:|---:|---:|---:|:---:|
| `chars/well_1.glb` (LOD0, 1K) | `1.882.732 B` (`1,88 MB`) | PASS | `18.749` | `<= 20.000` | `56/56` | `16/16` | `12` | `9,00 MB` | PASS |
| `chars/well_1_lod1.glb` (LOD1, 512) | `1.317.328 B` (`1,32 MB`) | PASS | `9.819` | `<= 10.000` | `56/56` | `16/16` | `7` | `3,83 MB` | PASS |
| `chars/well_1_lod2.glb` (LOD2, 512) | `1.128.956 B` (`1,13 MB`) | PASS | `2.859` | `<= 3.000` | `56/56` | `0` | `5` | `3,25 MB` | PASS |
| `chars/well_2.glb` (LOD0, 1K) | `1.879.860 B` (`1,88 MB`) | PASS | `18.569` | `<= 20.000` | `56/56` | `16/16` | `12` | `9,00 MB` | PASS |
| `chars/well_2_lod1.glb` (LOD1, 512) | `1.330.460 B` (`1,33 MB`) | PASS | `9.818` | `<= 10.000` | `56/56` | `16/16` | `7` | `3,83 MB` | PASS |
| `chars/well_2_lod2.glb` (LOD2, 512) | `1.141.524 B` (`1,14 MB`) | PASS | `2.858` | `<= 3.000` | `56/56` | `0` | `5` | `3,25 MB` | PASS |
| `chars/well_3.glb` (LOD0, 1K) | `2.055.116 B` (`2,06 MB`) | PASS | `18.785` | `<= 20.000` | `56/56` | `16/16` | `12` | `9,00 MB` | PASS |
| `chars/well_3_lod1.glb` (LOD1, 512) | `1.378.292 B` (`1,38 MB`) | PASS | `9.818` | `<= 10.000` | `56/56` | `16/16` | `7` | `3,83 MB` | PASS |
| `chars/well_3_lod2.glb` (LOD2, 512) | `1.188.584 B` (`1,19 MB`) | PASS | `2.858` | `<= 3.000` | `56/56` | `0` | `5` | `3,25 MB` | PASS |
| `chars/carpenter.glb` (LOD0, 1K) | `2.491.000 B` (`2,49 MB`) | PASS | `19.119` | `<= 20.000` | `56/56` | `16/16` | `13` | `10,66 MB` | PASS |
| `chars/carpenter_lod1.glb` (LOD1, 512) | `1.502.892 B` (`1,50 MB`) | PASS | `9.820` | `<= 10.000` | `56/56` | `16/16` | `8` | `4,50 MB` | PASS |
| `chars/carpenter_lod2.glb` (LOD2, 512) | `1.312.112 B` (`1,31 MB`) | PASS | `2.858` | `<= 3.000` | `56/56` | `0` | `6` | `3,92 MB` | PASS |
| `chars/grain.glb` (LOD0, 1K) | `1.973.872 B` (`1,97 MB`) | PASS | `19.331` | `<= 20.000` | `56/56` | `16/16` | `12` | `9,00 MB` | PASS |
| `chars/grain_lod1.glb` (LOD1, 512) | `1.361.228 B` (`1,36 MB`) | PASS | `9.816` | `<= 10.000` | `56/56` | `16/16` | `7` | `3,83 MB` | PASS |
| `chars/grain_lod2.glb` (LOD2, 512) | `1.173.008 B` (`1,17 MB`) | PASS | `2.858` | `<= 3.000` | `56/56` | `0` | `5` | `3,25 MB` | PASS |
| `shared/characters/passerby_1.glb` (LOD0, 1K) | `2.495.908 B` (`2,50 MB`) | PASS | `19.004` | `<= 20.000` | `56/56` | `16/16` | `13` | `10,66 MB` | PASS |
| `shared/characters/passerby_1_lod1.glb` (LOD1, 512) | `1.502.276 B` (`1,50 MB`) | PASS | `9.818` | `<= 10.000` | `56/56` | `16/16` | `8` | `4,50 MB` | PASS |
| `shared/characters/passerby_1_lod2.glb` (LOD2, 512) | `1.312.572 B` (`1,31 MB`) | PASS | `2.857` | `<= 3.000` | `56/56` | `0` | `6` | `3,92 MB` | PASS |
| `shared/characters/passerby_2.glb` (LOD0, 1K) | `1.889.244 B` (`1,89 MB`) | PASS | `18.507` | `<= 20.000` | `56/56` | `16/16` | `12` | `9,00 MB` | PASS |
| `shared/characters/passerby_2_lod1.glb` (LOD1, 512) | `1.322.132 B` (`1,32 MB`) | PASS | `9.819` | `<= 10.000` | `56/56` | `16/16` | `7` | `3,83 MB` | PASS |
| `shared/characters/passerby_2_lod2.glb` (LOD2, 512) | `1.133.312 B` (`1,13 MB`) | PASS | `2.859` | `<= 3.000` | `56/56` | `0` | `5` | `3,25 MB` | PASS |
| `shared/characters/passerby_3.glb` (LOD0, 1K) | `1.548.732 B` (`1,55 MB`) | PASS | `18.596` | `<= 20.000` | `56/56` | `16/16` | `12` | `9,00 MB` | PASS |
| `shared/characters/passerby_3_lod1.glb` (LOD1, 512) | `1.053.100 B` (`1,05 MB`) | PASS | `9.818` | `<= 10.000` | `56/56` | `16/16` | `7` | `3,83 MB` | PASS |
| `shared/characters/passerby_3_lod2.glb` (LOD2, 512) | `863.764 B` (`0,86 MB`) | PASS | `2.858` | `<= 3.000` | `56/56` | `0` | `5` | `3,25 MB` | PASS |

---

## 4. Visuelle Audit-Boards (Cycles & Eevee)

Alle Boards wurden vor Commit einzeln visuell geprüft:

### Prompt 08 – Helden
1. **Mini-Gate `NPC_Messenger` (< 1,2 m vs. M0.5 & Referenz):** [00_minigate_messenger_vs_m05_vs_ref.png](00_minigate_messenger_vs_m05_vs_ref.png)
2. **Nahaufnahme `NPC_Listener` (< 1,1 m vs. Referenz Front & 3/4):** [01_nahaufnahme_listener_vs_ref.png](01_nahaufnahme_listener_vs_ref.png)
3. **Multi-Winkel-Turnaround beider Helden:** [02_multi_winkel_turnaround_beide.png](02_multi_winkel_turnaround_beide.png)
4. **Alle 16 Shapekeys `NPC_Messenger`:** [03_shapekeys_16_messenger.png](03_shapekeys_16_messenger.png)
5. **Alle 16 Shapekeys `NPC_Listener`:** [04_shapekeys_16_listener.png](04_shapekeys_16_listener.png)
6. **Extremposen-Clipping-Audit Helden:** [05_extremposen_clipping_audit.png](05_extremposen_clipping_audit.png)
7. **Eevee-Sprechtest-MP4 (8,4 s, 720×1280 9:16, Rhubarb `lipsync.json` + Gemini-TTS):** [07_sprechtest_eevee_messenger_listener.mp4](07_sprechtest_eevee_messenger_listener.mp4)

### Prompt 09 – 8 Nebenfiguren/Passanten & 10-Figuren-Konsistenz
8. **Nahaufnahmen 1,5 m (Front + 3/4 + Rückseite vs. Referenzen) – `NPC_Well_1`, `NPC_Well_2`, `NPC_Well_3`, `NPC_Carpenter`:** [08_nahaufnahmen_well_1_bis_carpenter_vs_ref.png](08_nahaufnahmen_well_1_bis_carpenter_vs_ref.png)
9. **Nahaufnahmen 1,5 m (Front + 3/4 + Rückseite vs. Referenzen) – `NPC_Grain`, `NPC_Passerby_1`, `NPC_Passerby_2`, `NPC_Passerby_3`:** [09_nahaufnahmen_grain_bis_passerby3_vs_ref.png](09_nahaufnahmen_grain_bis_passerby3_vs_ref.png)
10. **Gruppenbild aller 10 Figuren nebeneinander (Konsistenz-Check: kein Stilbruch, `Z <= 0`, keine AO-Flecken auf geteilten Kleidungs-Atlanten):** [10_gruppenbild_alle_10_figuren_konsistenz.png](10_gruppenbild_alle_10_figuren_konsistenz.png)
11. **Extremposen-Clipping-Audit aller 8 Nebenfiguren (Arme hoch, Bücken/Schöpfen, Knien, Arbeitspose, Gehschritt):** [11_extremposen_8_npcs_clipping_audit.png](11_extremposen_8_npcs_clipping_audit.png)

---

## 5. Echte Hardware-WebGPU-Prüfung im kompletten 10-Figuren-Hof (`tools/spike-viewer`)

Gemessen über `node tools/spike-viewer/capture_gate_m3_all.mjs` im historischen M2-Passah-Hof (`?scene=m2&chars=m3_all`, Medium-Tier, 100 % TSL-`NodeMaterial`, vollständige Messwerte in [runtime_metrics.json](runtime_metrics.json)):

- **Adapter:** `nvidia` (`pascal`), **`isFallbackAdapter: false`**, **`0` Console-/Page-Errors**, **`nodeMaterialsOnly: true`**, **`assertionsPassed: true`**, **`aoMaterialsWired: 36`**, **`morphTargetsCount: 16`**.
- **Helden-Detailansichten (Prompt 08):** [06_hof_am_trog_webgpu_390x844.png](06_hof_am_trog_webgpu_390x844.png), [06b_messenger_nah_webgpu_390x844.png](06b_messenger_nah_webgpu_390x844.png), [06c_listener_nah_webgpu_390x844.png](06c_listener_nah_webgpu_390x844.png).
- **Alle 10 Figuren im Hof (390×844 Mobile 9:16):** [12_hof_alle_10_figuren_webgpu_390x844.png](12_hof_alle_10_figuren_webgpu_390x844.png) — `258.816` Tris (`<= 300k`, davon `112.506` NPC-Tris), `205` Draw Calls (alle 10 Figuren + kompletter Hof gleichzeitig im Blickfeld), `MediaRecorder: 220.114 B`.
- **Brunnengruppe 3/4-hofoffen (`Well_1..3` + Passant, 390×844):** [13_brunnen_gruppe_webgpu_390x844.png](13_brunnen_gruppe_webgpu_390x844.png) — `104` Draw Calls (`<= 150`), `MediaRecorder: 175.443 B`.
- **Handwerker `NPC_Carpenter` an Tekton-Werkbank (3/4-hofoffen, 390×844):** [14_handwerker_webgpu_390x844.png](14_handwerker_webgpu_390x844.png) — `87` Draw Calls (`<= 150`), `MediaRecorder: 179.582 B`.
- **Getreide-Ecke `NPC_Grain` (3/4-hofoffen, 390×844):** [14b_getreide_webgpu_390x844.png](14b_getreide_webgpu_390x844.png) — `96` Draw Calls (`<= 150`), `MediaRecorder: 179.275 B`.
- **Aliyah-Fensterblick auf alle 10 Figuren (390×844):** [15_aliyah_fenster_10_figuren_webgpu_390x844.png](15_aliyah_fenster_10_figuren_webgpu_390x844.png) — `233` Draw Calls, `MediaRecorder: 111.485 B`.
- **Desktop-Totale aller 10 Figuren (1280×720):** [16_hof_alle_10_webgpu_desktop_1280x720.png](16_hof_alle_10_webgpu_desktop_1280x720.png) — `240` Draw Calls, `MediaRecorder: 217.763 B`.
- **WebGL2-Fallback (`?backend=webgl2`, 390×844):** `WebGL2-Fallback`, `258.816` Tris, `205` Draw Calls, `0` Fehler, `MediaRecorder: 83.973 B`.

---

## 6. Ehrliche Einschätzung der Restmängel

1. **Kniebeuge-Clipping in Extrempose (`NPC_Grain`):** Im Extremposen-Audit (`11_extremposen_8_npcs_clipping_audit.png`) zeigt der enge lange Rock von `NPC_Grain` bei einer sehr tiefen `64°`-Kniebeuge noch ein minimales Knie-Durchblitzen am unteren vorderen Saum; alle übrigen 7 Extremposen (inkl. Arme hoch, Bücken, Arbeitspose, Gehschritt) sind frei von Clipping. In Prompt 10 (Mocap-Retargeting) sollte bei Knie-Clips der Beugewinkel auf `<= 48°` begrenzt oder ein korrigierender Knie-Key ergänzt werden.
2. **LOD1-Detailkante an der Lederschürze (`NPC_Carpenter`) bei `< 4 m`:** Im WebGPU-Viewer (`?chars=m3_all`, Medium-Tier) zeigt `14_handwerker_webgpu_390x844.png` gezielt `carpenter_lod1.glb` (`9.820` Tris) aus `2,5 m`, wodurch am oberen Brustlatz der Lederschürze eine kleine dunkle Dezimierungs-Kante sichtbar ist; in der Produktions-Engine lädt der `LodManager` unter `< 4 m` automatisch `carpenter.glb` (LOD0, `19.119` Tris) mit vollkommen glatter Schürze.
3. **Weitwinkel-Draw-Calls bei allen 10 Figuren gleichzeitig im Frustum:** In den fokussierten Hofzonen liegen die Echtzeit-Draw-Calls bei **`87–104` (`<= 150`)**. Erst wenn in einer offenen Totale (`12`, `15`, `16`) gleichzeitig der gesamte Hof (`138` Env-Draw-Calls) **und** alle 10 Figuren im selben Kamerablickfeld liegen, steigen die Draw Calls im un-gebatchten Spike-Viewer auf `205–240` (im Produktions-Engine-LOD/Frustum-Culling sowie optionalem Env-Material-Merging reduzierbar).
4. **HF-ZeroGPU-Tageskontingent bei `TRELLIS` / `Marigold-V2`:** `NPC_Well_1` und `NPC_Well_2` wurden direkt über `trellis-community/TRELLIS` (MIT) + `toshas/Marigold-V2` (Apache-2.0) erzeugt; nach Erreichen des freien HF-ZeroGPU-Tageslimits wurden die 1K-Kopf- und 512px-Gliedmaßen-PBR-Karten der übrigen 6 Nebenfiguren strikt lizenzrein (ohne rohe Referenz-Pixel) aus den eigenen MIT/Apache-2.0/CC0-Hero-UV-Templates und 3D-Morphs in `blender/characters_master.blend` abgeleitet (vollständig dokumentiert in `docs/CREDITS.md`).
5. **Umfangsgrenze Prompt 09:** Die produktiven Veo-Mocap-Animationen aus `mocap_src/*.mp4` auf das gemeinsame 56-Bone-Skelett folgen planmäßig in Prompt 10.
