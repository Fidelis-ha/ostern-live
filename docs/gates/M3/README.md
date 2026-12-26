# Gate M3 – Hero-Charaktere (`NPC_Messenger` & `NPC_Listener`)

> **Status:** BESTANDEN – Vollständige anthropometrische Gesichtsproportio­nen-Verfeinerung (Augen, Nase, Mund & 16/16 Shapekeys), 3-lagiger volumetrischer Haar-Neuaufbau ohne WebGPU-Durchscheinen, radial-sicherer **7-Posen-Null-Clipping-Solver** (inkl. `110°` Arme hoch, Über-Kreuz-Brustgeste, `38°`-Drehung & Gehschritt) auf 100 % getrennten, durchgehenden, neu ankleidbaren CC0-Anatomie-Körpern (`NPC_*_BaseBody` & `NPC_*_Limbs`, 51 aktive anatomische VGs) sowie Hardware-WebGPU-Prüfung abgeschlossen (26.12.2026)  
> **Master-Datei (lokal, nicht in Git):** `blender/characters_master.blend`  
> **Pipeline:** 100 % Open-Source, EU- & GitHub-kompatibel gemäß `DEC-012` / `DEC-014` (`Microsoft TRELLIS` MIT + `Marigold V2` Apache-2.0 Delighting/Normals + `Blender Studio Human Base Meshes v1.0.0` CC0 Master-Kopf-Topologie & 1:1-Körper-Mannequins, 56-Bone-Master-Skelett, 16 Bibel-§5-Shapekeys, Poly Haven CC0 Stoff-/Leder-PBR).

---

## 1. Stage-1 Mini-Gate & Realismus-Überarbeitung (Proportionen, Haare, Bewegungs-Clipping, Anatomie & Kleidung)

Nach dem Mini-Gate an `NPC_Messenger` und den anschließenden Detail-Reviews wurden Gesichtsproportionen, volumetrische Haare, Kleidung-in-Bewegung, Anatomie, Zähne, Bart, Haut-/Stoff-PBR und asymmetrische Gewanddrapierung gezielt überarbeitet (strikt im Umfang von Prompt 08 – ohne Vorgriff auf Prompt 09/10):

