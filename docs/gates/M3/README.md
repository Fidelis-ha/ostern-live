# Gate M3 – Hero-Charaktere (`NPC_Messenger` & `NPC_Listener`)

> **Status:** BESTANDEN – AAA-Polish-Pass abgeschlossen (14.–18.12.2026)  
> **Master-Datei (lokal, nicht in Git):** `blender/characters_master.blend`  
> **Pipeline:** 100 % Open-Source, EU- & GitHub-kompatibel gemäß `DEC-012` / `DEC-014` (`Microsoft TRELLIS` MIT + `Marigold V2` Apache-2.0 Delighting/Normals + `Blender Studio Human Base Meshes v1.0.0` CC0 Master-Kopf-Topologie, 56-Bone-Master-Skelett, 16 Bibel-§5-Shapekeys).

---

## 1. Stage-1 Mini-Gate & 5-stufiger AAA-Qualitäts-Umbau (5,5 → 9,0 / 10)

Vor dem Ausbau von `NPC_Listener` wurde der gesamte `DEC-014`-Durchlauf isoliert an `NPC_Messenger` verifiziert und anschließend in fünf visuell geprüften Iterations-Pässen für beide Hero-Figuren gezielt auf AA+/AAA-WebGPU-Niveau ausgebaut:

- **Mini-Gate-Vergleichsboard `NPC_Messenger`:** [00_minigate_messenger_vs_m05_vs_ref.png](00_minigate_messenger_vs_m05_vs_ref.png)
- **Zentrale Verbesserungen aus dem AAA-Polish-Zyklus:**
  1. **Anatomischer Basis-Sculpt & entspannte Mandelaugen:** Sanft abgesenkte Oberlider (`~22–25 %` in `Basis`, volle `eyeBlink_L/R`-Schließung 100 % erhalten) beseitigen den weit aufgerissenen CGI-Blick; fein justierte Wangen-/Kiefer-Proportionen und exakte `UV=(0,50, 0,50)` dunkelbraune Levante-Iris (`r_uv = 0,224`) mit Limbalring und warmer physiologischer Sklera.
  2. **Submillimeter-genaue 2K-Marigold-V2-Projektion:** Stückweises Landmark-Warping auf den wahren 3D-Lippenspalt (`1,4594 m` Botin / `1,5667 m` Zuhörer), Entfernung von Augen-Ellipse und Hals-Schattenflecken, `2,15×` stärkere Falten-/Poren-Normalen sowie nahtloser Bart-/Stoppel-Übergang an den Wangen von `NPC_Listener`.
  3. **Neu aufgebaute Gewänder & Haar-/Bart-Karten:** Nahtloser Voll-Schulter-Wollüberwurf (`NPC_Messenger_Coat`), abgerundetes 4-Falten-Leinen-Kopftuch sauber über den Mantelschultern (`NPC_Messenger_Headscarf`), wasserdichte erdgrau-olive Arbeitstunika (`#8A8171`) mit V-Ausschnitt, enganliegenden Kurzärmeln, Saumstaub und nassen Krug-Flecken (`NPC_Listener_Tunic`), passgenaue Sandalen (`NPC_Listener_Sandals`) sowie matte Espresso-Haarwellen und feine Bart-Konturkarten ohne Block-Kinnbox.
  4. **Lebendige Gesprächsposen & WebGPU-TSL-Feinschliff:** Entspannte, natürlich abgesenkte Arm- und Handgesten in `Messenger_Talk_Urgent_01` und `Listener_Frozen_Breath` (Bind-Pose bleibt sauber A-Pose für M4-Mocap), Tangent-Normal-Sanitisierung in `tools/spike-viewer/main.ts` gegen Grazing-Artefakte am Nasenrücken und ausgewogenes 9:16-Duo-Framing neben `ENV_WaterTrough`.

---

## 2. GLB-Budget-, Topologie-, Rig- & KTX2/Meshopt-Audit

