# Gate M0.5 – Korrektur-Spike (`hof-am-brunnen`)

> Stand: 03.12.2026 · Referenz: `Konzeptbild.jpg`, `docs/PROJEKT_BIBEL.md` (§6–§8), `docs/DECISIONS.md` (`DEC-012`, `DEC-013`, Nachtrag `DEC-014`), `docs/ART_BIBLE.md`, `docs/gates/M0-lookspike/README.md`.
>
> **Nachtrag 05.12.2026 (`DEC-014`):** Statt des unten erwogenen proprietären Fallbacks (Option B / CC4) bleibt das Projekt per Projektleiter-Entscheidung **100 % Open-Source & EU-konform**: M3 (`08`/`09`) schließt die Close-up-Lücke über **`Microsoft TRELLIS.2-4B` (MIT)** + Delighting (`Marigold V2` / `Lotus`, Apache 2.0) → Shrinkwrap/Multires + Cycles-2K-PBR-Bake auf das bestehende M0.5-CC0-Master-Mesh (zuerst im 1-Figur-Mini-Gate an `NPC_Messenger`).

## 1. Kurz-Urteil (Go / No-Go)

| Bereich | Urteil | Begründung |
|---|---|---|
| **Teil A – Hof-Ausschnitt (Architektur, Putz, Tür, Wasser, Props, AO, Lightmaps)** | **GO** | Alle M0-Lücken geschlossen: unregelmäßiges Kalkstein-Mauerwerk + organische Lehmputz-Inseln (`#AE9E8B`), lesbarer Türinnenraum mit Holzbohlentür, lokale Trog-Reflection-Probe (`trough_reflection_probe.ktx2`) + glänzend-transparenter Wasserstrahl/Spritzwasser/Nässe-Laufspur, gebackene Objekt-AO auf Krug & Körben, ausgefranste Strohkörbe & Alltags-Unordnung. Pipeline ist bereit für den vollen Hof (M2 / `07`). |
| **Teil C – WebGPU-Viewer, lokales Schatten-Frustum & Mess-Korrekturen** | **GO** | Echter Hardware-WebGPU-Nachweis auf NVIDIA Pascal (`backend: "WebGPU"`, `isFallbackAdapter: false`) + separater `?backend=webgl2`-Fallback, korrekter Per-Frame-`drawCalls`-Zähler (`76`/`69` statt fehlerhafter `2`), `mediaRecorderBytes > 0` in allen 5/5 Läufen, `1024×1024` Echtzeit-Sonnenschatten-Frustum um `NPC_Messenger`, 7 angebundene AO-Materialien, 0 Konsolenfehler. |
| **Teil B – Master-Figur `NPC_Messenger` (`DEC-012` Option A, 0 € CC0)** | **NO-GO für Hero-Nahaufnahmen (< 1,2 m) → Wechsel auf Option B empfohlen** | Großer Sprung gegenüber M0 (kein Puppenauge, keine blaugrauen Zähne, echte 2K-1:1-Kopf-UV mit Poren/Sommersprossen/Lippenfarbe, 56-Bone-Rig, alle 16 Rhubarb/ARKit-Shapekeys, `27.352 Tris`, `5,47 MB` med). Für Hintergrund-NPCs (> 3 m) voll tauglich, erreicht im **Hero-Close-up (< 1,2 m)** aber noch nicht das fotorealistische Niveau von `Konzeptbild.jpg` / `docs/art/refs/characters/npc_messenger_face_front.jpg` (reife Gesichtsmikroanatomie ~40 J., fotogescannte Haut-Albedo, natürliche Faltenwürfe). **Empfehlung vor M3:** Wechsel auf **Fallback Option B (Reallusion CC4 + Headshot 2.0, 1-Monats-Abo)** für die Hauptfiguren (Auslieferung strikt über privates Cloudflare R2 / `.gitignore` gemäß `DEC-012`, unter 1:1-Weiterverwendung der M0.5-TSL-Shader, des 1024er-Schatten-Frustums und der 16-Shapekey-Pipeline). |