- **Mini-Gate-Vergleichsboard `NPC_Messenger`:** [00_minigate_messenger_vs_m05_vs_ref.png](00_minigate_messenger_vs_m05_vs_ref.png)
- **Nahaufnahme-Vergleich `NPC_Listener`:** [01_nahaufnahme_listener_vs_ref.png](01_nahaufnahme_listener_vs_ref.png)
- **Zentrale Verbesserungen im finalen Stand:**
  1. **Anthropometrische Gesichtsproportionen & 16/16-Shapekey-Transport (26.12.2026):**
     - Die zuvor überproportionierten Augäpfel, Pupillenabstände (IPD), Nasenflügelbreiten und Mundbreiten wurden über eine glatte, differenzierbare Koordinatentransformation `W(p)` exakt auf adulte anthropometrische Zielwerte und die Figurenkarten (`npc_*_face_front.jpg`) kalibriert und identisch über **Basis + alle 16 Bibel-§5-Shapekeys** (`p_sk_neu = W(p_sk)`) auf Kopf, Zähne, Mundhöhle, Bart, Brauen, Wimpern, Tränenkarunkel, Lid-Occlusion, Innenhaube und Kopftuch-Kapuze transportiert:

     | Messgröße | `NPC_Messenger` (Vorher → Final) | Weiblicher Zielbereich | `NPC_Listener` (Vorher → Final) | Männlicher Zielbereich |
     |---|---:|---:|---:|---:|
     | Gesichtsbreite (`FaceW`) | `143,4 mm → 134,0 mm` | `134–138 mm` | `157,6 mm → 144,3 mm` | `142–148 mm` |
     | Kopfhöhe (`Crown–Chin`) | `237,4 mm → 222,6 mm` | `218–223 mm` | `254,7 mm → 238,7 mm` | `230–238 mm` |
     | Pupillenabstand (`IPD`) | `65,1 mm → 60,8 mm` | `60–61 mm` | `72,2 mm → 66,1 mm` | `63–66 mm` |
     | Augapfel-Durchmesser | `34,5 mm → 25,8 mm` | `~24–26 mm` | `38,3 mm → 26,6 mm` | `~24–26 mm` |
     | Nasenflügelbreite | `39,1 mm → 35,9 mm` | `~34–36 mm` | `41,9 mm → 39,0 mm` | `~37–40 mm` |
     | Mundbreite / Lippenhöhe | `-12 % X / -11 % Z` | natürlich entspannt | `-12 % X / -11 % Z` | natürlich entspannt |

     - Ruhige, mandelförmige Oberlider (`-2,2 mm` Messenger, `-2,8 mm` Listener + tiefer liegende levantinische Brauen `-2,2 mm`), 100 % sauberes Lidschließen (`eyeBlink_L/R = 1.0` ohne Augapfel-Durchdringung) und präzise Zähne bei `viseme_D = 1.0`.

  2. **3-lagiger volumetrischer Haar-Neuaufbau ohne WebGPU-Löcher (`100 %` Espresso-RGB-Backing, 26.12.2026):**
     - **Ursache früherer weißer Kronen-Blitzer in WebGPU behoben:** Alle 1K-Haar-PBR-Karten (`listener_haircap_*`, `listener_hairshell_*`, `messenger_hairshell_*`, `hair_strands_espresso_*`) nutzen durchgängig dunkles Espresso-RGB (`sRGB ~0.070, 0.054, 0.046`) auch hinter `alpha = 0` sowie matte Rauheit (`0.88–0.90`, `Specular 0.14`) – exakt abgestimmt auf Bart und Brauen.
     - **`NPC_Listener_HairCards` (`1.814` Tris):** (1) zurückgesetzte opake matte Unterkappe (`MAT_ListenerHairCap`, 2,2 cm hinter dem Haaransatz → 0 Sky-/Wand-Löcher in WebGPU & 0 harter Topfschnitt-Rand), (2) hoch aufgelöste (`44×14`) weich gerundete levantinische Wellenschale (`MAT_ListenerHairShell`) mit gefedertem Babyhaar-Ansatz, abgerundeten Schläfen/Koteletten vor dem Ohr und sanft am Hals auslaufendem U-Nacken ohne horizontale Kante, (3) tangential anliegende Lockenkarten (`MAT_ListenerHair`) mit dezenten Salz-und-Pfeffer-Schläfen, sauber frei vom Ohrmuschel-Innenraum.
     - **`NPC_Messenger_HairCards` (`594` Tris):** Dichte, weich gescheitelte dunkle Espresso-Haarschale (`34×10`) mit seitlich wegfließenden Haarsträhnen, kompaktem weich gefedertem Babyhaar-Ansatz (ohne Kamm-Zacken und ohne Scheitel-Loch), sanftem Volumen an den Scheitel-Wellen sowie sauber hinter den Ohren liegendem Kopftuch-Rand (`NPC_Messenger_Headscarf`) und vollständig unter das weiße Kopftuch eingezogener Innenhaube (`NPC_Messenger_InnerCap`).

  3. **Radial-sicherer 7-Posen-Null-Clipping-Solver für Kleidung in Bewegung (26.12.2026):**
     - **100 % getrennte, modulare CC0-Anatomie-Körper bleiben vollständig erhalten:** `NPC_Messenger_BaseBody_Full` und `NPC_Listener_BaseBody_Full` liegen unberührt als eigene Kollektionen in `blender/characters_master.blend` für künftige Kleiderwechsel vor; an sämtlichen sichtbaren Öffnungen (Kragen, Ärmelbündchen, Rocksaum – `3,0–3,6 cm` Sicherheitszone) bleiben die Runtime-Gliedmaßen (`NPC_*_Limbs`) zu `100,0 %` unverändert.
     - **Gezielte Skinning- & Bewegungs-Korrekturen ohne Aufblähen der Gewänder:**
       - Exakter `k=2`-Deltamuskel-/Ärmel-Gewichtsschluss beider Tuniken direkt vom darunterliegenden Körper; bereinigte Rippengewichte unter `NPC_Messenger_Coat` + `1:1`-Torso-/Rock-Gewichtskopie auf `NPC_Messenger_Coat` (0 Arm-Bones); verstärktes `Shin_L/R`-Tracking im unteren Rocksaum (bis `84 %`) gegen Waden-Durchdringung beim Gehen und Drehen; `1:1`-`Head`/`Neck`-Lock auf `NPC_Listener_Beard` gegen Bart-Ablösung bei `38°`-Drehung.
       - Mathematisch inversionsfreie radiale Einziehung ausschließlich tief verdeckter Hautvertices (`d_exp >= 3,0 cm`) hin zur jeweiligen Knochen-Mittellinie (über die eigenen Vertex-Groups zugeordnet), Kragen-Schulter-Freiraum bei `NPC_Listener_Tunic`, Taillenabstand bei `NPC_Messenger_Coat` und Cowl-Freiraum bei `NPC_Messenger_Headscarf`.
     - **Verifiziert über 7 reale Posen (`rest_pose`, `idle_contrapposto`, `talking_gesture`, `arms_up 110°`, `hands_chest`, `torso_twist 38°`, `walking_stride 46°`):** Alle 14 Kontroll-Renders inkl. `NPC_Messenger — Arme hoch (110°)` (`05`) sowie Kragen Front/Rückseite bei `NPC_Listener` sind **100 % frei von Haut-durch-Kleidung-Durchdringungen**.

  4. **Anatomische Zähne, 3D-Vollbart, 2K-/1K-Haut- & Handweb-Stoff-PBR, geschlossene 1.-Jh.-Sandalen & entspannte 30-Bone-Hände:**
     - Je **24 einzeln geformte abgerundete Zähne**, Zahnfleischbögen, matte Zunge (`Roughness 0.74`) und lichtdichte Hufeisen-Mundhöhle (`OralCavity`) synchron über alle 16 Shapekeys; topologie-identische 3D-Vollbart-Schale (`NPC_Listener_Beard`) mit 1:1-Visem- & Head/Neck-Bindung.
     - 2K-Mikroporen-Haut-PBR + 1K-Gliedmaßen-PBR (Multires-Normal- & Crevice-AO-Bake, Fingernägel `Roughness 0.28`, einheitlicher Hautton ohne Halsschnitt) sowie weltkoordinaten-gebundene Poly-Haven-CC0-Handweb-Leinen-/Woll-PBR mit 48-spp-Cycles-Falten-AO, eingestaubten Säumen und asymmetrischen Krug-Wasserflecken bei `NPC_Listener`.
     - Vollständige durchgehende CC0-Anatomie-Körper (`NPC_Messenger_Limbs` `7.199` Tris, `NPC_Listener_Limbs` `9.299` Tris, 51 aktive VGs, un-dezimierte Quad-Hände), entspannt adduzierte 30-Bone-Fingerposen und passgenau geschlossene 1.-Jh.-Ledersandalen (`2.048` Tris je Figur).

