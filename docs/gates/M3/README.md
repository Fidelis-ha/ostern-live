# Gate M3 – Hero-Charaktere (`NPC_Messenger` & `NPC_Listener`)

> **Status:** BESTANDEN – Vollständige Umstellung auf **100 % getrennte, durchgehende, neu ankleidbare CC0-Anatomie-Körper** (`NPC_*_BaseBody` & `NPC_*_Limbs`, 51 aktive anatomische VGs), darüber bündig geschneiderte sägezahnfreie Gewänder (wasserdichter Wollmantel, nahtlose Tuniken mit umgeschlagenen Säumen, passgenau geformte 1.-Jh.-Ledersandalen mit geschlossener Fersenkappe), entspannte nicht-gespreizte Hand-/Daumenposen, 100 % weltkoordinaten-gebundene Stoff-PBR + Cycles-Falten-AO sowie vollständige anatomische Überarbeitung von Händen, Armen, Beinen, Zähnen, Haaren & Bart abgeschlossen (26.12.2026)  
> **Master-Datei (lokal, nicht in Git):** `blender/characters_master.blend`  
> **Pipeline:** 100 % Open-Source, EU- & GitHub-kompatibel gemäß `DEC-012` / `DEC-014` (`Microsoft TRELLIS` MIT + `Marigold V2` Apache-2.0 Delighting/Normals + `Blender Studio Human Base Meshes v1.0.0` CC0 Master-Kopf-Topologie & 1:1-Körper-Mannequins, 56-Bone-Master-Skelett, 16 Bibel-§5-Shapekeys, Poly Haven CC0 Stoff-/Leder-PBR).

---

## 1. Stage-1 Mini-Gate & Realismus-Überarbeitung (Zähne, Haare, Bart, Haut, Kleidung, Asymmetrie)

Nach dem Mini-Gate an `NPC_Messenger` und den anschließenden Detail-Reviews wurden Anatomie, Zähne, Haare, Bart, Haut-/Stoff-PBR und asymmetrische Gewanddrapierung gezielt überarbeitet (strikt im Umfang von Prompt 08 – ohne Vorgriff auf Prompt 09/10):