---

## 2. Visuelle Direktvergleiche (M0 vs. M0.5 vs. Konzeptbild)

### 2.1 Hof-Ausschnitt & Gesamtkomposition (`390×844` Mobil + Cycles)

![Vergleich Hof: Konzeptbild vs. M0 vs. M0.5 Cycles vs. M0.5 WebGPU](06_vergleich_hof_m0_m05_konzept.png)

- **Konzeptbild-Referenz (Ausschnitt):** [00_konzeptbild_ausschnitt_hof.jpg](00_konzeptbild_ausschnitt_hof.jpg)
- **M0.5 Cycles Referenz (Hof + Botin, AgX neutral):** [01_cycles_courtyard.png](01_cycles_courtyard.png)
- **M0.5 Hardware WebGPU Viewer (`390×844`, Medium 1K):** [02_viewer_mobile_390x844.png](02_viewer_mobile_390x844.png)
- **M0.5 Hardware WebGPU Viewer (`1280×720`, High 2K):** [03_viewer_desktop_1280x720.png](03_viewer_desktop_1280x720.png)
- **M0.5 WebGL2-Fallback-Check (`390×844`, `?backend=webgl2`):** [04b_viewer_webgl2_fallback.png](04b_viewer_webgl2_fallback.png)
- **M0.5 Story-Cam 720×1280 PiP + HUD-Nachweis:** [05_viewer_stream_pip_proof.png](05_viewer_stream_pip_proof.png)

**Geschlossene M0-Lücken in Teil A:**
1. **Mauerwerk & Lehmputz:** Gleichmäßiges Ziegelraster durch unregelmäßig bearbeitete Kalkstein-Quader (`ENV_HouseLimestone`) und organisch darüberfließende Lehmputz-Inseln (`#AE9E8B`, `ENV_WallClayPlaster`, Basis `plaster_stone_wall_01` CC0) aufgebrochen.
2. **Lesbarer Türinnenraum:** Kein `#000000`-Loch mehr — abgedunkelter Innenraum (`ENV_RoomInterior`) mit erkennbarer 4-Bohlen-Holztür, Steinschwelle und Innenregal (`ENV_DoorwayDetails`).
3. **Trogwasser, Reflection-Probe & Wasserstrahl:** In Cycles direkt über `ENV_WaterTrough` gebackene lokale Reflection-Probe ([trough_reflection_probe.ktx2](../../../public/scenes/hof-am-brunnen/spike/trough_reflection_probe.ktx2), `144 KB`, UASTC) an TSL-Fresnel-Wasser (`PROP_WaterSurface`) angebunden; transparenter, refraktiv glänzender Wasserstrahl (`PROP_WaterStream`) + Spritzwasser-Krone (`PROP_WaterSplash`) + dunkel glänzende Nässe-Laufspur außen am Trogrand & am Boden.
4. **Props, Objekt-AO & Alltags-Unordnung:** In-Situ-Objekt-AO (`occlusionTexture` auf UV0, UASTC) für `PROP_SpilledPitcher`, `PROP_Basket_1` und `PROP_Basket_2` gebacken und in TSL ausgewertet; Körbe auf warmes geflochtenes Stroh (`reed_roof_04` CC0) mit ausgefransten Rändern umgestellt; `ENV_WallBaseDust`, `PROP_StrawDebris`, `PROP_WoodShavings` und `PROP_WallTufts` ergänzt.
5. **Lightmaps:** Beide Atlanten (`lm_ground_trough`, `lm_facade`) nach Geometrie-Updates in Cycles (CUDA, 32 Samples Direct+Indirect + 16 Samples AO) neu gebacken und als UASTC+Zstd KTX2 (`2k`/`1k`/`512`) abgelegt.

### 2.2 Master-Figur `NPC_Messenger` – Nahaufnahme (< 1,0 m, Option A CC0)

![Vergleich Kopf: Referenzblatt vs. M0 MPFB2 vs. M0.5 Cycles vs. M0.5 WebGPU](07_vergleich_kopf_m0_m05_konzept.png)