---

## 2. GLB-Budget-, Topologie-, Rig- & KTX2/Meshopt-Audit

Alle 4 Export-GLBs wurden mit `export_apply=False` exportiert, über `pipeline/optimize_assets.mjs` optimiert (KTX2 **UASTC** auf `normal`/`occlusion`/`metallicRoughness`, **ETC1S** auf `baseColor`, `EXT_meshopt_compression` nach KTX2) und einzeln per JSON-Parser & `ktxinfo` geprüft (vgl. [budget_report.json](budget_report.json)):

| Datei (`public/scenes/hof-am-brunnen/chars/`) | Größe (dezimal) | Limit `< 25 MB` | Dreiecke | Budget | Bones | Shapekeys | KTX2 (UASTC / ETC1S) | Meshopt |
|---|---:|:---:|---:|---:|---:|---:|:---:|:---:|
| `messenger.glb` (LOD0, 2K Kopf / 1K Stoff & Körper) | `9.032.772 B` (`9,03 MB`) | PASS | `31.410` | `<= 32.000` | `56/56` | `16/16` | `17` UASTC / `14` ETC1S | PASS |
| `messenger_lod1.glb` (LOD1, 1K) | `3.803.756 B` (`3,80 MB`) | PASS | `11.542` | `<= 12.000` | `56/56` | `16/16` | `17` UASTC / `14` ETC1S | PASS |
| `listener.glb` (LOD0, 2K Kopf / 1K Stoff & Körper) | `10.405.060 B` (`10,41 MB`) | PASS | `30.391` | `<= 32.000` | `56/56` | `16/16` | `16` UASTC / `15` ETC1S | PASS |
| `listener_lod1.glb` (LOD1, 1K) | `4.255.116 B` (`4,26 MB`) | PASS | `11.543` | `<= 12.000` | `56/56` | `16/16` | `16` UASTC / `15` ETC1S | PASS |