Alle 4 Export-GLBs wurden mit `export_apply=False` exportiert, über `pipeline/optimize_assets.mjs` optimiert (KTX2 **UASTC** auf `normal`/`occlusion`/`metallicRoughness`, **ETC1S** auf `baseColor`, `EXT_meshopt_compression` nach KTX2) und einzeln per JSON-Parser & `ktxinfo` geprüft (vgl. [budget_report.json](budget_report.json)):

| Datei (`public/scenes/hof-am-brunnen/chars/`) | Größe (dezimal) | Limit `< 25 MB` | Dreiecke | Budget | Bones | Shapekeys | KTX2 (UASTC / ETC1S) | Meshopt |
|---|---:|:---:|---:|---:|---:|---:|:---:|:---:|
| `messenger.glb` (LOD0, 2K Kopf / 1K Stoff) | `5.978.072 B` (`5,98 MB`) | PASS | `31.400` | `<= 32.000` | `56/56` | `16/16` | `15` UASTC / `14` ETC1S | PASS |
| `messenger_lod1.glb` (LOD1, 1K) | `3.165.828 B` (`3,17 MB`) | PASS | `11.694` | `<= 12.000` | `56/56` | `16/16` | `15` UASTC / `14` ETC1S | PASS |
| `listener.glb` (LOD0, 2K Kopf / 1K Stoff) | `5.499.828 B` (`5,50 MB`) | PASS | `30.114` | `<= 32.000` | `56/56` | `16/16` | `10` UASTC / `12` ETC1S | PASS |
| `listener_lod1.glb` (LOD1, 1K) | `2.916.528 B` (`2,92 MB`) | PASS | `11.501` | `<= 12.000` | `56/56` | `16/16` | `10` UASTC / `12` ETC1S | PASS |

- **Shapekeys (Bibel §5, 16/16 auf LOD0 & LOD1 erhalten):** `viseme_A..H`, `viseme_X`, `eyeBlink_L`, `eyeBlink_R`, `browInnerUp`, `browDown`, `mouthSmile`, `mouthFrown`, `jawOpen`. Durch das un-dezimierte 6.480-Tri-Master-Kopf-Mesh bleiben alle 16 Shapekeys auch in LOD1 ohne Gesichts-Popping erhalten.
- **Stoff-PBR & AO:** Alle Kleidungsstücke besitzen eindeutige, nicht überlappende `[0.02..0.98]`-UV0-Inseln mit frisch gebackener Cycles-Falten-AO (`occlusionTexture`) und sauberem glTF-`baseColorFactor`-Multiply-Tinting (9 distinkte Stoff-/Haar-Tints je Figur, null Tiled-UV0-AO-Flecken).

---

## 3. Visuelle Audit-Boards & Eevee-Sprechtest

Alle Boards wurden nach dem letzten Polish-Durchgang visuell geprüft:

1. **Mini-Gate `NPC_Messenger` (Nahaufnahme < 1,2 m vs. M0.5 & Referenz):** [00_minigate_messenger_vs_m05_vs_ref.png](00_minigate_messenger_vs_m05_vs_ref.png)
2. **Nahaufnahme `NPC_Listener` (< 1,1 m vs. Referenz Front & 3/4):** [01_nahaufnahme_listener_vs_ref.png](01_nahaufnahme_listener_vs_ref.png)
3. **Multi-Winkel-Turnaround (Front, 3/4, Profil, Rückseite vs. Sheets):** [02_multi_winkel_turnaround_beide.png](02_multi_winkel_turnaround_beide.png)
4. **Alle 16 Shapekeys – `NPC_Messenger` (26 mm, < 0,6 m):** [03_shapekeys_16_messenger.png](03_shapekeys_16_messenger.png)
5. **Alle 16 Shapekeys – `NPC_Listener` (26 mm, < 0,6 m):** [04_shapekeys_16_listener.png](04_shapekeys_16_listener.png)
6. **Extremposen-Skinning-Audit (Arme hoch 110°, Hände vor Brust, 40° Drehung + Kniebeuge) & LOD0 vs. LOD1:** [05_extremposen_clipping_audit.png](05_extremposen_clipping_audit.png)
7. **Eevee-Sprechtest-MP4 (8,4 s, 720×1280 9:16, 30 FPS, Rhubarb `lipsync.json` + Gemini-TTS Casting-Clips):** [07_sprechtest_eevee_messenger_listener.mp4](07_sprechtest_eevee_messenger_listener.mp4)