- **M0.5 Cycles Nahaufnahme (< 0,85 m):** [01b_cycles_head_closeup.png](01b_cycles_head_closeup.png)
- **M0.5 Hardware WebGPU Nahaufnahme (`768×960`, High 2K):** [04_viewer_head_closeup.png](04_viewer_head_closeup.png)

**Umgesetzte Verbesserungen in Teil B (`DEC-012` Option A, 100 % CC0 & GitHub-kompatibel):**
- Basis: Offizielle **Blender Studio Human Base Meshes v1.0.0 (CC0)** (`GEO-head_animation_realistic`, `GEO-body_female_realistic`, `Jaw - Realistic`) ohne NC-Assets.
- Dedizierte **1:1-2K-Kopf-UV-Insel** (`0,02..0,98`) mit 3-Zonen-Hautfarbgebung, feinen Poren-/Fältchen-Normals, Sommersprossen, natürlicher Lippenfarbe, dunkelbrauner Iris, feuchter Cornea (`IOR 1.376`), Tränenkarunkel, dunkler oberer Lid-Occlusion-Karte und abgedunkelter Mundhöhle mit warm-elfenbeinfarbenen Zähnen.
- Sichtbarer dunkelbrauner Mittelscheitel-Haaransatz (Alpha-Haarkarten), Leinen-Innenhaube, drapiertes mehrlagiges Leinen-Kopftuch, Tunika (`rough_linen` CC0), ärmelloser Woll-Überwurf + Gürtel (`hessian_380` CC0), Ledersandalen (`brown_leather` CC0) und In-Situ-Objekt-AO auf Kopf, Kopftuch, Tunika und Überwurf.
- **Einheitliches 56-Bone-Master-Skelett** + **alle 16 Rhubarb-/ARKit-Shapekeys** (`viseme_A..H`, `viseme_X`, `eyeBlink_L`, `eyeBlink_R`, `browInnerUp`, `browDown`, `mouthSmile`, `mouthFrown`, `jawOpen`) inkl. synchronisierter Kiefer-Zahn-Targets — nach `optimize_assets.mjs` (Meshopt + Prune + UASTC für `normal`/`occlusion`/`metallicRoughness`) vollständig im GLB verifiziert.

---

## 3. Hardware-WebGPU- & Laufzeit-Metriken (`runtime_metrics.json`)

Quelle: [runtime_metrics.json](runtime_metrics.json) · Browser-Startmodus: `chrome-headless-new` (System-Chrome mit echter Hardware-GPU `vendor: nvidia`, `architecture: pascal`, `isFallbackAdapter: false`) · Konsolenfehler: **0**.

| Lauf | Viewport | Backend | Tier | Tris (Env+NPC) | DrawCalls | Probe / Shadow / AO-Mats | 720×1280 Copy | MediaRecorder | NodeMat Only |
|---|---|---|---|---:|---:|---|---|---|---|
| `mobile_390x844` | `390×844` (DPR 2) | **WebGPU** | Medium (1K) | 114.114 (86.762 + 27.352) | **76** | AKTIV / 1024 px / 7 | OK (Luma 74,8) | **83.475 B** (`avc1`) | JA |
| `stream_pip_proof` | `390×844` (PiP+HUD) | **WebGPU** | Medium (1K) | 114.114 | **76** | AKTIV / 1024 px / 7 | OK (Luma 74,7) | **195.554 B** (`avc1`) | JA |
| `desktop_1280x720` | `1280×720` (DPR 1) | **WebGPU** | High (2K) | 114.114 | **76** | AKTIV / 1024 px / 7 | OK (Luma 71,6) | **203.267 B** (`avc1`) | JA |
| `head_closeup` | `768×960` (< 1,0 m) | **WebGPU** | High (2K) | 114.114 | **69** | AKTIV / 1024 px / 7 | OK (Luma 81,4) | **46.268 B** (`avc1`) | JA |
| `webgl2_fallback_check` | `390×844` (`?backend=webgl2`) | **WebGL2-Fallback** | Medium (1K) | 114.114 | **76** | AKTIV / 1024 px / 7 | OK (Luma 77,9) | **43.727 B** (`vp8`) | JA |

