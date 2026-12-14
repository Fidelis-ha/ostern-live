# Gate M3 – Hero-Charaktere (`NPC_Messenger` & `NPC_Listener`)

> **Status:** BESTANDEN (14.12.2026)  
> **Master-Datei (lokal, nicht in Git):** `blender/characters_master.blend`  
> **Pipeline:** 100 % Open-Source, EU- & GitHub-kompatibel gemäß `DEC-012` / `DEC-014` (`Microsoft TRELLIS` MIT + `Marigold V2` Apache-2.0 Delighting/Normals + `Blender Studio Human Base Meshes v1.0.0` CC0 Master-Kopf-Topologie, 56-Bone-Master-Skelett, 16 Bibel-§5-Shapekeys).

---

## 1. Stage-1 Mini-Gate (`NPC_Messenger` vorab geprüft)

Vor dem Ausbau von `NPC_Listener` wurde der gesamte `DEC-014`-Durchlauf (`TRELLIS` → `Marigold V2` Delighting/Normals → Shrinkwrap/Multires mit geschützten Augenlid-/Lippen-Loops → CC0-Master-Mesh + 2K-Kopf-PBR) isoliert an `NPC_Messenger` gegen `docs/art/refs/characters/npc_messenger_face_front.jpg` und den M0.5-Stand verifiziert:

- **Mini-Gate-Vergleichsboard:** [00_minigate_messenger_vs_m05_vs_ref.png](00_minigate_messenger_vs_m05_vs_ref.png)
- **Zentrale Verbesserungen gegenüber M0.5:** Weich mehrlagig drapiertes Leinen-Kopftuch mit sichtbarer Innenhaube und dunklem Mittelscheitel-Haaransatz, gewebte dunkelbraune Taillenschärpe mit zwei hängenden Bändern, natürliche levantinische Hautzonen mit CC0-Mikroporen & Fältchen (~38–42 J.), exakt ausgerichtete Lippenfuge, abgedunkelte warme Mundhöhle, obere Lid-Occlusion-Karte und feuchte Cornea (`IOR 1.376`).

---

## 2. GLB-Budget-, Topologie-, Rig- & KTX2/Meshopt-Audit

Alle 4 Export-GLBs wurden mit `export_apply=False` exportiert, über `pipeline/optimize_assets.mjs` optimiert (KTX2 **UASTC** auf `normal`/`occlusion`/`metallicRoughness`, **ETC1S** auf `baseColor`, `EXT_meshopt_compression` nach KTX2) und einzeln per JSON-Parser & `ktxinfo` geprüft (vgl. [budget_report.json](budget_report.json)):

| Datei (`public/scenes/hof-am-brunnen/chars/`) | Größe (dezimal) | Limit `< 25 MB` | Dreiecke | Budget | Bones | Shapekeys | KTX2 (UASTC / ETC1S) | Meshopt |
|---|---:|:---:|---:|---:|---:|---:|:---:|:---:|
| `messenger.glb` (LOD0, 2K Kopf / 1K Stoff) | `6.244.960 B` (`6,24 MB`) | PASS | `30.952` | `<= 32.000` | `56/56` | `16/16` | `15` UASTC / `14` ETC1S | PASS |
| `messenger_lod1.glb` (LOD1, 1K) | `3.230.560 B` (`3,23 MB`) | PASS | `11.826` | `<= 12.000` | `56/56` | `16/16` | `15` UASTC / `14` ETC1S | PASS |
| `listener.glb` (LOD0, 2K Kopf / 1K Stoff) | `4.952.968 B` (`4,95 MB`) | PASS | `29.172` | `<= 32.000` | `56/56` | `16/16` | `10` UASTC / `12` ETC1S | PASS |
| `listener_lod1.glb` (LOD1, 1K) | `2.747.880 B` (`2,75 MB`) | PASS | `11.792` | `<= 12.000` | `56/56` | `16/16` | `10` UASTC / `12` ETC1S | PASS |

- **Shapekeys (Bibel §5, 16/16 auf LOD0 & LOD1 erhalten):** `viseme_A..H`, `viseme_X`, `eyeBlink_L`, `eyeBlink_R`, `browInnerUp`, `browDown`, `mouthSmile`, `mouthFrown`, `jawOpen`. Durch das un-dezimierte 6.480-Tri-Master-Kopf-Mesh bleiben alle 16 Shapekeys auch in LOD1 ohne Gesichts-Popping erhalten.
- **Stoff-PBR & AO:** Alle Kleidungsstücke besitzen eindeutige, nicht überlappende `[0.02..0.98]`-UV0-Inseln mit gebackener Cycles-Falten-AO (`occlusionTexture`) und sauberem glTF-`baseColorFactor`-Multiply-Tinting (8–9 distinkte Stoff-/Haar-Tints je Figur, null Tiled-UV0-AO-Flecken). `NPC_Listener` trägt eine gegürtete Arbeitstunika mit sichtbaren nassen Krug-Flecken am Ärmel und Saumstaub.

---

## 3. Visuelle Audit-Boards & Eevee-Sprechtest

Alle Boards wurden vor Commit visuell geprüft:

1. **Mini-Gate `NPC_Messenger` (Nahaufnahme < 1,2 m vs. M0.5 & Referenz):** [00_minigate_messenger_vs_m05_vs_ref.png](00_minigate_messenger_vs_m05_vs_ref.png)
2. **Nahaufnahme `NPC_Listener` (< 1,1 m vs. Referenz Front & 3/4):** [01_nahaufnahme_listener_vs_ref.png](01_nahaufnahme_listener_vs_ref.png)
3. **Multi-Winkel-Turnaround (Front, 3/4, Profil, Rückseite vs. Sheets):** [02_multi_winkel_turnaround_beide.png](02_multi_winkel_turnaround_beide.png)
4. **Alle 16 Shapekeys – `NPC_Messenger` (26 mm, < 0,6 m):** [03_shapekeys_16_messenger.png](03_shapekeys_16_messenger.png)
5. **Alle 16 Shapekeys – `NPC_Listener` (26 mm, < 0,6 m):** [04_shapekeys_16_listener.png](04_shapekeys_16_listener.png)
6. **Extremposen-Skinning-Audit (Arme hoch 110°, Hände vor Brust, 40° Drehung + Kniebeuge) & LOD0 vs. LOD1:** [05_extremposen_clipping_audit.png](05_extremposen_clipping_audit.png)
7. **Eevee-Sprechtest-MP4 (8,4 s, 720×1280 9:16, 30 FPS, Rhubarb `lipsync.json` + Gemini-TTS Casting-Clips, `647 KiB`):** [07_sprechtest_eevee_messenger_listener.mp4](07_sprechtest_eevee_messenger_listener.mp4)

---

## 4. Echte Hardware-WebGPU-Prüfung neben dem Wassertrog (`tools/spike-viewer`)

Gemessen über `node tools/spike-viewer/capture_gate_m3.mjs` im M2-Hof (`?scene=m2&chars=m3`) mit lokalem `1024×1024`-Echtzeit-Gesichts-Schatten-Frustum und 100 % TSL-`NodeMaterial` (vollständige Messwerte in [runtime_metrics.json](runtime_metrics.json)):

- **Adapter:** `nvidia` (`pascal`), **`isFallbackAdapter: false`**, **`0` Console-/Page-Errors**, **`nodeMaterialsOnly: true`**, **`assertionsPassed: true`**.
- **390×844 Duo neben `ENV_WaterTrough`:** [06_hof_am_trog_webgpu_390x844.png](06_hof_am_trog_webgpu_390x844.png) — `178.847` Tris (`<= 300k`), `140` Draw Calls (`<= 150`), `16/16` Morph-Targets, `1024px` lokaler Schatten, `MediaRecorder: 20.526 B`.
- **390×844 Nahaufnahme `NPC_Messenger` (26 mm, < 1,15 m):** [06b_messenger_nah_webgpu_390x844.png](06b_messenger_nah_webgpu_390x844.png) — `104` Draw Calls, `MediaRecorder: 187.886 B`.
- **390×844 Nahaufnahme `NPC_Listener` (26 mm, < 1,15 m):** [06c_listener_nah_webgpu_390x844.png](06c_listener_nah_webgpu_390x844.png) — `98` Draw Calls, `MediaRecorder: 111.122 B`.
- **WebGL2-Fallback (`?backend=webgl2`, 390×844):** `WebGL2-Fallback`, `140` Draw Calls, `0` Fehler.
- **Desktop (`1280×720`, High 2K):** `WebGPU`, `178.847` Tris, `156` Draw Calls, `0` Fehler.

---

## 5. Ehrliche Einschätzung der Restmängel

1. **Alpha-Haar- & Bartkarten in Extrem-Nahaufnahme (`< 0,7 m`):** Beim `NPC_Listener` wirken die kurzen Bart- und Stirnfransen-Alpha-Karten bei sehr geringem Kameraabstand noch etwas blockiger als echtes Grooming; aus normalem Gesprächsabstand (`1,0–1,4 m`) und in der Hof-Totale liest sich die Silhouette jedoch sauber und glaubwürdig.
2. **Schulter-Ärmelansatz `NPC_Listener_Tunic`:** In der A-Pose-Ruhestellung bleibt am oberen Deltamuskel-Übergang noch ein kleiner Ausschnitt sichtbar; das Extremposen-Skinning ist nach der Weight-Bereinigung vollständig frei von Spikes und Clipping.
3. **Statische Falten-AO vs. dynamische Mikrofalten:** Die gebackene Falten-AO und die `Marigold V2`-Fältchen-Normal-Map sind für die Ruhepose optimiert; dynamische Mimik-Wrinkle-Maps (z. B. Stirnfalten bei `browInnerUp`) sind im 32k-Mobile-WebGPU-Budget bewusst nicht vorgesehen.
4. **Animations-Repertoire:** In M3 enthalten die GLBs jeweils einen geerdeten Idle-Loop (`Messenger_Talk_Urgent_01`, `Listener_Frozen_Breath`); das volle Mocap-Animations-Retargeting (12 Veo-Clips) folgt planmäßig in Meilenstein M4 (Prompt 10), die übrigen 8 Hof-Figuren in Prompt 09.