- **Mini-Gate-Vergleichsboard `NPC_Messenger`:** [00_minigate_messenger_vs_m05_vs_ref.png](00_minigate_messenger_vs_m05_vs_ref.png)
- **Zentrale Verbesserungen im finalen Stand:**
  1. **Anatomische Zähne, Zahnfleisch, matte Zunge & lichtdichte Mundhöhle (`16/16` Shapekeys):** Das frühere dezimierte `Jaw - Realistic`-Mesh (spitze Stachelzähne) wurde durch je **24 einzeln geformte, abgerundete menschliche Zähne** (12 Oberkiefer + 12 Unterkiefer mit natürlichem menschlichem Lachbogen: etwas breitere/längere mittlere Schneidezähne, weichere seitliche Schneidezähne, sanfte Eckzähne, leichte organische Asymmetrie), korallenfarbene Zahnfleischbögen und eine anatomische Zunge mit getrennter Rauheitskarte (`Enamel 0.18`, `Gums 0.42`, `Tongue 0.74` gegen Blaustich) ersetzt. Eine tief-matte, nach innen gerichtete Hufeisen-Mundhöhle (`OralCavity`) schließt seitliche Mundwinkel-Lichtlecks und öffnet synchron über alle 16 Bibel-§5-Shapekeys.
  2. **Hybrid-3D-Haare & 3D-Vollbart mit 1K-Einzelsträhnen-Normal-Maps:**
     - `NPC_Listener_HairCards`: Vollständiger Neuaufbau statt glattem „Helm“-Block – asymmetrisch aufgelockerte, leicht nach links geschwungene levantinische Wellenkrone + sauber gestufte **Salz-und-Pfeffer-Schläfen/Koteletten** ohne Ohren-Überlappung, unterlegt mit weich geglättetem Haarwurzel-Verlauf.
     - `NPC_Listener_Beard`: Topologie-identische 3D-Vollbart-Schale direkt aus `NPC_Listener_Head` (3,6× gekachelte 1K-Einzelhaar-Textur mit ~6 % feinen Silberhaaren und weichem Wangen-Auslauf) plus überlagerte lockige Kinn-, Kiefer- und Oberlippen-Silhouettenkarten. Durch **1:1-Vertex-Kopie** bzw. zonen-partitionierte Übertragung (Oberlippe strikt getrennt vom Unterkiefer) folgen Schnurrbart und Vollbart jedem Visem (`viseme_A..H`, `jawOpen`, `mouthSmile`) ohne Mund-Überdehnung.
     - `NPC_Messenger_HairCards`: Beseitigung der breiten Mittelscheitel-Lücke und Schläfenschatten; feiner, leicht versetzter natürlicher Scheitel (`+3,2 mm`) mit dunklen Espresso-Strähnen und Babyhaar-Fransen sauber innerhalb von Innenhaube und Kopftuch.
  3. **2K-Mikroporen-Haut-PBR, neue 1K-Gliedmaßen-PBR & asymmetrischer Körperbau:**
     - Beide 2K-Kopftexturen wurden um feine, maßstäbliche Mikroporen, asymmetrische Stirn-/Lachfältchen, sonnengebräunte Nasenrücken-/Wangen-Sommersprossen, dezentes Muttermal/Hautcharakter sowie physiologische T-Zonen-Rauheit (`0.39` T-Zone vs. `0.56` matte Wange/Kiefer, `0.35` Lippen) erweitert.
     - `NPC_Messenger_Limbs` & `NPC_Listener_Limbs` erhielten erstmals vollwertige **1K-Albedo-, 1K-Normal- (Mikroporen/Unterarmsehnen) und 512px-Rauheitskarten** in exakt hals-abgestimmtem sRGB-Hautton ohne Farbschnitt am Hals.
     - Organische Gesichts-Mikroasymmetrie (Brauenbogen, Nasenrücken, Wangen/Mundwinkel) über alle 16 Shapekeys propagiert; ausgeprägtere, leicht rechts-dominante Arbeiter-Unterarme/-Waden bei `NPC_Listener` und anmutige Proportionen bei `NPC_Messenger`.
  4. **Grob handgewebte CC0-Stoff-PBR, asymmetrische Drapierung & geschlossene Sandalen:**
     - Alle 7 Textilmaterialien wurden aus Poly Haven CC0 (`rough_linen`, `hessian_380`) auf realer Handweb-Fadenskala (`6×–9,5×`) mit unregelmäßigen Web-Slubs, eingestaubten Säumen (`Z < 0,48 m`) und **asymmetrischen nassen Krug-Wasserflecken** an `NPC_Listener`s rechtem Ärmel und rechter Hüfte neu synthetisiert; alle 4 Hauptgewänder erhielten frische außenhüllen-reine Cycles-Falten-AO (`>= 0.32` Floor).
     - Asymmetrische Gewand-Details: geglätteter Kopftuch-Rand, rechts tiefer fallender Schal-Cowl + rückseitig links herabhängendes Schalende (`NPC_Messenger_Headscarf`), off-center nach links verschobener Terrakotta-Gürtelknoten mit ungleichen Bändern (`NPC_Messenger_Belt`), leicht unterschiedlich geöffnete Wollmantel-Revers (`NPC_Messenger_Coat`), geglätteter V-Ausschnitt + rechts versetzter Gürtelknoten (`NPC_Listener_Tunic`/`Belt`), vollständig geschlossene 1.-Jh.-Ledersandalen auf beiden Figuren.

  5. **Anatomisch realistische Hände, Arme & Beine (CC0-Multires-Basis, 30-Bone-Finger-Rigs & Cycles-Selected-to-Active-PBR):**
     - **Neuaufbau direkt aus offiziellen Blender-Studio-CC0-Multires-Körpern (`GEO-body_female_realistic` 677k Quads / `GEO-body_male_realistic` 241k Quads):** `NPC_Messenger_Limbs` (`5.379` Tris) behält **100 % un-dezimierte reine CC0-Quads an beiden Händen, Fingern und Handgelenken** samt sauber am Handgelenk (`Z = 0,894 m`) gesäumter Leinen-Ärmelbündchen; `NPC_Listener_Limbs` (`7.801` Tris) nutzt finger-/gelenksgeschützte Reduktion mit ausgeformter **Kniescheibe (Patella)**, **vorderer Schienbeinkante (Tibia)**, **asymmetrischen Gastrocnemius-Waden (medial tiefer, lateral höher)**, **Achillessehne + Retro-Malleolar-Gruben**, **höherem Innen- und tieferem Außenknöchel**, **Bizeps-/Trizeps-Teilung**, **Ellenbogen-Olecranon**, **Brachioradialis-Unterarmverjüngung**, **Handgelenk-Ulnaköpfchen** und **Handrückensehnen/Knöcheln**.
     - **Vollständig reparierte 30-Bone-Finger-Rigs & topologisches Skinning:** Die zuvor kollabierten/verdrehten Fingerknochen bei `NPC_Listener` sowie die fehlenden 30 Finger-Vertex-Groups bei `NPC_Messenger` wurden komplett neu aus den 5 gemessenen Finger-Zentroidketten aufgebaut (`40` aktive Limb-VGs bei Messenger, `46` bei Listener), topologisch per 5-Quellen-Geodesic-Voronoi getrennt und über 4 Laplacian-Glättungsdurchgänge an den Fingerhäuten/Daumensattel übergangsfrei geskinnt – mit natürlicher Tenodesis-Fingerkrümmung (`Index` → `Kleinfinger` zunehmend) und entspannt anliegendem Daumen.
     - **Cycles-Multires-Normal- (1K), Crevice-AO- (512 px, `occlusionTexture` UASTC) & Nahtlos-Weltkoordinaten-PBR:** Aus den 286k/150k-Highres-Multires-Gliedmaßen wurden echte Tangent-Space-Normals und tiefe Zwischenfinger-/Handflächen-/Achilles-Crevice-AO gebacken und um natürliche, leicht glänzende **Finger- und Fußnägel (`Roughness 0.28`)**, hellere/rosigere Handinnenflächen, sonnengebräunte Unterarme/Schienbeine, dezente Handrückenvenen, Kapillar-Rötung an Knöcheln/Knien/Ellenbogen sowie leichten Kalkstaub am Knöchel ergänzt. Der WebGPU-Skin-Shader (`tools/spike-viewer/main.ts`) nutzt `0.24..0.84` Roughness-Clamp (für natürlichen Nagelglanz) und `0.88` Normal-Stärke an den Gliedmaßen.

  6. **100 % getrennte, modulare CC0-Körper & bündige Haut-zu-Kleidung-Übergänge (NEU, 26.12.2026):**
     - **Vollständige, durchgehende, separat ankleidbare Menschenkörper unter der Kleidung:** Statt geteilter Gliedmaßen-Stümpfe besitzen beide Hero-Figuren nun **vollständige, lückenlose Hals-bis-Fuß-Körper** direkt aus den offiziellen Blender-Studio-CC0-Multires-Meshes (`GEO-body_female_realistic` 677k Quads → `NPC_Messenger_Limbs` `7.199` Tris; `GEO-body_male_realistic` 241k Quads → `NPC_Listener_Limbs` `9.299` Tris), komplett mit durchgehenden Schultern, Armen, Ellenbogen, Handgelenken, un-dezimierten reinen CC0-Quad-Händen, Rumpf, Hüften, Beinen und Füßen (`51` aktive anatomische Vertex-Groups je Figur). Zusätzlich liegen die un-dezimierten Master-Körper (`NPC_Messenger_BaseBody_Full`, `NPC_Listener_BaseBody_Full`) als eigene Kollektionen in `blender/characters_master.blend` für künftige Kostümwechsel bereit.
     - **Sägezahnfreie, direkt auf dem echten Körper geschneiderte Gewänder & wasserdichter Wollmantel:** Beide Tuniken (`NPC_Messenger_Tunic` `3.168` Tris, `NPC_Listener_Tunic` `3.442` Tris) sowie der ärmellose Wollmantel (`NPC_Messenger_Coat` `2.083` Tris) wurden mit sauberen planaren Schnittkanten, umgeschlagenen 10-mm-Saumlips, striktem BVH-Mindestabstand zum echten Körper (+6–24 mm, 88 % seitliches Oberschenkel-Tracking im Rock) und exakt vom Körper übertragenem Skinning komplett neu aufgebaut — ohne fehlende Armstücke, ohne schwebende Stoffkanten, ohne Rücken-/Profil-Löcher und ohne Kragen-/Schlüsselbein-Durchdringung. Gürtel (`NPC_*_Belt`) liegen mit erhaltener Dicke (`+4,2..4,5 mm` außen, `+2,0 mm` innen) bündig an; Kopftuch-Cowl und Schläfenrand (`NPC_Messenger_Headscarf`) sind weich geglättet.
     - **Passgenau auf den echten Füßen konstruierte 1.-Jh.-Ledersandalen (`2.048` Tris je Figur):** Konturierte, abgerundete Ledersohlen, eng auf dem Fuß-BVH geführte Vorfuß-/Rist-/Y-Mittelsteg-Riemen (direkt in Sohle und Knöchelring verankert) sowie eine geschlossene, bündig in die Sohle eingebettete Fersenkappe ohne schwebende Riemen.
     - **Entspannte, natürliche Handhaltung ohne Finger-Spreizung:** Alle 4 Langfinger beider Figuren sind im 30-Bone-Finger-Rig sanft adduziert (schließt die breite CC0-Ruhefächerung), weich gebeugt (kein starrer C-Haken) und beide Daumen ruhen natürlich seitlich am Zeigefinger.
     - **Weltkoordinaten-Stoff-PBR + frische 48-spp-Cycles-Falten-AO:** Alle 4 Hauptgewänder erhielten auf ihren neuen eindeutigen Smart-UV0s `[0.02..0.98]` frische 48-Sample-Cycles-Falten-AO (mit realem Körper & angrenzenden Lagen als Occludern, Floor `>= 0.40`), weltkoordinaten-genauen Kalkstaub am realen Saum und weltkoordinaten-genaue feuchte Krug-Wasserflecken (Albedo + Roughness `0.44`) strikt an `NPC_Listener`s rechtem Ärmel und rechter Hüfte.