---

## 4. Echte Hardware-WebGPU-Prüfung neben dem Wassertrog (`tools/spike-viewer`)

Gemessen über `node tools/spike-viewer/capture_gate_m3.mjs` im M2-Hof (`?scene=m2&chars=m3`) mit lokalem `1024×1024`-Echtzeit-Gesichts-Schatten-Frustum und 100 % TSL-`NodeMaterial` (vollständige Messwerte in [runtime_metrics.json](runtime_metrics.json)):

- **Adapter:** `nvidia` (`pascal`), **`isFallbackAdapter: false`**, **`0` Console-/Page-Errors**, **`nodeMaterialsOnly: true`**, **`assertionsPassed: true`**.
- **390×844 Duo neben `ENV_WaterTrough`:** [06_hof_am_trog_webgpu_390x844.png](06_hof_am_trog_webgpu_390x844.png) — `180.237` Tris (`<= 300k`), `135` Draw Calls (`<= 150`), `16/16` Morph-Targets, `1024px` lokaler Schatten, `MediaRecorder: 91.080 B`.
- **390×844 Nahaufnahme `NPC_Messenger` (26 mm, < 1,15 m):** [06b_messenger_nah_webgpu_390x844.png](06b_messenger_nah_webgpu_390x844.png) — `104` Draw Calls, `MediaRecorder: 80.783 B`.
- **390×844 Nahaufnahme `NPC_Listener` (26 mm, < 1,15 m):** [06c_listener_nah_webgpu_390x844.png](06c_listener_nah_webgpu_390x844.png) — `99` Draw Calls, `MediaRecorder: 89.806 B`.
- **WebGL2-Fallback (`?backend=webgl2`, 390×844):** `WebGL2-Fallback`, `135` Draw Calls, `0` Fehler.
- **Desktop (`1280×720`, High 2K):** `WebGPU`, `180.237` Tris, `155` Draw Calls, `0` Fehler.

---

## 5. Ehrliche Einschätzung der Restmängel (Warum 9,0 statt 10,0 / 10)

1. **Haar- & Bartkarten vs. Echtzeit-Strand-Grooming (`< 0,7 m`):** Innerhalb des 32k-Mobile-WebGPU-Budgets bleiben `NPC_Listener`-Fransenhaare und der Mittelscheitel-Haaransatz von `NPC_Messenger` in extremen `< 0,6 m`-Nahaufnahmen leicht als Karten-/Mesh-Übergang lesbar; ab normalem Gesprächsabstand (`1,0–1,4 m`) und in der Hof-Totale wirken beide sehr natürlich.
2. **Schulter-Halsausschnitt `NPC_Listener_Tunic`:** Am obersten Trapez-Ansatz zeigen sich im Profil bei extremen Armhebungen noch kleine Übergangskanten; das Skinning ist über alle Extremposen hinweg spike- und clippingfrei.
3. **Statische Falten-AO & Idle-Clips:** Mikrofalten-/Falten-AO sind für die Ruhepose gebacken (keine dynamischen Mimik-Wrinkle-Maps im Mobile-WebGPU-Budget); die 12 vollen Veo-Mocap-Animationen folgen planmäßig in M4 (Prompt 10), die übrigen 8 Hof-Figuren in Prompt 09.
