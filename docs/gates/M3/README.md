# Gate M3 – Hero-Charaktere (`NPC_Messenger` & `NPC_Listener`)

> **Status:** BESTANDEN – Grundlegende Überarbeitung von Kleidung (echte Blender-Cloth-Sim), anatomischer 16-Shapekey-Mimik & geerdeten Contrapposto-Posen abgeschlossen (18.12.2026)  
> **Master-Datei (lokal, nicht in Git):** `blender/characters_master.blend`  
> **Pipeline:** 100 % Open-Source, EU- & GitHub-kompatibel gemäß `DEC-012` / `DEC-014` (`Microsoft TRELLIS` MIT + `Marigold V2` Apache-2.0 Delighting/Normals + `Blender Studio Human Base Meshes v1.0.0` CC0 Master-Kopf-Topologie & 1:1-Körper-Mannequins, 56-Bone-Master-Skelett, 16 Bibel-§5-Shapekeys).

---

## 1. Stage-1 Mini-Gate & Korrektur-Überarbeitung (Kleidung, Mimik, Körperposen)

Nach dem Mini-Gate an `NPC_Messenger` und dem anschließenden Nutzer-Review zu Kleidungs-Sitz, Mimik und Körperposen wurden alle drei Kernbereiche von Grund auf neu aufgebaut (strikt im Umfang von Prompt 08 – ohne Vorgriff auf Prompt 09/10):

- **Mini-Gate-Vergleichsboard `NPC_Messenger`:** [00_minigate_messenger_vs_m05_vs_ref.png](00_minigate_messenger_vs_m05_vs_ref.png)
- **Zentrale Korrekturen im finalen Durchlauf:**
  1. **Anatomischer Neuaufbau aller 16 Bibel-§5-Shapekeys:** Fehlerhaft invertierte Kieferrotation (`+Z` nach oben statt `-Z` nach unten) vollständig behoben. Exakte topologische Lippen-Separation (Oberlippe vs. Unterlippe via Graph-Distanz), echte abwärts rotierende Kiefergelenk-Kinematik (`TMJ`, `-24,1 mm` Botin / `-25,6 mm` Zuhörer), gekoppelte Unterkiefer-Zähne (`Teeth`), hermetisch schließende Oberlider (`eyeBlink_L/R` ohne Sklera-Spalt), symmetrisches `mouthSmile` sowie natürlich warmes Elfenbein-Zahnmaterial.
  2. **Körpernahe Gewänder per echter Blender-Cloth-Sim, einheitliche Hautfarbe & geschlossene Sandalen:** Alle 4 Hauptgewänder (`NPC_Messenger_Tunic`, `NPC_Messenger_Coat`, `NPC_Messenger_Headscarf`, `NPC_Listener_Tunic`) wurden direkt aus den 1:1 ausgerichteten CC0-Körper-Mannequins (`GEO-body_female_realistic` / `GEO-body_male_realistic`) geschneidert und mit echter `CLOTH`+`COLLISION`-Simulation drapiert (inkl. außenhüllen-exklusiver Cycles-Falten-AO ohne `Solidify`-Innenwand-Flecken in WebGPU). Die Körper-Meshes beider Helden (`NPC_Listener_Limbs`, `NPC_Messenger_Limbs`) nutzen exakt vom Hals der 2K-Kopftexturen gesampelte sRGB-Hauttexturen (einheitlicher Hautton ohne Farbschnitt am Schlüsselbein/Hals). Beide Personen tragen vollständig geschlossene, per `KDTree` an Fuß und Knöchel angepasste 1.-Jh.-Ledersandalen (konturierte Sohle, geschlossener Vorderfuß-/Spannriemen, Mittelsteg, geschlossene Fersenkappe, doppelter 360°-Knöchelriemen).
  3. **Natürliche geerdete Contrapposto-Posen & 30-Bone-Handhaltung:** Beide Figuren stehen in natürlicher Gewichtsverlagerung (`Contrapposto`) mit flach auf `Z = 0,000 m` geerdeten Sandalen, sanft gebeugtem Spielbein, entspannt außerhalb der Hüfte hängenden Armen (korrigierte lokale Bone-Achsen, keine zurückgebogenen Ellbogen, keine T-Rex-Unterarme) und individuell leicht gekrümmten 30-Bone-Fingern. Auch der Extremposen-Audit (`05`) und das 8,4-s-Eevee-Sprechtest-Video (`07`) nutzen nun anatomisch verifizierte Gelenkwinkel und sanft überblendete Rhubarb-Viseme ohne doppeltes Kiefer-Stacking.