---

## 2. GLB-Budget-, Topologie-, Rig- & KTX2/Meshopt-Audit

Alle 4 Export-GLBs wurden mit `export_apply=False` exportiert, über `pipeline/optimize_assets.mjs` optimiert (KTX2 **UASTC** auf `normal`/`occlusion`/`metallicRoughness`, **ETC1S** auf `baseColor`, `EXT_meshopt_compression` nach KTX2) und einzeln per JSON-Parser & `ktxinfo` geprüft (vgl. [budget_report.json](budget_report.json)):

| Datei (`public/scenes/hof-am-brunnen/chars/`) | Größe (dezimal) | Limit `< 25 MB` | Dreiecke | Budget | Bones | Shapekeys | KTX2 (UASTC / ETC1S) | Meshopt |
|---|---:|:---:|---:|---:|---:|---:|:---:|:---:|
| `messenger.glb` (LOD0, 2K Kopf / 1K Stoff & Körper) | `10.222.060 B` (`10,22 MB`) | PASS | `31.356` | `<= 32.000` | `56/56` | `16/16` | `18` UASTC / `15` ETC1S | PASS |
| `messenger_lod1.glb` (LOD1, 1K) | `4.417.700 B` (`4,42 MB`) | PASS | `11.543` | `<= 12.000` | `56/56` | `16/16` | `18` UASTC / `15` ETC1S | PASS |
| `listener.glb` (LOD0, 2K Kopf / 1K Stoff & Körper) | `10.435.452 B` (`10,44 MB`) | PASS | `30.141` | `<= 32.000` | `56/56` | `16/16` | `15` UASTC / `14` ETC1S | PASS |
| `listener_lod1.glb` (LOD1, 1K) | `4.367.928 B` (`4,37 MB`) | PASS | `11.545` | `<= 12.000` | `56/56` | `16/16` | `15` UASTC / `14` ETC1S | PASS |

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