- **Shapekeys (Bibel §5, 16/16 auf LOD0 & LOD1 erhalten):** `viseme_A..H`, `viseme_X`, `eyeBlink_L`, `eyeBlink_R`, `browInnerUp`, `browDown`, `mouthSmile`, `mouthFrown`, `jawOpen`. Durch das un-dezimierte 6.480-Tri-Master-Kopf-Mesh bleiben alle 16 Shapekeys auch in LOD1 vollständig erhalten.
- **Stoff-PBR & AO:** Alle Kleidungsstücke besitzen eindeutige, nicht überlappende UV0-Inseln mit außenhüllen-reiner Cycles-Falten-AO (`occlusionTexture`), handgewebter CC0-PBR und sauberem glTF-Multiply-Tinting.

---

## 3. Visuelle Audit-Boards & Eevee-Sprechtest

Alle Boards sowie der 3×3-Kontaktabzug des neu gerenderten Sprechtest-Videos wurden vor Commit visuell geprüft:

1. **Mini-Gate `NPC_Messenger` (Nahaufnahme < 1,2 m vs. M0.5 & Referenz):** [00_minigate_messenger_vs_m05_vs_ref.png](00_minigate_messenger_vs_m05_vs_ref.png)
2. **Nahaufnahme `NPC_Listener` (< 1,1 m vs. Referenz Front & 3/4):** [01_nahaufnahme_listener_vs_ref.png](01_nahaufnahme_listener_vs_ref.png)
3. **Multi-Winkel-Turnaround in natürlicher Contrapposto-Standpose (Front, 3/4, Profil, Rückseite vs. Sheets):** [02_multi_winkel_turnaround_beide.png](02_multi_winkel_turnaround_beide.png)
4. **Alle 16 anatomischen Shapekeys – `NPC_Messenger` (26 mm, < 0,6 m):** [03_shapekeys_16_messenger.png](03_shapekeys_16_messenger.png)
5. **Alle 16 anatomischen Shapekeys – `NPC_Listener` (26 mm, < 0,6 m):** [04_shapekeys_16_listener.png](04_shapekeys_16_listener.png)
6. **Extremposen-Skinning-Audit (Arme hoch 110°, Hände vor Brust, 38° Drehung + anatomische Kniebeuge) & LOD0 vs. LOD1:** [05_extremposen_clipping_audit.png](05_extremposen_clipping_audit.png)
7. **Eevee-Sprechtest-MP4 (8,4 s, 720×1280 9:16, 30 FPS, Rhubarb `lipsync.json` + Gemini-TTS Casting-Clips):** [07_sprechtest_eevee_messenger_listener.mp4](07_sprechtest_eevee_messenger_listener.mp4)