---

## 4. Asset-Budgets & Git-Hygiene (`budget_report.json`)

Quelle: [budget_report.json](budget_report.json) · Alle Dateien unter `public/scenes/hof-am-brunnen/spike/` liegen strikt **< 25 MB** und nutzen KTX2 (`UASTC` für `normalTexture`, `occlusionTexture`, `metallicRoughnessTexture`, Lightmaps & Reflection-Probe; `ETC1S` für `baseColorTexture`).

| Asset (relativer Repo-Pfad) | Größe | Tris | Meshes / DrawCalls | KTX2-Texturen | VRAM-Schätzung | Budget-Status |
|---|---:|---:|---:|---:|---:|---|
| [env_low.glb](../../../public/scenes/hof-am-brunnen/spike/env_low.glb) | **4,75 MB** | 86.762 | 24 | 17 / 17 | 5,33 MB | PASS (< 15 MB) |
| [env_med.glb](../../../public/scenes/hof-am-brunnen/spike/env_med.glb) | **11,27 MB** | 86.762 | 24 | 17 / 17 | 18,33 MB | PASS (< 15 MB Basis) |
| [env_high.glb](../../../public/scenes/hof-am-brunnen/spike/env_high.glb) | **22,43 MB** | 86.762 | 24 | 17 / 17 | 54,32 MB | PASS (< 25 MB Git) |
| [messenger_master_low.glb](../../../public/scenes/hof-am-brunnen/spike/messenger_master_low.glb) | **2,48 MB** | 27.352 | 17 | 25 / 25 | 8,33 MB | PASS (≤ 32k Tris) |
| [messenger_master_med.glb](../../../public/scenes/hof-am-brunnen/spike/messenger_master_med.glb) | **5,47 MB** | 27.352 | 17 | 25 / 25 | 22,33 MB | PASS (≤ 32k Tris) |
| [messenger_master_high.glb](../../../public/scenes/hof-am-brunnen/spike/messenger_master_high.glb) | **8,14 MB** | 27.352 | 17 | 25 / 25 | 34,32 MB | PASS (≤ 32k Tris, < 25 MB) |
| [trough_reflection_probe.ktx2](../../../public/scenes/hof-am-brunnen/spike/trough_reflection_probe.ktx2) | **0,14 MB** | – | – | UASTC+Zstd | ~1,3 MB | PASS |
| Lightmaps `512` (`lm_ground_trough` + `lm_facade`) | **0,42 MB** | – | – | 2× UASTC | ~2,7 MB | PASS |
| Lightmaps `1k` (`lm_ground_trough` + `lm_facade`) | **1,36 MB** | – | – | 2× UASTC | ~10,7 MB | PASS |
| Lightmaps `2k` (`lm_ground_trough` + `lm_facade`) | **4,33 MB** | – | – | 2× UASTC | ~42,7 MB | PASS |

**Medium-Gesamt-Download (Hof + Master-Figur + 1K-Lightmaps + Probe):** `11,27 + 5,47 + 1,36 + 0,14 = 18,24 MB` (Budget `<= 45 MB` Medium gesamt -> **PASS**, 60 % Reserve!).
**Medium-Gesamt-VRAM:** `18,33 + 22,33 + 10,7 + 1,3 = ~52,7 MB` (Budget `<= 180 MB` -> **PASS**, 71 % Reserve!).
**Master-Figur-Morphs:** 16/16 Rhubarb-/ARKit-Shapekeys + 56 Bones im optimierten GLB erhalten.
**Lizenz-Nachweis:** Alle neuen CC0-Fremd-Assets vollständig in [docs/CREDITS.md](../../CREDITS.md) dokumentiert (keine NC-Assets, keine CC4/MetaHuman-Dateien im Repo).