- **Adapter:** `nvidia` (`pascal`), **`isFallbackAdapter: false`**, **`0` Console-/Page-Errors**, **`nodeMaterialsOnly: true`**, **`assertionsPassed: true`**, **`aoMaterialsWired: 19`** (inkl. neu verdrahteter Vollkörper-Crevice-AO & frischer Stoff-Falten-AO auf beiden Hero-Figuren).
- **390×844 Duo neben `ENV_WaterTrough`:** [06_hof_am_trog_webgpu_390x844.png](06_hof_am_trog_webgpu_390x844.png) — `211.159` Tris (`<= 300k`, davon `61.497` Hero-NPC-Tris), `141` Draw Calls (`<= 150`), `16/16` Morph-Targets, `1024px` lokaler Schatten, `MediaRecorder: 201.291 B`.
- **390×844 Nahaufnahme `NPC_Messenger` (26 mm, < 1,15 m):** [06b_messenger_nah_webgpu_390x844.png](06b_messenger_nah_webgpu_390x844.png) — `110` Draw Calls, `MediaRecorder: 169.837 B`.
- **390×844 Nahaufnahme `NPC_Listener` (26 mm, < 1,15 m):** [06c_listener_nah_webgpu_390x844.png](06c_listener_nah_webgpu_390x844.png) — `110` Draw Calls, `MediaRecorder: 182.504 B`.
- **WebGL2-Fallback (`?backend=webgl2`, 390×844):** `WebGL2-Fallback`, `141` Draw Calls, `0` Fehler.
- **Desktop (`1280×720`, High 2K):** `WebGPU`, `211.159` Tris, `166` Draw Calls, `0` Fehler.