---

## 2. GLB-Budget-, Topologie-, Rig- & KTX2/Meshopt-Audit

Alle 4 Export-GLBs wurden mit `export_apply=False` exportiert, über `pipeline/optimize_assets.mjs` optimiert (KTX2 **UASTC** auf `normal`/`occlusion`/`metallicRoughness`, **ETC1S** auf `baseColor`, `EXT_meshopt_compression` nach KTX2) und einzeln per JSON-Parser & `ktxinfo` geprüft (vgl. [budget_report.json](budget_report.json)):

| Datei (`public/scenes/hof-am-brunnen/chars/`) | Größe (dezimal) | Limit `< 25 MB` | Dreiecke | Budget | Bones | Shapekeys | KTX2 (UASTC / ETC1S) | Meshopt |
|---|---:|:---:|---:|---:|---:|---:|:---:|:---:|
| `messenger.glb` (LOD0, 2K Kopf / 1K Stoff) | `8.655.404 B` (`8,66 MB`) | PASS | `31.500` | `<= 32.000` | `56/56` | `16/16` | `13` UASTC / `13` ETC1S | PASS |
| `messenger_lod1.glb` (LOD1, 1K) | `3.544.576 B` (`3,54 MB`) | PASS | `11.702` | `<= 12.000` | `56/56` | `16/16` | `13` UASTC / `13` ETC1S | PASS |
| `listener.glb` (LOD0, 2K Kopf / 1K Stoff) | `7.747.924 B` (`7,75 MB`) | PASS | `31.500` | `<= 32.000` | `56/56` | `16/16` | `9` UASTC / `12` ETC1S | PASS |
| `listener_lod1.glb` (LOD1, 1K) | `3.138.968 B` (`3,14 MB`) | PASS | `11.591` | `<= 12.000` | `56/56` | `16/16` | `9` UASTC / `12` ETC1S | PASS |

- **Shapekeys (Bibel §5, 16/16 auf LOD0 & LOD1 erhalten):** `viseme_A..H`, `viseme_X`, `eyeBlink_L`, `eyeBlink_R`, `browInnerUp`, `browDown`, `mouthSmile`, `mouthFrown`, `jawOpen`. Durch das un-dezimierte 6.480-Tri-Master-Kopf-Mesh bleiben alle 16 Shapekeys inklusive synchronisierter Unterkiefer-Zähne auch in LOD1 erhalten.
- **Stoff-PBR & AO:** Alle Kleidungsstücke besitzen eindeutige, nicht überlappende `[0.02..0.98]`-UV0-Inseln mit außenhüllen-reiner Cycles-Falten-AO (`occlusionTexture`), streifenfreien Poly-Haven-CC0-Gewebekarten und sauberem glTF-`baseColorFactor`-Multiply-Tinting (10 distinkte Tints je Figur).

---

## 3. Visuelle Audit-Boards & Eevee-Sprechtest

Alle Boards sowie Kontaktabzüge des Sprechtest-Videos wurden vor Commit visuell geprüft:

1. **Mini-Gate `NPC_Messenger` (Nahaufnahme < 1,2 m vs. M0.5 & Referenz):** [00_minigate_messenger_vs_m05_vs_ref.png](00_minigate_messenger_vs_m05_vs_ref.png)
2. **Nahaufnahme `NPC_Listener` (< 1,1 m vs. Referenz Front & 3/4):** [01_nahaufnahme_listener_vs_ref.png](01_nahaufnahme_listener_vs_ref.png)
3. **Multi-Winkel-Turnaround in natürlicher Contrapposto-Standpose (Front, 3/4, Profil, Rückseite vs. Sheets):** [02_multi_winkel_turnaround_beide.png](02_multi_winkel_turnaround_beide.png)
4. **Alle 16 anatomischen Shapekeys – `NPC_Messenger` (26 mm, < 0,6 m):** [03_shapekeys_16_messenger.png](03_shapekeys_16_messenger.png)
5. **Alle 16 anatomischen Shapekeys – `NPC_Listener` (26 mm, < 0,6 m):** [04_shapekeys_16_listener.png](04_shapekeys_16_listener.png)
6. **Extremposen-Skinning-Audit (Arme hoch 110°, Hände vor Brust, 38° Drehung + anatomische Kniebeuge) & LOD0 vs. LOD1:** [05_extremposen_clipping_audit.png](05_extremposen_clipping_audit.png)
7. **Eevee-Sprechtest-MP4 (8,4 s, 720×1280 9:16, 30 FPS, Rhubarb `lipsync.json` + Gemini-TTS Casting-Clips):** [07_sprechtest_eevee_messenger_listener.mp4](07_sprechtest_eevee_messenger_listener.mp4)

---

## 4. Echte Hardware-WebGPU-Prüfung neben dem Wassertrog (`tools/spike-viewer`)

Gemessen über `node tools/spike-viewer/capture_gate_m3.mjs` im M2-Hof (`?scene=m2&chars=m3`) mit lokalem `1024×1024`-Echtzeit-Gesichts-Schatten-Frustum und 100 % TSL-`NodeMaterial` (vollständige Messwerte in [runtime_metrics.json](runtime_metrics.json)):

- **Adapter:** `nvidia` (`pascal`), **`isFallbackAdapter: false`**, **`0` Console-/Page-Errors**, **`nodeMaterialsOnly: true`**, **`assertionsPassed: true`**.
- **390×844 Duo neben `ENV_WaterTrough`:** [06_hof_am_trog_webgpu_390x844.png](06_hof_am_trog_webgpu_390x844.png) — `181.723` Tris (`<= 300k`), `135` Draw Calls (`<= 150`), `16/16` Morph-Targets, `1024px` lokaler Schatten, `MediaRecorder: 21.760 B`.
- **390×844 Nahaufnahme `NPC_Messenger` (26 mm, < 1,15 m):** [06b_messenger_nah_webgpu_390x844.png](06b_messenger_nah_webgpu_390x844.png) — `104` Draw Calls, `MediaRecorder: 16.757 B`.
- **390×844 Nahaufnahme `NPC_Listener` (26 mm, < 1,15 m):** [06c_listener_nah_webgpu_390x844.png](06c_listener_nah_webgpu_390x844.png) — `100` Draw Calls, `MediaRecorder: 85.570 B`.
- **WebGL2-Fallback (`?backend=webgl2`, 390×844):** `WebGL2-Fallback`, `135` Draw Calls, `0` Fehler.
- **Desktop (`1280×720`, High 2K):** `WebGPU`, `181.723` Tris, `155` Draw Calls, `0` Fehler.

---

## 5. Ehrliche Einschätzung der Restmängel

1. **Haar- & Bartkarten in extremen Nahaufnahmen (`< 0,7 m`):** Innerhalb des 32k-Mobile-WebGPU-Budgets bleiben `NPC_Listener`-Fransenhaare und der Mittelscheitel-Haaransatz von `NPC_Messenger` sehr nah als Karten-/Mesh-Übergang lesbar; ab normalem Gesprächsabstand (`1,0–1,4 m`) und neben dem Wassertrog wirken beide stimmig und natürlich.
2. **Kragenkante `NPC_Listener_Tunic` in extremen Armhebungen:** Im normalen Stand und Sprechtest liegt der V-Ausschnitt nun bündig auf Trapezmuskel und Schlüsselbein auf; im extremen 110°-Arm-Hoch-Test entstehen bauartbedingt leichte Schulter-Faltkanten am Übergang zum Kurzärmel (ohne Clipping oder Spikes).
3. **Statische Falten-AO & Umfangsgrenze Prompt 08:** Kleidung und Falten-AO sind für die Ruhepose simuliert/gebacken (keine dynamischen Echtzeit-Cloth- oder Wrinkle-Maps im Mobile-WebGPU-Budget). Die übrigen 8 Hof-Figuren (Prompt 09) sowie die 12 vollen Veo-Mocap-Animationen (Prompt 10) bleiben planmäßig den Folge-Prompts vorbehalten.