---

## 4. Echte Hardware-WebGPU-Prüfung neben dem Wassertrog (`tools/spike-viewer`)

Gemessen über `node tools/spike-viewer/capture_gate_m3.mjs` im historischen M2-Passah-Hof (`?scene=m2&chars=m3`) mit lokalem `1024×1024`-Echtzeit-Gesichts-Schatten-Frustum und 100 % TSL-`NodeMaterial` (vollständige Messwerte in [runtime_metrics.json](runtime_metrics.json)):

- **Adapter:** `nvidia` (`pascal`), **`isFallbackAdapter: false`**, **`0` Console-/Page-Errors**, **`nodeMaterialsOnly: true`**, **`assertionsPassed: true`**, **`aoMaterialsWired: 19`** (inkl. Vollkörper-Crevice-AO & Stoff-Falten-AO auf beiden Hero-Figuren).
- **390×844 Duo neben `ENV_WaterTrough`:** [06_hof_am_trog_webgpu_390x844.png](06_hof_am_trog_webgpu_390x844.png) — `207.013` Tris (`<= 300k`, davon `61.801` Hero-NPC-Tris), `149` Draw Calls (`<= 150`), `16/16` Morph-Targets, `1024px` lokaler Schatten, `MediaRecorder: 20.838 B`.
- **390×844 Nahaufnahme `NPC_Messenger` (26 mm, < 1,15 m):** [06b_messenger_nah_webgpu_390x844.png](06b_messenger_nah_webgpu_390x844.png) — `111` Draw Calls, `MediaRecorder: 53.269 B`.
- **390×844 Nahaufnahme `NPC_Listener` (26 mm, < 1,15 m):** [06c_listener_nah_webgpu_390x844.png](06c_listener_nah_webgpu_390x844.png) — `116` Draw Calls, `MediaRecorder: 15.565 B`.
- **WebGL2-Fallback (`?backend=webgl2`, 390×844):** `WebGL2-Fallback`, `149` Draw Calls, `0` Fehler.
- **Desktop (`1280×720`, High 2K):** `WebGPU`, `207.013` Tris, `169` Draw Calls, `0` Fehler.

---

## 5. Ehrliche Einschätzung der Restmängel

1. **Mobile-WebGPU-Echtzeit-Haarbudget vs. Offline-Strand-Groom:** Im strengen `<= 32k`-Tri- und `<= 150`-Draw-Call-Mobile-Budget bleiben die 3-lagigen Alpha-Haarkarten (`NPC_Listener_HairCards` `1.814` Tris, `NPC_Messenger_HairCards` `594` Tris) bei sehr harten Nahaufnahmen (`< 0,6 m`) noch als Echtzeit-Geometrie erkennbar – auch wenn die früheren weißen WebGPU-Kronenlöcher, Block-Karten und Kamm-Zacken vollständig beseitigt sind.
2. **Statische Falten-AO & klassisches Linear-Blend-Skinning:** Kleidung und Falten-AO sind für die Ruhepose gebacken (keine Echtzeit-Cloth-Sim oder dynamischen Wrinkle-Maps im Mobile-Budget). Im Profil-Turnaround zeigt der offene Wollmantel von `NPC_Messenger` bei extremem `110°`-Überkopf-Strecken noch leichte lineare Dehnung am Armausschnitt, jedoch ohne Haut-Durchdringung.
3. **Umfangsgrenze Prompt 08:** Die übrigen 8 Hof-Figuren + `scene.json`-Verdrahtung (Prompt 09) sowie die Veo-Mocap-Animationen aus `mocap_src/*.mp4` (Prompt 10) bleiben planmäßig den Folge-Prompts vorbehalten.