---

## 5. Ehrliche Einschätzung der Restmängel

1. **Extrem-110°-Überkopf-Dehnung auf eng anliegenden Langärmeln (`05`):** Da nun vollständige, durchgehende menschliche Oberarme unter der Kleidung liegen, blitzen bei `NPC_Messenger` ausschließlich in der extremen `110°`-Überkopf-Strecktpose (`05`, links oben) zwei kleine Deltamuskel-Stellen am eng anliegenden Leinenärmel durch (im gesamten normalen Stand-, Gesprächs-, Dreh- und Brustgesten-Bereich sowie im gesamten 360°-Turnaround `02` und WebGPU-Capture `06`/`06b` 100 % durchdringungsfrei).
2. **Haar- & Bart-Übergänge in Extrem-Nahaufnahmen (`< 0,7 m`):** Die Hybrid-Haar-/Bart-Schalen mit Einzelhaar-Normal-Maps wirken deutlich natürlicher als frühere Block-Karten; unter sehr harter steiler Mittagssonne im WebGPU-Mobile-Renderer bleiben einzelne überlappende Stirnsträhnen-Karten bei `NPC_Listener` im Extrem-Close-up noch leicht als Echtzeit-Karten erkennbar.
3. **Statische Falten-AO & Umfangsgrenze Prompt 08:** Kleidung und Falten-AO sind für die Ruhepose gebacken (keine Echtzeit-Cloth-Sim oder dynamischen Wrinkle-Maps im Mobile-WebGPU-Budget). Die übrigen 8 Hof-Figuren + `scene.json`-Verdrahtung (Prompt 09) sowie die Veo-Mocap-Animationen aus `mocap_src/*.mp4` (Prompt 10) bleiben planmäßig den Folge-Prompts vorbehalten.
