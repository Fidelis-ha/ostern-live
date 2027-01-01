> **Hinweis für Agenten:** Dieses Dokument dient dem Projektleiter als Prompt-Sammlung. Führe **niemals** unaufgefordert mehrere Prompts hieraus aus, sondern immer nur den konkreten Auftrag, der dir im Chat übergeben wurde.

# ostern-live.de – Prompts für die Agenten (in Reihenfolge)

Grundlage: [PROJEKT_BIBEL.md](./PROJEKT_BIBEL.md) · Plan: [ostern-live_Konzept.md](./KONZEPT.md) · Stand: **01.01.2027 (Gate M5 bestanden)**

> [!IMPORTANT]
> **Aktueller Stand (01.01.2027): Demo-Szene (`hof-am-brunnen`) komplett integriert & Gate M5 (Hardware-WebGPU) bestanden!**
> - **Fertig & abgenommen (✅):** M0 Fundament & Look-Spike, M0.5 Korrektur-Spike, M1 Drehbuch/Art-Bible/12 Veo-Mocap-Clips/42 Gemini-TTS-Stimmen + Rhubarb-Lipsync, M2 kompletter historischer 1.-Jh.-Jerusalem-Hof (`DEC-016`), begehbares Obergemach *Aliyah* + 30-n.-Chr.-Tempelberg-Panorama + Fenster-Auto-Trigger (`DEC-017`/`DEC-018`), `M2-vor-dem-fest`, `M2-Vegetation`, `M2-Tiere`, M3 alle 10 realistischen Personen (`56`-Bone-Master-Rig, `16/16` Shapekeys, LOD0/1/2) + gemeinsame 56-Bone-Master-Animationen (`master_clips.glb`, 13 Clips + Bind-Pose-Retargeting, `DEC-019`), M4 Engine/WebGPU/TSL/Steuerung/Dialoge/Audio-Mix/Live-Aufnahme/Editor/Archiv/WhatsApp-Teilen, **M5 Integration + datengetriebener 22-s-Demo-Clip (`demo_timeline.json`, `demo/ostern-live-demo-9x16.mp4` `5,12 MB`) + Hardware-WebGPU-Gate M5 (`0` Fehler, `0` 404s, `31/31` Vitest-Suites / `152/152` Tests, `21,53 s` unter 4× CPU-Throttling)**.
> - **Nächste Schritte vor öffentlichem Launch:** `06b` (manuelle CC0-/Sonniss-Ambient-WAVs → `ambient_manifest.json` + Legacy-Entfernung vor Launch) → `14b` (optionales Gameplay-Video-Audit / Regie-Feinschliff) → `15` (Code-Review) → `16` & `17` (M6 PWA-Präsentationsmodus, Recht, Cloudflare-Pages-Deploy & echte Geräte-QA). Optional nachgelagert: `10` (Rokoko-Vision-FBX-Upgrade auf `master_clips.glb`) & `13b` (Offline-Ultra-HQ-Export).
>
> **Voraussetzungen für Agenten:** Für Carbon-Prompts muss Blender offen und das MCP-Addon verbunden sein (3D-Viewport → Seitenleiste → *MCP for Blender* → *Connect*).
>
> **Projekt-Skills (`.agents/skills/`, automatisch von Antigravity erkannt):** Alle Agenten nutzen die projektspezifischen Skills aus den Learnings von M0, M0.5, M2, M3 und den Code-Reviews:
> - [`ostern-live-pipeline-guard`](../.agents/skills/ostern-live-pipeline-guard/SKILL.md) — **alle Prompts** (25-MB-Dezimal-Limit, Laufwerk `G:`, Windows-PS-5.1/CLI-Regeln, parallele Git-Hygiene, 100 % OSS-/EU-Lizenz-Firewall)
> - [`blender-gltf-webgpu-pipeline`](../.agents/skills/blender-gltf-webgpu-pipeline/SKILL.md) — **Carbon (`07`, `07c`, `08`, `09`, `10`)** (Blender-5.3-MCP/Headless, glTF-`Multiply`-Tint, Tiled-UV0-AO-Falle, PNG-V-Flip, Holz-Längs-UVs, 32-Bit-EXR-Lightmaps, `optimize_assets.mjs`-Reihenfolge)
> - [`visual-3d-gate-audit`](../.agents/skills/visual-3d-gate-audit/SKILL.md) — **3D- & Video-Gates (`07`, `07c`, `08`, `09`, `10`, `14`, `14b`)** (12-Winkel-Audit, 1-Figur-Mini-Gate, echtes Hardware-WebGPU `isFallbackAdapter: false`, Board-Sichtprüfung)
> - [`ostern-live-engine-and-review`](../.agents/skills/ostern-live-engine-and-review/SKILL.md) — **Neon & DeepSeek (`11`–`15`, `17`)** (Shared-GLB-Mounting, Look-At, Wall-Slide, GPU-/Audio-Disposal, Voice-Race-Guard, iOS-Safari-Fallstricke, Vitest-only)

| # | Prompt | Modell · Ort | Meilenstein & Status | Voraussetzung | parallel möglich mit |
|---|---|---|---|---|---|
| 01 | Fundament & Repo-Umbau | Neon · Antigravity | M0 ✅ | – | 03, 04 |
| 02 | Look-Spike | Carbon · Antigravity + Blender-MCP | M0 ✅ | 01 | 03, 04 |
| 02b | M0.5 Korrektur-Spike (Look, Master-Figur & WebGPU) | Carbon · Antigravity + Blender-MCP | M0.5 ✅ | 02, 04, DEC-012/013 | 05, 06, 11 |
| 03 | Drehbuch & Ink-Dialoge | Neon · AI Studio | M1 ✅ *(freigegeben)* | Bibel gepusht | 01, 02 |
| 04 | Art-Bible & Referenzbilder | Neon + Nano Banana Pro · AI Studio | M1 ✅ | Bibel gepusht | 01–03 |
| 05 | Veo-Mocap-Referenzvideos | Veo · Gemini-App/Flow (du) | M1 ✅ *(12/12 Clips)* | 04 | 02b, 06, 07, 11 |
| 06 | Stimmen & Lippensync-Pipeline (Gemini TTS · Google AI Pro) | Hydrogen · Antigravity | M1 🟡 *(42/42 Voices & Lipsync ✅ · Ambient → `06b`)* | 03 ✅ | 02b, 05, 07, 11 |
| **06b** | **Ambient-Loops & Foley abschließen (CC0 / Sonniss → `ambient_manifest.json`)** | **Hydrogen · Antigravity** | **M1-Rest 🔜** | **Rohdateien in `pipeline/in/ambient/`** | **10** |
| 07 | Umgebung komplett (inkl. 12-Winkel-Audit & Polish) | Carbon · Antigravity + Blender-MCP | M2 ✅ | Gate 02b (M0.5) | 06, 08, 11–13 |
| 07b | High-Tier `env_high.glb` in `scene.json` aktivieren | Hydrogen · Antigravity | M2-Sync ✅ | 07 ✅ | 06, 08–10 |
| 07c | Historischer Jerusalem-Realismus (1. Jh., Aliyah `DEC-017`/`018`, `M2-vor-dem-fest`, Vegetation & Tiere) | Carbon · Antigravity + Blender-MCP | M2-Hist ✅ | 07 ✅ | 06, 08–13 |
| 08 | Hauptfiguren (100 % Open-Source Master-Pipeline `DEC-014`) | Carbon · Antigravity + Blender-MCP | M3 ✅ | 04, M0.5, DEC-014 | 06, 07b, 11–13 |
| 09 | Alle weiteren 8 realistischen Personen (LOD0/1/2, `scene.json`, WebGPU-Gate) | Carbon · Antigravity + Blender-MCP | M3 ✅ *(Commit `58d413a`)* | 08 ✅ | 11–13 |
| 10 | Mocap-Retargeting & finale Charakter-Animationen (`12/12` `mocap_src/`) | Carbon · Antigravity + Blender-MCP | M3 🟡 *(13/13 `master_clips.glb` ✅ · Rokoko-FBX opt.)* | 05 ✅, 08 ✅, 09 ✅ | 06b |
| 11 | Engine-Refactor, Rendering, Steuerung | Neon · AI Studio | M4 ✅ *(inkl. `WindowObservation`)* | 01 ✅ | 02b, 05–10 |
| 12 | Dialoge, Audio-Mix, NPC-Verhalten | Neon · AI Studio | M4 ✅ | 11 ✅, 03 ✅ | 07–10 |
| 13 | Aufnahme, Editor, Archiv, Teilen | Neon · AI Studio | M4 🟡 *(Live-Pipeline ✅ · Offline-HQ → `13b`)* | 11 ✅ | 07–10, 12 |
| 13b | Offline-Ultra-HQ-Export (WebCodecs + Mediabunny) *(optional / nach Demo-Abnahme)* | Neon · AI Studio / Antigravity | M4-Opt ⏸️ | 13 ✅, 14 ✅ | 16 |
| 14 | Integration, Demo-Clip (`demo_timeline.json`) & Demo-MP4 | Neon · Antigravity | M5 ✅ *(Gate M5 bestanden, `DEC-019`)* | 08 ✅, 09 ✅, 11–13 ✅ | – |
| **14b** | **Gameplay-Video-Audit & Regie-Polish** | **Neon · AI Studio / Antigravity** | **M5.5 🔜** | **14 ✅** | – |
| **15** | **Review & Tests (Commits seit `2026-12-14`)** | **DeepSeek v4.1 Flash · OpenCode** | **laufend 🔜** | **14 ✅** | alles |
| **16** | **Deploy, PWA-Präsentationsmodus & Recht** | **Hydrogen · Antigravity** | **M6 🔜** | **14 ✅, 06b** | 15, 17 |
| **17** | **Abschluss-QA auf echten Geräten** | **Neon · Antigravity** | **M6 🔜** | **14 ✅, 16** | – |

---

## 01 · Fundament & Repo-Umbau — Neon · Antigravity *(✅ Abgeschlossen)*

```text
Du arbeitest am Projekt ostern-live.de (Repo: g:\0_Claude\261127_Oster-App-Vorstellung).
Lies zuerst docs/PROJEKT_BIBEL.md vollständig. Sie ist verbindlich. Arbeite in Meilenstein M0 "Fundament".

Ziel: Das Repo so umbauen, dass mehrere Agenten parallel arbeiten können und später weitere Szenen ergänzt werden – OHNE dass die bestehende App kaputtgeht.

Aufgaben:
1. git pull --rebase. Lege die Ordnerstruktur aus Bibel §3 an (docs/, content/scenes/hof-am-brunnen/, src/engine, src/game, src/media, src/ui, public/scenes/hof-am-brunnen/, public/shared/, pipeline/). Verschiebe bestehende Assets (innenhof.glb, Audio, HDRI, Demo-MP4) nach public/scenes/hof-am-brunnen/legacy/ bzw. public/shared/ und passe die Pfade im Code an. Bestehende src-Dateien NICHT inhaltlich umbauen (das macht Prompt 11), nur Pfade.
2. Erstelle src/engine/sceneManifest.ts (TypeScript-Typen exakt nach Bibel §4) + public/scenes/scene.schema.json (JSON-Schema) + eine erste public/scenes/hof-am-brunnen/scene.json, die auf die Legacy-Assets zeigt. Schreibe einen Validator (pipeline/validate_scene.mjs), der scene.json gegen das Schema und gegen die Node-Namen im GLB (Bibel §5) prüft.
3. Pipeline-Gerüst in pipeline/: optimize_assets.mjs (gltf-transform: dedup, prune, instancing, meshopt, KTX2 UASTC für Normal-/Lightmaps, ETC1S für Albedo, Ausgabe je Qualitätsstufe low/medium/high mit Texturgrößen 512/1K/2K), compile_ink.mjs (inklecate oder inkjs-Compiler → dialog.json), report_budget.mjs (zählt Dreiecke, Draw Calls, Texturspeicher je GLB und vergleicht mit Bibel §6). npm-Skripte dafür anlegen.
4. Werkzeuge prüfen/installieren (alles auf Laufwerk G:, da C: nur ~9 GB frei hat!): @gltf-transform/cli, KTX-Software (toktx), Rhubarb Lip Sync (Windows-Release nach G:\tools\), inklecate. Außerdem in Blender 5.3 die echte MPFB2-Extension installieren (aktuell fehlt die Extension in Blender 5.3 – es liegen nur rohe .obj/.target-Dateien im Repo!) und deren Asset-/User-Data-Pfad zwingend auf G:\tools\mpfb2_data konfigurieren (inkl. CC0-Skin/Eyes/Hair/Clothes-Packs auf G:\). Setze Blenders Temp-Verzeichnis auf G:\tmp\blender. Dokumentiere alle Versionen und Pfade in pipeline/TOOLS.md.
5. Lege docs/DECISIONS.md (Entscheidungslog, erste Einträge = Interview-Entscheidungen aus der Bibel), docs/CREDITS.md (Inventur ALLER bisher genutzten Fremd-Assets mit Quelle und Lizenz – prüfe blender/mh_cc0_packs, Poly Haven, Draco usw.) und docs/gates/README.md (Ablauf der Qualitäts-Gates) an.
6. Backup: Schreibe docs/BACKUP.md mit Anleitung, den Ordner blender/ per Google Drive für Desktop zu sichern (der Projektleiter hat 2 TB im AI-Pro-Abo), und prüfe, ob Google Drive für Desktop installiert ist.
7. Füge devDependencies hinzu, die später gebraucht werden: vitest, @gltf-transform/core/extensions/functions, und richte "npm run test" ein (ein Dummy-Test reicht).
8. Verifikation: npm run lint, npm run build, App starten und per Playwright einen Screenshot 390x844 und 1280x720 erstellen – die App muss genauso funktionieren wie vorher. Screenshots nach docs/gates/M0/.
9. Committe thematisch getrennt (Präfixe laut Bibel) und pushe auf main.

Abschlussbericht: neue Struktur (Baum), installierte Tools mit Versionen, offene Lizenzfragen aus der Inventur, nächste Schritte.
```

## 02 · Look-Spike — Carbon · Antigravity + Blender-MCP *(✅ Abgeschlossen)*

```text
Du bist 3D-Artist für ostern-live.de. Lies zuerst docs/PROJEKT_BIBEL.md (verbindlich) und sieh dir Konzeptbild.jpg genau an.
Nutze aktiv das Blender-MCP (get_addon_status, get_scene_info, execute_blender_code, look, search_assets, import_asset). Prüfe nach jedem größeren Schritt mit look und vergleiche mit dem Konzeptbild. Meilenstein M0 "Look-Spike".

Ziel: EINEN kleinen Ausschnitt des Hofs in finaler Qualität bauen, um zu beweisen, dass der Look des Konzeptbilds im Mobile-Browser erreichbar ist. Breite statt Tiefe ist hier verboten – lieber klein und perfekt.

Umfang des Spikes (in neuer Datei blender/hof-am-brunnen_master.blend, Collections: ENV, PROPS, NPC, HELPERS):
1. Rechte Vordergrund-Ecke des Konzeptbilds: ca. 6x6 m Boden (gestampfte, staubige Erde mit Steinchen), ein Hausfassaden-Abschnitt aus hellem, grau-beigem Kalkstein-Quadermauerwerk mit Holzsturz, Tür, kleinem vergittertem Fenster und Holzvordach; der steinerne Wassertrog (WaterTrough) mit Wasserfläche und dem umgekippten Tonkrug (PROP_SpilledPitcher) auf dem Rand; zwei Körbe.
2. Materialien: echte PBR-Texturen (Poly Haven/ambientCG, min_size_m >= 2 für Wände/Boden). Keine sichtbare Kachelung: Variation über Vertex-Colors/Noise-Masken, Schmutz am Mauerfuß, Kantenabnutzung. Farbwerte NEUTRAL (kein Gelb-Orange). Ziel-Albedo Kalkstein ca. sRGB #B8B0A2 bis #CFC8BA.
3. Licht: neutrales Frühlings-HDRI (Poly Haven, klarer Himmel) + Sonne passend zum Schattenwurf im Konzeptbild. AgX/neutral, kein Grading, kein Nebel, keine God Rays.
4. Lightmap: zweite UV-Map (UV1, überlappungsfrei, Margin) auf allen ENV-Objekten, Cycles-Bake (Diffuse direkt+indirekt+AO kombiniert) in 2K und 1K. GTX 1070: CUDA/OptiX aktivieren, Denoiser an.
5. Einen Heldenkopf-Test: NPC_Messenger als MPFB2-Büste (nur Kopf/Schultern mit Kopftuch) mit verbesserter Haut (Albedo/Normal/Roughness), Augen mit Glanz, Wimpern/Brauen als Haarkarten – um zu prüfen, ob MPFB2 in Nahaufnahme trägt.
6. Export: ENV + Props als GLB (Lightmap-Texturen separat in public/scenes/hof-am-brunnen/spike/lightmaps/), danach durch pipeline/optimize_assets.mjs. Kopf als separates GLB.
7. Baue einen minimalen Viewer unter tools/spike-viewer/ (eigene index.html + main.ts, Three.js WebGPURenderer mit WebGL2-Fallback, ausschließlich NodeMaterial/TSL statt GLSL-ShaderMaterial, Lightmaps auf uv1, Sonne+Light-Probe für den Kopf, Kamera auf 1,62 m mit Blick wie im Konzeptbild). Teste darin zusätzlich das Kopieren des gerenderten Bildes auf einen 720x1280-2D-Compositing-Canvas + captureStream(), damit die Kompatibilität für die spätere Live-Aufnahme bewiesen ist. NICHT in src/ arbeiten.
8. Screenshots: (a) Blender look in Kamera-Ansicht, (b) Viewer per Playwright 390x844, (c) Viewer 1280x720, (d) Kopf-Nahaufnahme im Viewer. Lege sie zusammen mit einem Ausschnitt des Konzeptbilds als Vergleichsbild nach docs/gates/M0-lookspike/. Miss Dreiecke, Draw Calls, Dateigrößen (pipeline/report_budget.mjs).
9. Committe Viewer, GLBs und Gate-Dateien (nicht die .blend) und pushe.

Abschlussbericht: Vergleichsbilder, was bereits Konzeptbild-Niveau hat, was nicht, und eine ehrliche Einschätzung, ob MPFB2 für Nahaufnahmen reicht (inkl. Vorschlag für Plan B).
```

## 02b · M0.5 Korrektur-Spike (Look-Parität, Master-Figur & echtes WebGPU) — Carbon · Antigravity + Blender-MCP *(✅ Abgeschlossen)*

```text
Du bist 3D-Artist & Technical Artist für ostern-live.de. Lies zuerst docs/PROJEKT_BIBEL.md (§6, §7, §8), docs/DECISIONS.md (DEC-012, DEC-013), docs/ART_BIBLE.md, docs/gates/M0-lookspike/README.md und sieh dir Konzeptbild.jpg sowie docs/art/refs/characters/npc_messenger_* genau an. git pull --rebase.
Meilenstein M0.5 "Korrektur-Spike": Alle im M0-Audit festgestellten Lücken zum Konzeptbild-Niveau an dem bestehenden 6x6-m-Ausschnitt und an EINER realistischen Master-Figur (NPC_Messenger) schließen, BEVOR der volle Hof (07) und alle 10 Personen (08/09) gebaut werden.

Teil A – Hof-Ausschnitt auf echtes Konzeptbild-Niveau heben (in blender/hof-am-brunnen_master.blend):
1. Mauerwerk & Lehmputz: Brich das zu gleichmäßige „Ziegelraster“ auf – unregelmäßigere Steinkanten/Fugenbreiten plus fließend überlappende, verwitterte Lehmputz-Inseln (#AE9E8B) gemäß Art-Bible §2.2, sodass Stein und Putz organisch ineinander übergehen.
2. Lesbarer Türinnenraum: Kein absolutes #000000-Loch – abgedunkelter, aber durch schwachen Bounce lesbarer Innenraum mit erkennbarer Holzbohlentür/Rahmenstruktur.
3. Trogwasser & Wasserstrahl: Backe eine kleine lokale Umgebungs-CubeMap/Reflection-Probe direkt über ENV_WaterTrough (für klare Spiegelung von hellem Himmel #E4ECF2 vs. dunkler Kalksteinwand im mineralisch-dunklen Trogwasser #404746). Ersetze PROP_WaterStream durch einen transparent-glänzenden Alpha-/Refraktions-Wasserstrahl mit feinem Spritzwasser-Glanz am Auftreffpunkt sowie einer dunklen, feucht glänzenden Nässe-Laufspur außen am Trogrand und am Boden.
4. Props, Objekt-AO & Alltags-Unordnung: Backe eine eigene Objekt-AO-Map (occlusionTexture auf UV0) für PROP_SpilledPitcher und PROP_Basket_1..2; überarbeite die Körbe zu warmem, geflochtenem Stroh mit leicht ausgefransten Rändern; ergänze lose Strohhalme, kleine Holzspäne, Staubübergänge am Mauerfuß und dezente Unordnung nach Konzeptbild.jpg.
5. Lightmaps nach den Geometrie-Updates sauber neu backen (UV1, 2K/1K/512 KTX2 UASTC).

Teil B – Erste realistische Master-Figur (NPC_Messenger nach DEC-012 Option A, 0 € & GitHub-kompatibel):
WICHTIG (Lizenz-Schutz!): Nutze KEINE Non-Commercial-Assets (kein 3DScanStore Free, kein FLAME-NC/MICA/HRN mit InsightFace-NC, kein Meshy/Tripo Free) und KEINE MetaHuman-/CC4-GLBs im öffentlichen Git. Alle neuen Fremd-Assets mit Quelle & Lizenz in docs/CREDITS.md eintragen.
1. Topologie & Kopf-UV: Baue eine saubere, wiederverwendbare Master-Kopf- & Oberkörper-Basis auf Basis der offiziellen Blender Studio Human Base Meshes (CC0) ODER eines geprüften Sketchfab-CC0/CC-BY-Kopfes (via search_assets). Dedizierte 1:1-Kopf-UV-Insel (volle 2K-Auflösung nur für Kopf/Hals – ca. 5x schärfer als MPFB2-Standard). Optional: kostenloser 3D-Formtransfer (Shrinkwrap/Morph) aus einer Open-Weights-KI-Vorlage (Hunyuan3D 2.1 / TRELLIS) anhand von docs/art/refs/characters/npc_messenger_face_front.jpg + 3quarter.jpg auf das topologie-identische Master-Mesh.
2. Gesicht, Augen & Mund: Asymmetrische levantinische Anatomie nach Referenzblatt, CC0-Hautporen-/Fältchen-Normals, natürliche Haut-Farbzonen (keine glatte Plastik-Haut), ausmodellierte Lidkante + Tränenkarunkel, dunkle obere Lid-Occlusion-Karte (eliminiert „glühende Puppenaugen“), dunkelbraune Iris + feuchte Cornea (IOR 1.376), abgedunkelte warme Mundhöhle mit natürlichen Zähnen (kein Blaugrau!).
3. Haare & Kleidung (Konzeptbild-Treue!): Sichtbarer dunkelbrauner Haaransatz/Scheitel (Haarkarten mit Alpha) + feine Leinen-Innenhaube unter einem mehrlagig drapierten, per Cloth-Sim gefalteten Kopftuch + Überwurf + Tunika mit grober Leinen-/Woll-Webstruktur-PBR (docs/art/refs/fabrics/ als Vorlage), Falten-AO und Staub am Saum – kein glatter Plastik-Helm!
4. Einheitliches Master-Skelett + alle 16 Rhubarb-/ARKit-Shapekeys (viseme_A..H, viseme_X, eyeBlink_L/R, browInnerUp, browDown, mouthSmile, mouthFrown, jawOpen). Export über pipeline/optimize_assets.mjs (Shapekeys & metallicRoughness-UASTC prüfen!) nach public/scenes/hof-am-brunnen/spike/messenger_master_{low,med,high}.glb (LOD0 <= 32k Tris).

Teil C – Spike-Viewer & echte WebGPU-/Mess-Korrekturen (in tools/spike-viewer/):
1. TSL-Trogwasser an die gebackene lokale Reflection-Probe anbinden + transparenter Glanz-Wasserstrahl.
2. Dedizierter lokaler 1024x1024 Echtzeit-Sonnenschatten-Frustum (3-4 m Radius um NPC_Messenger) aktivieren, sodass Kopftuchkante, Nase, Augenhöhlen und Oberlippe in Echtzeit echte Schatten werfen; gebackene occlusionTexture auf Props und Gesicht im TSL-Material auswerten.
3. Messfehler aus M0 beheben:
   - Echten Hardware-WebGPU-Prüflauf in capture_gate.mjs ausführen (Playwright channel "chrome" mit GPU/WebGPU-Flags, Backend == "WebGPU" im Protokoll nachweisen) PLUS separaten ?backend=webgl2-Fallback-Check.
   - Korrekten DrawCall-Zähler ausgeben (nicht fehlerhafte "2").
   - mediaRecorderBytes > 0 in JEDEM Viewport-Lauf (auch mobile_390x844) sicherstellen.
4. Git-Hygiene & Gate M0.5: Prüfe, dass ALLE Tiers (env_low.glb, env_med.glb, env_high.glb, messenger_master_*.glb, Lightmaps) unter 25 MB sauber im Repo liegen. Lege Vergleichsbilder (Konzeptbild vs. Cycles vs. WebGPU-Viewer Hof & Nahaufnahme 390x844/1280x720), budget_report.json, runtime_metrics.json und README.md mit ausschließlich relativen Repo-Pfaden nach docs/gates/M0.5-korrekturspike/. Commit "assets:" + push.

Abschlussbericht: Direktvergleiche M0 vs. M0.5 vs. Konzeptbild, Hardware-WebGPU-Nachweis, Budgets und klares Go/No-Go-Urteil für Option A (falls Option A im Close-up < 1,2 m wider Erwarten noch nicht Konzeptbild-Niveau erreicht, explizit den Wechsel auf Fallback Option B / CC4-Abo vor M3 empfehlen).
```

## 03 · Drehbuch & Ink-Dialoge — Neon · AI Studio *(✅ Abgeschlossen & freigegeben)*

```text
Du bist Autor und Narrative Designer für ostern-live.de. Lies im verbundenen GitHub-Repo docs/PROJEKT_BIBEL.md (§1, §9) und sieh dir Konzeptbild.jpg an. Lies außerdem src/data/dialogues.ts (bisheriger Prototyp, nur als Ausgangspunkt).

Szene: Ein gewöhnlicher Jerusalemer Wohnhof am Morgen des ersten Tages nach dem Sabbat (Ostermorgen, ca. 08:14 Uhr). Biblische Grundlage: Mk 16,1-8; Mt 28,1-10; Lk 24,1-12; Joh 20,1-18. Der Spieler ist ein Fremder mit einem "seltsamen Gerät" (Smartphone), der eine Story filmt.

Figuren: NPC_Messenger (Frau, atemlos vom Grab zurück), NPC_Listener (Mann in Arbeitskleidung, erstarrt, sein Krug läuft aus), NPC_Well_1..3 (Nachbarinnen am Brunnen, beiläufig, lachen, reden über Preise/Alltag), NPC_Carpenter (Handwerker, brummig-pragmatisch, muss eine Tür fertigstellen), NPC_Grain (Frau sortiert Getreide), NPC_Passerby_1..3 (Gesprächsfetzen im Vorbeigehen).

Aufgaben:
1. Schlage zuerst ZWEI Varianten für die Identität der Botin vor (z. B. eine der Frauen vom Grab wie Johanna oder Maria, Mutter des Jakobus – oder eine Nachbarin, die es gerade von ihnen gehört hat) und für den Mann (Verwandter, Nachbar, Jünger-Umfeld). Begründe kurz biblisch/dramaturgisch. Markiere deine Empfehlung.
2. Schreibe content/scenes/hof-am-brunnen/drehbuch.md: Situation, Figurenprofile (Alter, Sprechweise, innere Lage), Raumplan der Gespräche, alle Zeilen.
   - Ton: dokumentarisch, nicht predigthaft, keine pathetischen Formulierungen, glaubwürdiges heutiges Deutsch mit leichtem historischen Kolorit (keine Anachronismen, keine Bibelzitate in Lutherdeutsch). Der Kontrast entsteht durch Alltag vs. Stillstand.
   - Lauschen (passiv): je Zone 3-5 kurze Loops/Gesprächsfetzen (Brunnen, Werkbank, Getreide, Passanten, Trog).
   - Kamera-Reaktion + Charisma: jede ansprechbare Figur reagiert individuell auf das Gerät; der Spieler hat je 2-3 charmante/empathische Antwortoptionen; KEINE Sackgasse, KEINE Abweisung. Am Trog: Botin ("Glaubst du mir wenigstens? Alle anderen laufen einfach vorbei…"), Mann ("Lass ihn laufen. Heute Morgen war mir das noch wichtig. Jetzt nicht mehr."). Diese Kernzeilen dürfen sprachlich verbessert, aber nicht im Sinn verändert werden.
   - Länge: Gesamtumfang 35-45 Sprachzeilen, einzelne Zeilen max. ~12 Sekunden.
3. Schreibe content/scenes/hof-am-brunnen/dialog.ink (gültiges Ink, Tags pro Zeile exakt nach Bibel §9: speaker, audio, anim, look, emotion). Audio-IDs nach Schema <speaker>_<kontext>_<nn>.
4. Schreibe content/scenes/hof-am-brunnen/regie_tts.json: pro Audio-ID {id, speaker, text, regie (deutsche Regieanweisung für Gemini-TTS, z. B. "atemlos, gehetzt, mit kurzen Pausen, Stimme bricht am Ende leicht"), tags (z. B. [sigh], [short pause]), zielDauerSek}. Plus pro Sprecher ein Stimmprofil (Alter, Klangfarbe, Tempo) und je 3 passende Gemini-TTS-Stimmen als Casting-Kandidaten.
5. Schreibe content/scenes/hof-am-brunnen/demo_timeline.md: der 22-Sekunden-Demo-Clip (0-7 s Brunnen/Handwerker, 7-15 s Botin in die Kamera, 15-22 s Mann + auslaufender Krug + Einblendung "Die Welt dreht sich weiter. Für manche steht sie still. · ostern-live.de") mit sekundengenauer Zuordnung von Zeilen, Kamerazielen (POI_*) und Stickern.
6. Erstelle docs/reviews/drehbuch_pruefliste.md mit Fragen für die theologische Prüfung (wo wurde interpretiert, wo biblisch belegt).
Committe alles auf main mit Präfix "content:". Ändere keine Dateien außerhalb von content/ und docs/reviews/.
```

> [!NOTE]
> Nach Prompt 03: Drehbuch lesen, ggf. mit Pastor/Theologe prüfen, Varianten wählen, Korrekturen direkt im AI-Studio-Chat geben. **Erst nach Freigabe** Prompt 06 starten.

## 04 · Art-Bible & Referenzbilder — Neon + Nano Banana Pro · AI Studio *(✅ Abgeschlossen)*

```text
Du bist Art Director für ostern-live.de. Lies im Repo docs/PROJEKT_BIBEL.md (§1, §8) und sieh dir Konzeptbild.jpg an.

Teil A – schreibe docs/ART_BIBLE.md:
1. Farbpalette mit Hex-Werten (Kalkstein hell/verschattet, Lehmputz, Holz alt/neu, Erde trocken/feucht, Terrakotta, Leinen ungefärbt, Wolle grau/braun, gedecktes Indigo, Rost) – neutral, NICHT gelb-orange.
2. Materialregeln (Rauheit, Abnutzung, Schmutzverteilung, Staub), Architektur-Regeln (Steinformate, Fugen, Fensteröffnungen ohne Glas, Dachkonstruktion, Vordächer, Außentreppen), historische Kleidungsregeln für Judäa im 1. Jh. (Tunika, Mantel/Himation, Gürtel, Kopftuch, Sandalen; Farben; was verboten ist).
3. Figurenkarten für alle 10 Figuren (NPC_Messenger, NPC_Listener, NPC_Well_1..3, NPC_Carpenter, NPC_Grain, NPC_Passerby_1..3): Alter, Körperbau, Gesicht, Haut, Haare/Bart, Kleidung mit Farben, Requisiten, Haltung. Orientiere dich an den Figuren im Konzeptbild.
4. Kamera-Look-Regeln (Brennweite ~26 mm Smartphone-Äquivalent, Augenhöhe 1,62 m, keine Kino-Effekte).

Teil B – Bildprompts für Nano Banana Pro (englisch) in docs/art/image_prompts.md und generiere sie direkt, soweit möglich:
1. Pro Figur ein Character-Reference-Sheet: front, side, back view, full body, relaxed A-pose, neutral flat studio lighting, plain light-grey background, photorealistic, historically accurate 1st century Judean clothing, consistent face across views. Plus je eine Gesichts-Nahaufnahme frontal und 3/4 (für die Hauptfiguren besonders sorgfältig).
2. Stoffmuster (tileable, top-down, flat light): grobes ungefärbtes Leinen, grobe graue Wolle, verblasstes Indigo-Leinen, Wollmantel braun – je mit sichtbarer Webstruktur.
3. Prop-Referenzen: Tonkrug/Amphoren-Typen Judäa 1. Jh., Getreidekörbe, Zimmermannswerkzeug 1. Jh., Brunnen mit Holzgestell.
Speichere die Bilder komprimiert (JPG, max. 1600 px, < 800 KB) unter docs/art/refs/<kategorie>/ mit sprechenden Dateinamen. Falls die AI-Studio-Codeumgebung keine generierten Binärbilder direkt ins Repo schreiben kann, lege zusätzlich ein kleines Skript pipeline/generate_refs.mjs (@google/genai, liest GEMINI_API_KEY aus .env und erzeugt alle Bilder aus docs/art/image_prompts.md automatisch) an, damit Hydrogen es lokal mit einem Befehl ausführen kann. Notiere in docs/CREDITS.md, dass die Referenzen mit Nano Banana Pro (SynthID) erzeugt wurden und nur als Vorlage dienen.
Committe mit Präfix "docs:". Ändere nichts in src/ oder public/.
```

## 05 · Veo-Referenzvideos für Mocap — du selbst · Gemini-App / Flow *(✅ Abgeschlossen · 12/12 Clips)*

Für jede Bewegung einen einzelnen Clip erzeugen (Veo 3.1, 8 s, 16:9, **ohne** Kamerabewegung; **1 Clip = 1 Datei**). Ablage: `mocap_src/<clipname>.mp4` direkt im Repository (720p-Clips à ~8–10 s sind jeweils nur ~1,7–2,5 MB groß, liegen weit unter dem 25-MB-Git-Limit und außerhalb von `public/`, sodass sie nicht im Web-Build landen).

> [!NOTE]
> **Kleidungsregel (`DEC-015`):** Alle Prompts nutzen **kurze, sehr figurbetonte Sportkleidung** (eng anliegendes dunkelgraues Kurzarm-Shirt + enge kurze Shorts bis Mitte Oberschenkel, barfuß), damit Rokoko Vision / GVHMR Schultern, Ellbogen, Hüften, Knie und Knöchel ohne Stoffverdeckung sauber tracken können (die Kleidung aus dem Video landet nicht im 3D-Modell). Die bereits abgenommenen stehenden Clips 01–03 bleiben unverändert gültig.

Gemeinsamer Prompt-Rahmen (für alle offenen Clips):

```text
Static locked-off tripod camera, no camera movement, no cuts. Full body of a single person always fully in frame from head to feet, 3/4 front view, plain evenly lit light-grey studio background, flat neutral lighting, realistic natural human motion at real-time speed, wearing a plain tight form-fitting dark-grey short-sleeve compression shirt and tight mid-thigh athletic shorts, barefoot, so shoulders, elbows, wrists, hips, knees, and ankles are clearly readable. 8 seconds. ACTION: <AKTION>
```

| # | Clipname | Status | `<AKTION>` |
|---|---|---|---|
| 01 | `messenger_talk_urgent_01` | ✅ `mocap_src/` *(9,5 s, getrennt aus 20-s-Take bei 00:09,5)* | A breathless woman who has just run home tells someone in front of her something overwhelming; she gestures with both open hands, shifts her weight, touches her chest, looks at the listener urgently. |
| 02 | `messenger_talk_urgent_02` | ✅ `mocap_src/` *(10,5 s, getrennt aus 20-s-Take ab 00:09,5)* | A woman, calmer but trembling with emotion, explaining with small hand gestures, briefly covering her mouth, then reaching out with one hand. |
| 03 | `messenger_turn_to_camera` | ✅ `mocap_src/` *(10,0 s, abgenommen)* | A woman talking to someone on her left turns her head and upper body toward the camera, as if noticing an onlooker, then speaks directly to the camera with pleading open hands. |
| 04 | `listener_frozen_breath` | ✅ `mocap_src/` *(10,0 s, abgenommen)* | A man stands completely still, frozen in shock, arms hanging, only breathing visibly, tiny weight shift, blinking. |
| 05 | `listener_look_down_up` | ✅ `mocap_src/` *(10,0 s, abgenommen)* | A man standing completely still slowly looks down to his right at the ground, pauses, then slowly raises his head and looks calmly straight into the camera. |
| 06 | `carpenter_plane_loop` | ✅ `mocap_src/` *(10,0 s, abgenommen)* | A man at waist height pushes a wooden hand plane along a board with both hands in repeated strokes, leaning into each stroke (imagine the board on an invisible workbench, no apron). |
| 07 | `carpenter_look_up_skeptical` | ✅ `mocap_src/` *(8,0 s, abgenommen)* | A man pauses pushing a wooden hand plane at waist height, looks up skeptically at the camera, says something gruffly, then nods and resumes planing (no apron). |
| 08 | `well_draw_water` | ✅ `mocap_src/` *(10,0 s, abgenommen)* | A woman pulls a rope hand over hand to lift a bucket from a well in front of her, then tips the bucket into a clay jar. |
| 09 | `well_chat_laugh` | ✅ `mocap_src/` *(10,0 s, abgenommen)* | Two-sided casual chat: a woman standing with a clay jar on her hip talks animatedly to someone beside her and laughs heartily, head tilting back. |
| 10 | `grain_sort_loop` | ✅ `mocap_src/` *(10,0 s, abgenommen)* | A woman kneeling on the ground sorts grain from a basket in front of her with both hands, picking out small stones. |
| 11 | `passerby_walk` | ✅ `mocap_src/` *(10,0 s, abgenommen)* | A man walks at a relaxed everyday pace from left to right across the frame and back, carrying nothing. |
| 12 | `passerby_walk_basket` | ✅ `mocap_src/` *(10,0 s, abgenommen)* | A woman walks across the frame carrying a basket on her head, steadying it with one hand. |

> [!TIP]
> Pro Clip 2–3 Varianten erzeugen und den mit den saubersten Füßen/Händen behalten. Clips mit Schnitt oder Kamerafahrt verwerfen. Falls zwei Aktionen in einem langen Veo-Take landen, immer vorab frame-genau am Ruhepunkt in Einzeldateien (`1 Clip = 1 Datei`) aufteilen (`DEC-015`).

## 06 · Stimmen & Lippensync-Pipeline (Gemini TTS · Google AI Pro) — Hydrogen · Antigravity *(Voices & Lipsync ✅ · Ambient → `06b`)*

> [!NOTE]
> **Status (27.12.2026):** **42/42** Gemini-TTS-Stimmen (`audio/voices/*.mp3`), **42/42** Rhubarb-Lippensync-Dateien (`*.lipsync.json`), `voices_manifest.json` und `dialog.json` sind vollständig generiert und in `scene.json` verdrahtet (Commit `5dc330f`). **Offen ist ausschließlich der Ambient- & Foley-Teil (`0/9` Dateien in `pipeline/in/ambient/`) → dafür unten direkt Prompt `06b` ausführen!**

```text
Projekt ostern-live.de (g:\0_Claude\261127_Oster-App-Vorstellung). Lies docs/PROJEKT_BIBEL.md (§5, §9), docs/reviews/drehbuch_pruefliste.md (inkl. aller Anmerkungen), pipeline/TOOLS.md sowie den Projekt-Skill .agents/skills/ostern-live-pipeline-guard/SKILL.md. git pull --rebase (falls lokale Änderungen in drehbuch_pruefliste.md blockieren, nur diese Datei sauber stashen/poppen, niemals verwerfen).
Eingaben: content/scenes/hof-am-brunnen/drehbuch.md, regie_tts.json (freigegeben, Variante A) und dialog.ink.
Der Gemini-API-Key aus dem Google-AI-Pro-/AI-Studio-Konto liegt in .env als GEMINI_API_KEY (NIE committen, NIE ausgeben). Kein ElevenLabs, keine Fremd-Abos.

1. Prüfe zuerst, ob in drehbuch.md oder docs/reviews/drehbuch_pruefliste.md noch letzte Zeilen-Anmerkungen stehen, und synchronisiere diese ggf. vor dem Generieren sauber in dialog.ink und regie_tts.json.
2. Schreibe pipeline/generate_voices.py (ersetzt das alte scripts/generate_voices.py):
   - Nutzt die Gemini-API (`google-genai` SDK, `apiVersion="v1beta"`) mit **Gemini TTS** (`gemini-3.8-flash-tts` als Primärmodell für ausdrucksstarke Rollen/Regie via `speechMetadata` + `speechConfig`, Fallback `gemini-3.8-flash-lite-tts` bzw. `gemini-2.5-pro-preview-tts` / `gemini-2.5-flash-preview-tts` bei Quota-/Rate-Limit mit exponentiellem Backoff-Retry).
   - Hinweis zum Rückgabeformat: Unary `generateContent` liefert bei Gemini 3.8 TTS eine fertige 24-kHz-Mono-WAV-Datei (`audio/wav`); bei älteren 2.5-TTS-Modellen ggf. rohes PCM (`audio/L16`) automatisch anhand des `mime_type` erkennen und korrekt speichern.
   - Pro Zeile: Stimme des Sprechers + Regieanweisung + Inline-Tags aus regie_tts.json. Natürliches, dokumentarisches Deutsch ohne Theaterpathos.
   - Modus --casting: erzeugt für jeden Sprecher mit seiner ersten Zeile alle 3 Kandidatenstimmen nach pipeline/out/casting/ und STOPPT. (Der Projektleiter wählt dann die Stimmen; Ergebnis in content/scenes/hof-am-brunnen/casting.json.)
   - Modus normal: alle 42 Zeilen mit den gewählten Stimmen; 2 Takes pro Zeile in pipeline/out/takes/, automatische Wahl des Takes, dessen Dauer näher an zielDauerSek liegt; Override per casting.json möglich.
3. Nachbearbeitung per ffmpeg: Stille trimmen (max. 120 ms Rand), Loudness-Normalisierung auf -18 LUFS (Dialog), Mono, 48 kHz, KEIN künstlicher Hall (Raumklang entsteht in der Engine), Export MP3 96 kbit/s nach public/scenes/hof-am-brunnen/audio/voices/<id>.mp3.
4. Lippensync: pipeline/lipsync.mjs ruft Rhubarb (-r phonetic, mit Dialogtext als --dialogFile) pro Zeile auf und schreibt <id>.lipsync.json (Mundformen A-H, X mit Zeitstempeln).
5. Erzeuge voices_manifest.json laut Bibel §9 (id, speaker, text, file, duration, emotion, source:"gemini-tts").
6. pipeline/compile_ink.mjs ausführen → public/scenes/hof-am-brunnen/dialog.json; prüfe, dass jede audio-ID im Ink eine Datei hat und umgekehrt (Fehlerliste).
7. Ambient: Lege public/scenes/hof-am-brunnen/audio/ambient/ an und schreibe pipeline/AMBIENT_SOURCING.md mit einer konkreten Liste benötigter Sounds (Hofgemurmel ohne verständliche moderne Sprache, Wasserstrahl in Steintrog, Brunnenseil/Eimer, Hühner, Ziege, Hobeln, Klopfen, Schritte auf Erde, Stoff im Wind) und je 2 konkreten Quellen-Links (Freesound CC0 oder Sonniss GDC-Bundle). Downloads, die einen Login erfordern, NICHT umgehen – liste sie für den Projektleiter auf. Bereits heruntergeladene Rohdateien aus pipeline/in/ambient/ zu nahtlosen Loops (Crossfade) schneiden, -24 LUFS, OGG+MP3, ambient_manifest.json erzeugen.
8. Sobald dialog.json, voices_manifest.json und (optional) ambient_manifest.json fertig sind, in public/scenes/hof-am-brunnen/scene.json verdrahten (`dialog`, `audio.voices`, `audio.ambient`) und `npm run scene:validate` grün prüfen.
9. Alles in docs/CREDITS.md eintragen. Commit "audio:" und push.
Bericht: Tabelle aller Zeilen (id, Sprecher, Dauer), Casting-Dateien zum Anhören, offene Ambient-Downloads.
```

## 06b · Ambient-Loops & Foley abschließen (CC0 / Sonniss) — Hydrogen · Antigravity

> [!IMPORTANT]
> **Warum dieser Schritt für die Demo-Szene dringend ist:** Seit die 42 neuen Stimmen unter `audio/voices/` liegen (Commit `5dc330f`), greift der alte `legacy/audio/ambient/`-Fallback in `soundscape.ts` nicht mehr — aktuell laufen alle 5 Ambient- & Schritt-Loops im Browser ins 404 (kein Hofgemurmel, kein auslaufendes Wasser am Krug, kein Hobeln, keine Schritte). Außerdem wurden Hühner gemäß `DEC-016` historisch entfernt und durch Tauben, Sperlinge, Esel & Ziege ersetzt.
> **Vorbedingung durch Projektleiter:** Rohdateien (CC0 von Freesound oder Sonniss GDC Bundle) nach `pipeline/in/ambient/` herunterladen (siehe `pipeline/AMBIENT_SOURCING.md`).

```text
Projekt ostern-live.de (g:\0_Claude\261127_Oster-App-Vorstellung). Lies docs/PROJEKT_BIBEL.md (§5, §9), docs/DECISIONS.md (DEC-016, DEC-017), pipeline/AMBIENT_SOURCING.md, pipeline/process_ambient.mjs, public/scenes/hof-am-brunnen/scene.json sowie den Projekt-Skill .agents/skills/ostern-live-pipeline-guard/SKILL.md. git pull --rebase.

Ziel: Authentische, 100 % lizenzfreie CC0-/Sonniss-Ambient- & Foley-Loops für den historischen 1.-Jh.-Jerusalem-Hof (ohne Hühner!) in public/scenes/hof-am-brunnen/audio/ambient/ fertigstellen und sauber in scene.json verdrahten.

1. Prüfe `pipeline/in/ambient/` auf vorhandene Rohdateien. Aktualisiere `pipeline/AMBIENT_SOURCING.md` und `pipeline/process_ambient.mjs` an den historischen Stand (`DEC-016`/`DEC-017`):
   - Ersetze `chickens.*` / `chickens_loop` (Hühner wurden gemäß Mischna Bava Kamma 7,7 entfernt) durch historisch passende Jerusalemer Frühlingstiere (`doves_sparrows.*` — Taubengurren & April-Sperlinge, plus dezent `goat.*` / optional `donkey.*` an `AUDIO_ChickensGoat`).
   - Passe `footstep_earth.*` an trockenen Kalk-Estrich (*Gir*) / Steinboden im Obergemach (`DEC-017`) an (trockene Sandalen-Schritte).
   - Prüfe für fehlende Dateien ohne Login-Wall (z. B. direkt erreichbare CC0-/Sonniss-Quellen); Logins (Freesound) NIEMALS umgehen — falls Rohdateien noch fehlen, klare Rest-Checkliste ausgeben und bis dahin die bereits vorhandenen Dateien verarbeiten.
2. Verarbeite alle vorhandenen Rohdateien über `node pipeline/process_ambient.mjs hof-am-brunnen`:
   - Nahtlose Crossfade-Loops, Zwei-Pass-EBU-R128 auf `-24 LUFS`, Mono für räumliche `AUDIO_*`-Quellen (`AUDIO_WaterSpill`, `AUDIO_Well`, `AUDIO_Carpenter`, `AUDIO_ChickensGoat`, `AUDIO_GrainCorner`), Stereo für globales Hofgemurmel (`AUDIO_CourtyardAmbience`), One-Shot für `footstep_earth`.
   - Export OGG + MP3 nach `public/scenes/hof-am-brunnen/audio/ambient/` + `ambient_manifest.json` (`water_spill_loop` zwingend mit `preserveInZoneFocus: true`!).
3. Verdrahte `"ambient": "audio/ambient/ambient_manifest.json"` in `public/scenes/hof-am-brunnen/scene.json` und synchronisiere die `zones[].ambient`-IDs (keine veralteten `chickens_goat_loop`-Verweise mehr, falls ersetzt).
4. Verifikation: `node pipeline/validate_scene.mjs --strict` (0 Warnungen), `docs/CREDITS.md` mit exaktem Urheber, URL & CC0-/Sonniss-Lizenz je Datei aktualisieren, 25-MB-Dezimal-Guard (`GUARD_ISSUES=0`).
5. Commit ausschließlich deiner Dateien (`audio:`, `pipeline/`, `public/scenes/hof-am-brunnen/audio/ambient/`, `scene.json`, `docs/CREDITS.md`) und push.

Bericht: Tabelle aller fertigen Loops (Datei, Dauer, LUFS, Größe, GLB-Anchor), ggf. noch fehlende manuelle Downloads.
```

## 07 · Umgebung komplett — Carbon · Antigravity + Blender-MCP *(✅ Abgeschlossen)*

```text
Du bist 3D-Environment-Artist für ostern-live.de. Lies docs/PROJEKT_BIBEL.md (§6, §7), docs/DECISIONS.md (DEC-013), docs/ART_BIBLE.md, docs/gates/M0.5-korrekturspike/ (freigegebener Look) sowie die Projekt-Skills .agents/skills/ostern-live-pipeline-guard/SKILL.md, .agents/skills/blender-gltf-webgpu-pipeline/SKILL.md und .agents/skills/visual-3d-gate-audit/SKILL.md. Sieh dir Konzeptbild.jpg genau an. git pull --rebase.
Arbeite in blender/hof-am-brunnen_master.blend weiter (der M0.5-Korrektur-Spike ist der verbindliche Qualitätsmaßstab). Nutze das Blender-MCP aktiv und prüfe nach jedem Schritt mit look gegen das Konzeptbild.

1. Blockout in realen Maßen (Hof ca. 18 x 24 m, Häuser 2-3 Geschosse), Layout exakt wie Konzeptbild: Trog vorne rechts, Brunnen Mitte, Werkbank rechts hinten, Getreide-Ecke links, Amphoren links vorne, Wäscheleinen quer, Durchgänge hinten. **9:16-Startbild-Komposition:** `SPAWN_Player` (1,62 m Augenhöhe, 26 mm) muss so platziert und ausgerichtet sein, dass im allerersten 9:16-Hochkant-Frame der Wassertrog mit Botin, Mann UND dem auslaufenden Tonkrug vollständig und klar lesbar im Bild stehen (kein abgeschnittener Kopf/Trog hinter dem Start-Overlay). Exportiere den Blockout sofort als Greybox (public/scenes/hof-am-brunnen/env_greybox.glb) inkl. NAV_*, COL_*, POI_*, SPAWN_Player, CAM_* und AUDIO_* Empties, damit die App-Entwicklung (Prompt 11) damit testen kann. Commit + push.
2. Modulares Architektur-Kit (unregelmäßig handbehauene Kalkstein-Wandsegmente mit fließenden Lehmputz-Überzügen #AE9E8B, Ecken, lesbare abgedunkelte Türinnenräume, Fenster ohne Glas mit Holzgittern, Stürze, Treppen, Dachbalken, Vordächer), daraus den Hof bauen. Variation: kein Haus gleicht dem anderen, kein gleichförmiges Ziegelraster.
3. Materialien laut Art-Bible, keine sichtbare Kachelung, Schmutz/Staub/Abnutzung am Mauerfuß, dunkle feuchte Nässe-Laufspuren an Trog, auslaufendem Krug und Brunnen.
4. Props laut Konzeptbild und Bibel (Amphoren, Krüge, warm geflochtene Körbe mit ausgefransten Rändern, Säcke, Getreide, Werkbank mit Brettern/Spänen/Werkzeug, Brunnen mit Eimer, Seil, Holzgestell, Hocker, Steine, Pflanzen, lose Strohhalme & Alltags-Kleinkram). Wiederholungen als GPU-Instanzen. Alle beweglichen PROP_* erhalten eine gebackene Objekt-AO-Map (occlusionTexture auf UV0). Wäsche und Vordachplanen per Cloth-Sim, gebacken.
5. Wasser & Reflection-Probes: Lokale gebackene Umgebungs-Reflection-Probes (CubeMap/PMREM) direkt am Wassertrog und am Brunnen + transparenter Glanz-Wasserstrahl mit Spritzwasser-Highlight (wie in M0.5 bewiesen).
6. Tiere: realistische geriggte Ziege + Hühner über search_assets (Sketchfab, Lizenz CC0/CC-BY prüfen, keine NC-Assets, in CREDITS eintragen) oder generate_3d nur nach Rückfrage (kann Credits kosten). Einfache Idle-Loops (Goat_Idle, Chicken_Peck).
7. Licht wie im M0.5-Spike, Lightmaps auf UV1 für alle ENV_*-Objekte, Bakes in 2K/1K/512 (Atlas, über Nacht ok).
8. Drei Exportstufen (env_low/med/high.glb) über pipeline/optimize_assets.mjs, Budgets aus Bibel §6 mit pipeline/report_budget.mjs einhalten (Medium Env <= 150k Tris). scene.json aktualisieren (inkl. Reflection-Probe-Einträge), pipeline/validate_scene.mjs muss grün sein.
9. Gate M2 & verpflichtendes 12-Winkel-Audit: 5 feste Blickpunkte (CAM_Gate_1..5, darunter exakt der Blick des Konzeptbilds sowie der exakte 9:16-Startblick von `SPAWN_Player`) als Cycles-Screenshots UND als echte Hardware-WebGPU-Browser-Screenshots (`isFallbackAdapter: false`, plus `?backend=webgl2`-Fallback) über tools/spike-viewer (390x844 + 1280x720) neben dem Konzeptbild in docs/gates/M2/. Zusätzlich vor dem Commit einen 12-Winkel-Audit-Kontaktbogen (`02_audit_12_winkel_uebersicht.png`: 2 Vogelperspektiven + 10 Detailwinkel aller Ecken, Durchgänge, Treppen, Bögen, Props, Wäsche & Tiere) rendern, jeden einzelnen Frame visuell prüfen und Mängel direkt beheben. Budget- & Runtime-Protokolle dazu.
10. Nur GLBs (strikt < 25.000.000 Bytes dezimal je Datei!), Lightmaps, Probes, scene.json, Gate-Dateien (ausschließlich relative Pfade!) committen (keine .blend, keine .exr, keine Änderungen in src/). Präfix "assets:".
Bericht mit Vergleichsbildern, Budgets, Liste aller Fremd-Assets.
```

## 07b · High-Tier `env_high.glb` in `scene.json` aktivieren — Hydrogen · Antigravity *(✅ Abgeschlossen)*

> [!NOTE]
> `public/scenes/hof-am-brunnen/env_high.glb` (**21,57 MiB / 22,62 MB** < 25 MB Git-Limit, inkl. 12-Winkel-Audit-Fixes) liegt seit Commit `d52e034` bereits im Repo vor. Dieser Kurz-Prompt schaltet lediglich `scene.json` (und den zugehörigen Test) von der Übergangseinstellung `env_med.glb` wieder auf `env_high.glb` um (sobald Prompt 06 `scene.json` nicht parallel bearbeitet).

```text
Projekt ostern-live.de (g:\0_Claude\261127_Oster-App-Vorstellung). Lies docs/gates/M2/README.md, public/scenes/hof-am-brunnen/scene.json und den Projekt-Skill .agents/skills/ostern-live-pipeline-guard/SKILL.md. git pull --rebase.

Ziel: Das bereits im Repo liegende High-Tier-GLB (`public/scenes/hof-am-brunnen/env_high.glb`, 22,62 MB) in `scene.json` aktivieren.
1. Prüfe kurz, dass `public/scenes/hof-am-brunnen/env_high.glb` vorhanden und strikt < 25.000.000 Bytes groß ist.
2. Aktualisiere `public/scenes/hof-am-brunnen/scene.json`:
   - `environment.tiers.high` → `"env_high.glb"`
   - alle 4 `ANIMAL_*`-Einträge (`tierAssets.high`) → `"env_high.glb"`
   - Aktualisiere ggf. `tests/sceneManifestParsing.test.ts` (Erwartung für `tiers.high` zurück auf `env_high.glb`).
3. Verifikation: `node pipeline/validate_scene.mjs --strict`, `npx vitest run tests/ --exclude tests/e2e/**`, `npm run lint`, `npm run build` müssen grün sein.
4. Commit "assets: activate M2 env_high.glb in scene.json" und push.
```

## 07c · Historischer Jerusalem-Realismus (1. Jh. n. Chr. / Pessach-Umbau) — Carbon · Antigravity + Blender-MCP *(✅ Abgeschlossen inkl. Aliyah `DEC-017`/`DEC-018` & `M2-vor-dem-fest`)*

> [!NOTE]
> **Bewusste Loslösung vom `Konzeptbild.jpg`:** Dieser Auftrag hebt die 3D-Umgebung (`hof-am-brunnen`) vom generischen 19.-Jh.-Orient-/Bibelfilm-Look des Konzeptbilds auf **archäologisch fundierten Realismus des herodianischen Jerusalem zur Pessach-Zeit (~30/33 n. Chr., April / Nisan)**. Die zuvor identifizierten rein technischen Grafik-/Shader-/Animations-Bugs werden hier bewusst ausgeklammert und separat behandelt.

```text
Du bist 3D-Environment-Artist & Historischer Berater für ostern-live.de (Repo: g:\0_Claude\261127_Oster-App-Vorstellung).
Lies zuerst docs/PROJEKT_BIBEL.md (§1, §5, §6), docs/DECISIONS.md, public/scenes/hof-am-brunnen/scene.json sowie die Projekt-Skills .agents/skills/ostern-live-pipeline-guard/SKILL.md, .agents/skills/blender-gltf-webgpu-pipeline/SKILL.md und .agents/skills/visual-3d-gate-audit/SKILL.md. git pull --rebase.
Arbeite in blender/hof-am-brunnen_master.blend (nutze das Blender-MCP aktiv und prüfe jeden größeren Umbau mit look aus mehreren Hof-Perspektiven).

Ziel & Leitbild:
Baue das Stadtbild und die Ausstattung des Hofes so um, dass die Szene archäologisch und historisch möglichst exakt einem echten Wohn-Innenhof (Chatzer / Insula) im Jerusalem des 1. Jahrhunderts n. Chr. unmittelbar zur Pessach-Woche (April / Frühling) entspricht. Trenne dich dafür bewusst von den historischen Klischees aus Konzeptbild.jpg (europäischer Ziehbrunnen, Druckwasserleitung, Ruinen-Putz, 19.-Jh.-Wäscheleine, Sandboden, moderne Hobelbank). Technische/Engine-Grafikfehler aus separaten Audits bleiben in diesem Auftrag außen vor – Fokus ist zu 100 % historische & städtebauliche Authentizität.

Wichtige Vorbedingung (Kompatibilität & Entscheidungslog):
- Dokumentiere alle bewussten Abweichungen von PROJEKT_BIBEL.md §1 / Konzeptbild.jpg zuerst kurz als neuen Eintrag in docs/DECISIONS.md (z. B. DEC-016: "Historische Jerusalem-Authentizität 1. Jh.").
- Erhalte alle erforderlichen Engine-Knoten und POIs (SPAWN_Player, NAV_*, COL_*, POI_*, CAM_*, AUDIO_*) sowie die Erzähl-Logik des Drehbuchs (Botin & Mann am auslaufenden Tonkrug, Frauen beim Wasserschöpfen, Handwerker, Getreide-Ecke), damit scene.json, Dialoge, Audio-Zonen und Navigation ohne Bruch weiterfunktionieren.

Aufgaben (alle 9 Bereiche vollständig umsetzen):

1. Unterirdische Regenwasser-Zisterne (Bor) statt europäischem Ziehbrunnen (ENV_CourtyardWell, ENV_WellTimber, PROP_WellBucket, PROP_WellRope):
   - Jerusalem liegt auf einem trockenen Kalksteinrücken (~750 m Höhe) ohne flaches Grundwasser; Wohnhöfe besaßen keine mittelalterlich-europäischen Brunnentürme mit Holzgalgen und Seilrolle.
   - Entferne das hohe gezimmerte Holzgestell samt Umlenkrolle und den hohen Brunnenturm.
   - Modelliere stattdessen einen authentischen, aus einem massiven hellen Kalksteinblock gehauenen niedrigen Zisternenhals (Chulia, ca. 35–55 cm hoch, mit abgerundetem Rand und eingearbeiteten Seil-Schleifrillen im Stein) über einer dunklen, unterirdischen Fels-Zisterne (Node-Namen ENV_CourtyardWell und PROP_CourtyardWell_Water für Engine-Kompatibilität beibehalten).
   - Platziere seitlich daneben eine flache, passgenaue steinerne Abdeckplatte sowie eine kleine, in den Boden eingelassene Zulauf-Absetzmulde aus Stein.
   - Ersetze den geböttcherten Holzeimer mit Eisenreifen (PROP_WellBucket) durch einen historisch korrekten, genähten dunklen Lederschöpfsack (Deli) an einem groben Hanf-/Palmfaserseil (PROP_WellRope) sowie einen abgestellt daneben stehenden gerippten Tonkrug.

2. Handbefülltes Kalkstein-Schöpfbecken + weiße Kalksteingefäße (Keli Even) statt Metallrohr-Wassertrog (ENV_WaterTrough, PROP_TroughSpout, PROP_SpilledPitcher):
   - Entferne das anachronistische gebogene Metall-Zulaufrohr (PROP_TroughSpout) vollständig – normale Wohnhöfe hatten keine Druckwasserleitung.
   - Gestalte ENV_WaterTrough als massives, handbehauenes Kalkstein-Schöpf-/Waschbecken mit abgenutzten, leicht unregelmäßigen Kanten (sichtlich von Hand aus der Zisterne befüllt, kein permanenter Leitungszufluss).
   - Behalte den umgekippten, auslaufenden Tonkrug (PROP_SpilledPitcher – zentrales Story-Motiv für NPC_Listener) bei, modelliere ihn aber als authentischen fein gerillten judäischen Tonkrug (sodass er erzählerisch gerade umgekippt ist, ohne den Anachronismus einer laufenden Eisenleitung).
   - Ergänze direkt am Becken und an den Hauswänden 2–3 unverkennbare weiße, gedrechselte judäische Kalksteingefäße (Keli Even, vgl. Joh 2,6 – da Stein kultisch nicht unrein wurde): mindestens einen großen stehenden Qalal-Steinkrug sowie 1–2 kleine gedrechselte Steinbecher („Messbecher“) und eine weiße Steinschale.

3. Gepflasterter Kalkstein-Hofboden mit Regenwasser-Rinne statt losem Sand (ENV_Ground, ENV_South_AlleyFloor):
   - Da Jerusalemer Innenhöfe als Regenwasser-Sammelfläche für die Zisterne dienten, waren sie nicht mit losem Wüstensand bedeckt.
   - Ersetze die lose Sandfläche durch ein authentisches Pflaster aus unregelmäßigen, flachen, abgelaufenen Jerusalemer Kalksteinplatten (Ritzpah) mit schmalen, staubig-erdigen Fugen (in Nebenbereichen/Gassen-Rändern ergänzend hartgestampfter Kalkestrich Gir).
   - Integriere eine dezente, flache steinerne Entwässerungsrinne im Pflaster, die Regenwasser sichtbar von den Dachabläufen quer über den Hof Richtung Zisternen-Absetzmulde leitet.

4. Herodianisches Jerusalem zur Pessach-Woche: Gepflegte Kalktünche, echte Steinbögen & jüdische Architekturdetails (ENV_West_*, ENV_East_*, ENV_NorthSouth_*, ENV_Stairs_West):
   - Beende die „verfallene Ruinen-Optik“ (großflächig zerbröckelter Putz mit grauen Flecken und künstlich abgetreppten Sichtstein-Zacken): Um 30 n. Chr. war Jerusalem eine wohlhabende, gepflegte Metropole, und unmittelbar vor Pessach wurden Hauswände und Türrahmen frisch mit weiß-cremefarbenem Kalk (Tich) getüncht.
   - Baue die Fassaden als realistische Kombination aus sauber behauenem Kalkstein-Quadermauerwerk (stellenweise mit dezentem herodianischen Randschlag/Spiegel) und weitgehend intaktem, glattem, frisch gekalktem Kalkputz (mit nur dezenten Ausbesserungen und leichtem Sockelschmutz am Boden).
   - Ersetze reine Flachsturz-Durchgänge an mindestens einem markanten Gassen-Eingang (Süd- oder Norddurchgang) und/oder unter der Außentreppe durch echte gemauerte römisch-judäische Rundbögen mit sauber gesetzten Keilsteinen.
   - Türen & Schwellen: Grobe vertikale Holzbohlen mit Querriegeln in sauber gefassten Kalkstein-Gewänden, leicht erhöhte steinerne Schwellen und angedeutete steinerne Türangel-Pfannen (Pivot-Lager, keine modernen Scharniere).
   - Jüdische Alltagssignaturen: Bringe am rechten Türpfosten (ca. Schulterhöhe) des Hauptzugangs eine dezente Mesusa-Vertiefung/-Kapsel an; deute in einer passenden Nische oder an einem seitlichen Keller-/Treppenzugang einen gestuften Abgang zu einer rituellen Mikwe (Tauchbad) an.
   - Dachabschlüsse: Durchgehende Kalkstein-Brüstungen (Ma'akeh) auf allen begehbaren Flachdächern, dezente steinerne/tönerne Regenwasser-Speier oder Fallrinnen zur Hof-Entwässerung und natürlich unregelmäßige, sparsam eingesetzte Dachbalken.

5. Historische Wäschetrocknung statt 19.-Jh.-Hochseil-Wäscheleine (PROP_Clothesline_Cloth_1..6, PROP_Clothesline_Rope_1, PROP_RoofCanopy_Cloth_1):
   - Entferne die 5 m hoch quer durch den Himmel zwischen oberen Fenstergittern gespannte Wäscheleine (Mittelmeer-Klischee des 19./20. Jh.).
   - Platziere die gewaschenen Tuniken und Leinentücher (ungefärbtes Leinen, gedeckte Naturtöne) historisch korrekt: über die oberen flachen Dachbrüstungen (Ma'akeh) gehängt, flach auf einer sonnigen Mauerbrüstung/Dachkante ausgebreitet und/oder an einer niedrigen, schlichten Holzstange an einer besonnten Hofwand. (Node-Namen PROP_Clothesline_Cloth_1..6 für Engine-Kompatibilität auf den neuen Positionen weiterverwenden oder sauber in scene.json dokumentieren.)

6. Sparsame Naturholz-Überdachung & authentischer Tekton-Arbeitsplatz (ENV_East_WeatheredTimber, PROP_Workbench, PROP_CarpenterTools, PROP_SideTable):
   - Holz war in Judäa rar und teuer: Ersetze die gleichförmigen Sägewerks-Kanthölzer der Ost-Pergola durch unregelmäßige, leicht krumme, handbehauene Naturstangen/-äste (Olive, Zypresse, Sykomore) mit einer lockeren Sonnenschutz-Deckung aus gebundenen Schilfmatten, Palmzweigen und/oder grobem dunklem Ziegenhaartuch.
   - Ersetze die hohe europäische Renaissance-Hobelbank (PROP_Workbench) samt moderner Bügelsäge/Hobel durch einen glaubwürdigen Arbeitsplatz eines judäischen Tekton (der sowohl Holz als auch Stein bearbeitete): ein niedriger, massiver grob behauener Werkblock / einfache niedrige Arbeitsbank (Hinweis: Falls der bestehende Mocap-Clip carpenter_plane_loop Stehhöhe erfordert, dokumentiere eine historisch vertretbare niedrige Arbeitsbock-Konstruktion als Kompromiss in docs/DECISIONS.md, gestalte sie aber zwingend aus rohem Naturholz statt moderner Schreinerbank).
   - Modelliere authentisches 1.-Jh.-Werkzeug (PROP_CarpenterTools): Dechsel (Ma'atzad), Bogenbohrer, einfache kurze Zugsäge mit Eisenblatt, eiserne Stechbeitel, Holzschlägel, Schnurlot/Holzwinkel, rohe Holzbalken sowie 1–2 halb bearbeitete Kalkstein-Werkstücke mit Steinmetz-Meißel.

7. Archäologisch korrekte judäische Keramik, Lehmbackofen (Tabun) & Basalt-Handmühle (POI_GrainCorner & Hof-Props):
   - Keramik: Ersetze glatte griechisch-mediterrane Vasenformen durch typische judäische Gefäße des 1. Jh.: fein gerillte („wheel-ridged“) sackförmige Vorratsamphoren, rundbauchige dünnwandige Kochtöpfe mit feinen Bandhenkeln, kleine birnenförmige Krüge sowie 2–3 kleine herodianische Ton-Öllampen (mit spatelförmiger Schnauze) in kleinen Wandnischen.
   - Vorratshaltung: Reduziere die prallen modernen Kartoffelsack-Formen drastisch zugunsten großer, teils mit Ton/Stein verschlossener Vorratsamphoren, grober geflochtener Palmfaser-/Binsen-Körbe und schwerer, dunkler Ziegenhaar-Säcke.
   - Basalt-Handmühle: Ergänze in der Getreide-Ecke (POI_GrainCorner) eine authentische schwarze Basalt-Handmühle (runde Hand-Drehmühle / Quern mit Holzgriff oder Sattelmühle) samt kleinem Getreidehaufen und Fladenbroten.
   - Gemeinschafts-Lehmbackofen (Tabun / Tannur): Baue in einer geschützten Hofecke (z. B. nahe Getreide-Ecke oder Seitenmauer) einen kuppelförmigen, außen verputzten und oben leicht rußgeschwärzten Lehmbackofen (Tabun) mit Tondeckel, Aschebett und einem kleinen Stapel trockenem Oliven-/Reisigholz.

8. Tiere im Jerusalemer Pessach-Kontext, April-Frühling & Jerusalemer Hügel-Topografie:
   - Tiere: Berücksichtige das in der Mischna (Bava Kamma 7,7) überlieferte Hühner-Verbot in Jerusalem. Reduziere/ersetze die 3 prominenten Hofhühner zugunsten historisch unstrittiger Tiere in Jerusalem während der Pessach-Woche:
     * Tauben auf Dachbrüstungen und Mauervorsprüngen (inkl. kleiner gemauerter Taubenschlag-Nischen in einer oberen Hauswand).
     * Ein angebundenes Pessach-Schaf/Lamm oder eine realistische judäische Ziege (ANIMAL_Goat) sowie optional ein an einem Mauerring im Gasseneingang angebundener Esel.
     * Falls ANIMAL_Chicken_1..3 wegen bestehender Audio-Loops/scene.json-Referenzen nicht komplett entfallen sollen, maximal 1 unauffälliges Tier am Hof-/Gassenrand belassen oder scene.json + Audio-Manifest sauber anpassen und in docs/DECISIONS.md begründen.
   - Frühling (April / Nisan): Jerusalem ist im April grün und blühend, keine ausgedörrte Hochsommer-Wüste. Ergänze dezente grüne Frühlingskräuter/Wildblumen in sonnigen Pflaster- und Mauerfugen sowie über eine hintere Gartenmauer ragende, glaubwürdig verwurzelte Oliven-, Feigen- und/oder blühende Granatapfel-/Mandelzweige.
   - Terrassierte Hügelstadt & Jerusalem-Horizont: Brich die flache Kasten-Silhouette der Dächer auf! Zeige über den Hofdächern höher gestaffelte, terrassierte Nachbarhäuser/Dächer der Hanglage sowie in der Ferne eine dezente, atmosphärisch passende Silhouette monumentaler heller Kalkstein-Quadermauern bzw. Türme (Tempelberg / Oberstadt), damit der Ort eindeutig als Jerusalem erkennbar ist.

9. Export, Budgets, Dokumentation & Gate M2-Hist:
   - Alle neuen Fremd-Assets strikt nur CC0 / CC-BY / MIT (keine Non-Commercial-Assets!) und vollständig mit Quelle & Lizenz in docs/CREDITS.md eintragen.
   - Alle statischen ENV_*-Meshes mit sauberer UV1 neu für Lightmaps packen und Cycles-Lightmaps (512 / 1K / 2K) sowie Reflection-Probes nach dem Umbau aktualisieren.
   - NAV_Courtyard und COL_Courtyard exakt an den neuen Grundriss (Zisterne, Becken, Tabun, Bogen-Durchgang) anpassen.
   - Export aller drei Tiers (env_low.glb, env_med.glb, env_high.glb, strikt < 25.000.000 Bytes dezimal je Datei!) über pipeline/optimize_assets.mjs, Budgets aus Bibel §6 mit pipeline/report_budget.mjs prüfen, scene.json synchronisieren und `node pipeline/validate_scene.mjs --strict` grün prüfen.
   - Gate M2-Hist (docs/gates/M2-historisch/): mindestens 6 Blender-look- und echte Hardware-WebGPU-Browser-Screenshots (`isFallbackAdapter: false`: Startblick 9:16, Zisterne/Chulia, Schöpfbecken + Keli Even, Hofpflaster + Rinne, Tekton-Platz + Naturholz-Pergola, Tabun + Basaltmühle + Hügel-Horizont) plus kurze Checkliste aller 9 historischen Umbauten in docs/gates/M2-historisch/README.md.
   - Nur GLBs (strikt < 25.000.000 Bytes dezimal je Datei!), Lightmaps, Probes, scene.json, Gate-Dateien (ausschließlich relative Pfade!) und Doku (DECISIONS.md, CREDITS.md) committen (keine .blend, keine .exr, keine Änderungen in src/). Präfix "assets:" / "docs:" und push.

Abschlussbericht: Checkliste aller 9 historischen Umbauten mit Vorher/Nachher-Screenshots, etwaige bewusst gewählte Kompromisse (z. B. wegen Mocap/Drehbuch), aktualisierte Budgets und Liste neuer Fremd-Assets.
```

## 08 · Hauptfiguren (100 % Open-Source Master-Pipeline `DEC-014`) — Carbon · Antigravity + Blender-MCP *(✅ Abgeschlossen · Gate M3)*

```text
Du bist Character-Artist für ostern-live.de. Lies docs/PROJEKT_BIBEL.md (§5, §6, §8), docs/DECISIONS.md (DEC-012, DEC-014), docs/ART_BIBLE.md (Figurenkarten), die Referenzen in docs/art/refs/characters/, das Ergebnis aus docs/gates/M0.5-korrekturspike/ sowie die Projekt-Skills .agents/skills/ostern-live-pipeline-guard/SKILL.md, .agents/skills/blender-gltf-webgpu-pipeline/SKILL.md und .agents/skills/visual-3d-gate-audit/SKILL.md. git pull --rebase.
Arbeite in blender/characters_master.blend (eigene Datei; später per Link in die Szene). Nutze strikt die 100 % offene, EU- & GitHub-kompatible Master-Pipeline nach DEC-014: Microsoft TRELLIS.2-4B (MIT-Lizenz, kostenlos über huggingface.co/spaces/microsoft/TRELLIS.2 oder Cloud-GPU; KEIN EU-gesperrtes Hunyuan3D, KEIN FLAME/SMPL-X-NC, KEIN CC4/MetaHuman) → Shrinkwrap/Multires + Cycles Selected-to-Active 2K-PBR-Bake (plus Delighting via Marigold V2 / Lotus Apache-2.0) auf unser topologie-identisches CC0-Master-Mesh aus M0.5 (Blender Studio Human Base Meshes CC0, 1:1-2K-Kopf-UV, 56-Bone-Rig, 16 Rhubarb/ARKit-Shapekeys). Prüfe mit look in Nahaufnahme (Kamera auf 1,62 m, 1,0–1,2 m Abstand, 26 mm) gegen die Referenzblätter.

WICHTIG (Mini-Gate zuerst!): Verifiziere den TRELLIS.2 → Shrinkwrap/Bake → CC0-Master-Durchlauf ZUERST allein an NPC_Messenger (Nahaufnahme < 1,2 m neben docs/art/refs/characters/npc_messenger_face_front.jpg + M0.5-Vergleich), bevor du NPC_Listener und die übrigen 8 Figuren (Prompt 09) durchziehst.

Figuren: NPC_Messenger (finaler Ganzkörper auf Basis M0.5 + TRELLIS.2-Transfer) und NPC_Listener (beide Nahaufnahme-Qualität, sie sprechen direkt in die Kamera).
1. 3D-Form- & PBR-Transfer (100 % Open-Source): Erzeuge je Figur die hochauflösende Kopf- & Gewand-Vorlage mit TRELLIS.2-4B (MIT, Eingabe: face_front + sheet; Ablage lokal unter blender/trellis2_raw/, nicht in Git). Übertrage Form & Falten per Shrinkwrap/Multires (mit geschützten Augenlid-/Lippen-Loops!) auf das topologie-identische CC0-Master-Kopf-Mesh; backe Albedo, Roughness und Tangent-Space-Normals in Cycles (Selected-to-Active) auf die dedizierte 1:1-2K-Kopf-UV und neutralisiere etwaige Studio-Schatten (Delighting).
2. Haut, Augen & Mund: Gebackene + CC0-Mikroporen-/Fältchen-Normals, natürliche Sonnenbräune/Hautzonen (Alter ~38–42 J. laut Figurenkarte, keine geglättete Plastik-Haut), ausmodellierte Lidkante + Tränenkarunkel, dunkle obere Lid-Occlusion-Karte, feuchte Cornea (IOR 1.376), abgedunkelte warme Mundhöhle mit natürlichen Zähnen/Zunge; Wimpern, Brauen, sichtbarer Haaransatz/Scheitel und Bart als Alpha-Haarkarten.
3. Kleidung nach Art-Bible: Aus der TRELLIS.2-Falten-Vorlage retopologisiert/nachdrapiert + Blender-Cloth-Sim in Ruhepose, auf das einheitliche 56-Bone-Master-Skelett geskinnt (optional UniRig MIT als Hilfswerkzeug; Gewichte in Extremposen prüfen: Arme hoch, Hände vor Brust, Drehung). Grobe Leinen-/Woll-PBR (Poly Haven CC0 nach docs/art/refs/fabrics/), Falten-AO, Staub am Saum. Botin: sichtbare Innenhaube + mehrlagig drapiertes Kopftuch + Woll-Überwurf + Tunika; Mann: Arbeitstunika mit Gürtel, nasse Flecken am Ärmel (Krug).
4. Gesichts-Shapekeys exakt nach Bibel §5 (viseme_A..H, viseme_X, eyeBlink_L/R, browInnerUp, browDown, mouthSmile, mouthFrown, jawOpen) – durch topologie-identisches Master-Mesh direkt aus M0.5 erhalten & geteilt. Teste jede Mundform mit look.
5. LOD0 (<= 32k Tris inkl. Kleidung/Haar) und LOD1 (<= 12k) mit gebackenen Normals & Objekt-AO; Texturen 2K Kopf / 1K Kleidung (LOD0) bzw. 1K (LOD1).
6. Testpose + kurzer Sprechtest (eine Zeile aus public/scenes/hof-am-brunnen/audio/voices/ + lipsync.json, Shapekeys per Skript animiert) – Eevee-Render als MP4 nach docs/gates/M3/.
7. Export & Multi-Winkel-Gate: public/scenes/hof-am-brunnen/chars/messenger.glb, messenger_lod1.glb, listener.glb, listener_lod1.glb über pipeline/optimize_assets.mjs (im GLB-JSON explizit prüfen: 16/16 Shapekeys + 56 Bones erhalten, UASTC-Maps für normal/occlusion/metallicRoughness, Meshopt nach KTX2, kein Tiled-UV0-AO-Fleck auf Stoffen, glTF-Multiply für Stoff-Tinting, jede Datei < 25.000.000 Bytes dezimal). Multi-Winkel-Prüfung (Front, 3/4, Profil, Rückseite, alle 16 Mundformen, Extremposen ohne Clipping) + im tools/spike-viewer mit lokalem 1024er-Gesichts-Schatten-Frustum neben dem Trog anzeigen und echte Hardware-WebGPU-Screenshots (`isFallbackAdapter: false`, `0` Console-Errors, 390x844) nach docs/gates/M3/ (alle Boards vor Commit visuell prüfen!).
Lizenz-Hygiene: Strikt nur MIT / Apache-2.0 / CC0 / CC-BY (keine NC-Modelle, kein Hunyuan3D, kein CC4/MetaHuman); alle Tools & Quellen in docs/CREDITS.md eintragen. Commit "assets:" + push. Bericht mit Nahaufnahmen neben Referenzblättern und ehrlicher Einschätzung der Restmängel.
```

## 09 · Alle weiteren 8 realistischen Personen & Tiere — Carbon · Antigravity + Blender-MCP *(✅ Abgeschlossen · Commit `58d413a`)*

```text
Fortsetzung von Prompt 08 (exakt dieselbe 100 % Open-Source Master-Pipeline nach DEC-014 — TRELLIS.2 MIT → Shrinkwrap/Bake auf CC0-Master — und dasselbe einheitliche 56-Bone-Skelett, gleiche Datei blender/characters_master.blend). Lies docs/PROJEKT_BIBEL.md (§6, §8), docs/DECISIONS.md (DEC-012, DEC-014), docs/ART_BIBLE.md (Figurenkarten), die Referenzen in docs/art/refs/characters/ sowie die Projekt-Skills .agents/skills/ostern-live-pipeline-guard/SKILL.md, .agents/skills/blender-gltf-webgpu-pipeline/SKILL.md und .agents/skills/visual-3d-gate-audit/SKILL.md. git pull --rebase.
Figuren: NPC_Well_1..3, NPC_Carpenter, NPC_Grain, NPC_Passerby_1..3.

WICHTIG: Alle 8 weiteren Personen müssen DENSELBEN realistischen Stil und dieselbe Gesichts-/Haar-/Kleidungsqualität erreichen wie die Helden (KEIN Rückfall auf künstliche Standard-MPFB2-Gesichter oder glatte Plastik-Kopftücher – im offenen Hof darf kein Stilbruch sichtbar sein!).
1. Einheitliches Master-Kopf-Mesh (topologie-identisch) + einheitliches Master-Skelett wie die Helden (Animationen und Shapekeys 100 % teilbar). Individuelle Proportionen, Alter, Falten, Bärte und Gesichtszüge exakt nach den 24 Referenzbildern (front/3quarter/sheet) in docs/art/refs/characters/ – erkennbar verschiedene Silhouetten auf 2-15 m Distanz.
2. Gesichts-Realismus wie in Prompt 08: eigene 1:1-1K-Kopf-UV-Insel (statt Full-Body-UV), Poren-/Fältchen-Normals, Lid-Occlusion-Karte, feuchte Cornea, abgedunkelte Mundhöhle, Alpha-Haarkarten (Haare, Brauen, Bärte, sichtbarer Haaransatz unter Kopftüchern).
3. Kleidung per historischem 1.-Jh.-Baukasten (mehrlagige Tuniken, Mäntel, Kopftücher mit Innenhaube, Gürtel, Lederschürze des Handwerkers) mit grober Leinen-/Woll-Webstruktur-PBR und geteilten Kleidungs-Texturatlanten aus der Art-Bible-Palette; Cloth-Sim in Ruhepose + Falten-AO + Staub am Saum.
4. Visemes (viseme_A..H, viseme_X) für alle sprechenden NPCs (mind. Well_1..3, Carpenter, Grain, Passerby_1..3 soweit Dialogzeilen vorhanden) und Blinzeln (eyeBlink_L/R) für alle 8 Figuren.
5. Budgets nach Bibel §6 (DEC-012): LOD0 <= 20k Tris (Nahbereich < 4 m), LOD1 <= 10k (Mitteldistanz 4-12 m), LOD2 <= 3k (> 15 m); Kopf-Textur 1K (LOD0) / 512 (LOD1/LOD2), geteilte Kleidungs-Atlanten zur DrawCall- und VRAM-Ersparnis (Gesamtszene Medium <= 300k Tris, <= 180 MB VRAM).
6. Export je Figur (LOD0/LOD1/LOD2) nach public/scenes/hof-am-brunnen/chars/ (bzw. public/shared/characters/, wenn szenenübergreifend nutzbar – Passanten!). Ersetze damit die Übergangs-Einträge `legacy/legacy_npcs.glb` in `scene.json`. **Hof-Ausrichtungs- & Kollisionsregel:** Alle stationären Nebenfiguren (`NPC_Grain`, `NPC_Carpenter`, `NPC_Well_1..3`) an ihren POIs so ausrichten, dass sie sich im 3/4-Winkel zum begehbaren Innenhof öffnen (niemals mit dem Gesicht direkt vor eine kahle Hauswand setzen), und Extremposen (Arme/Knien/Bücken) gegen Körper-/Kleidungs-Clipping prüfen. Budget-Report, scene.json-Einträge ergänzen, validate_scene grün, docs/CREDITS.md aktualisieren.
7. Gate M3 & Multi-Winkel-Prüfung: Nahaufnahmen (1,5 m, Front + 3/4 + Rückseite) aller 8 Figuren neben ihren Referenzblättern + Gruppenbild aller 10 Figuren nebeneinander (Konsistenz-Check: kein Stilbruch, keine schwebenden Füße `Z <= 0`, keine AO-Flecken auf geteilten Kleidungs-Atlanten!) + komplette Hof-Szene aus mehreren Blickwinkeln inkl. Hardware-WebGPU-Prüflauf (`isFallbackAdapter: false`, `0` Errors, jede Datei < 25.000.000 Bytes) nach docs/gates/M3/. Alle Boards vor Commit visuell prüfen!
Commit "assets:" + push.
```

## 10 · Mocap-Retargeting & finale Charakter-Animationen — Carbon · Antigravity + Blender-MCP

> [!NOTE]
> **Stand (27.12.2026):** Alle **12/12** Veo-Referenzvideos liegen bereit unter `mocap_src/*.mp4` (`DEC-015`). Alle **10/10** realistischen Personen mit identischem **56-Bone-Master-Skelett** und **16/16** Bibel-§5-Shapekeys (LOD0/1/2) liegen fertig in `blender/characters_master.blend` und `public/scenes/hof-am-brunnen/chars/` bzw. `public/shared/characters/` (`docs/gates/M3/README.md`).
> Aktuell enthält jedes Figuren-GLB nur **1** kurzen Basis-/Testclip (`1,00 s` bzw. `3,75 s`), und `mocap_fbx/` existiert noch nicht. Die **8 Tier-Animationen** (`Goat_Idle`, `Donkey_Idle`, Tauben, Sperlinge, Hardun) sind bereits separat in `env_*.glb` fertig — diese **nicht** anfassen!

```text
Du bist Animator für ostern-live.de (Repo: g:\0_Claude\261127_Oster-App-Vorstellung). Lies docs/PROJEKT_BIBEL.md (§5, §6, §8), docs/DECISIONS.md (DEC-012, DEC-014, DEC-015, DEC-017), docs/gates/M3/README.md (inkl. §6 Restmängel!), content/scenes/hof-am-brunnen/dialog.ink sowie die Projekt-Skills .agents/skills/ostern-live-pipeline-guard/SKILL.md, .agents/skills/blender-gltf-webgpu-pipeline/SKILL.md und .agents/skills/visual-3d-gate-audit/SKILL.md. git pull --rebase.
Quelle: alle 12/12 Veo-Referenzvideos direkt im Repo unter mocap_src/<clipname>.mp4 (1 Clip = 1 Datei gemäß DEC-015).
Ziel: Natürliche, NICHT steife Vollkörper-Animationen aus Video-Mocap auf dem einheitlichen 56-Bone-Master-Skelett aus blender/characters_master.blend für alle 10 Personen (alle 16/16 Rhubarb/ARKit-Shapekeys bleiben 100 % unangetastet!). Umgebung (`ENV_*`) und bestehende Tier-Animationen (`ANIMAL_*`) NICHT verändern.

1. Video-Mocap-Extraktion (`mocap_src/*.mp4` → FBX):
   - Prüfe zuerst, ob `mocap_fbx/` bereits FBX-Dateien enthält.
   - Falls `mocap_fbx/` noch leer/nicht vorhanden ist: **Bevorzugt Rokoko Vision (Free, Web)** — gib dem Projektleiter eine präzise, kurze Schritt-für-Schritt-Anleitung (Upload der 12 Clips aus `mocap_src/`, Export-Einstellungen, Ablage unter `mocap_fbx/<clipname>.fbx` außerhalb von Git) ODER kläre kurz ab, ob stattdessen lokales **GVHMR** auf Laufwerk `G:` (CUDA, GTX 1070 8 GB, Temp auf `G:\tmp\`) genutzt werden soll.
2. Retargeting auf das 56-Bone-Master-Skelett (`blender/characters_master.blend`):
   - Sauberes Bone-Mapping auf exakt die 56 Master-Bones aus M3 (`NPC_Messenger` bis `NPC_Passerby_3`).
   - Cleanup: Fußgleiten konsequent entfernen (Foot-Locking, Füße bleiben bei `Z <= 0` geerdet), Hochfrequenz-Jitter glätten, natürliche Finger-/Handposen (entspannte/sprechende Hände, Griff an Krug/Seil/Werkzeug — ggf. ergänzende Mixamo-Handposen auflisten, niemals Login umgehen), In-Place-Root-Motion sauber für Gehzyklen (`Passerby_Walk`, `Passerby_Walk_Basket`, `Messenger_Rush_In`).
   - **M3-Restmangel beheben (`docs/gates/M3/README.md` §6.1):** Bei `Grain_Sort_Loop` (`NPC_Grain`) den Kniebeugewinkel auf `<= 48°` begrenzen (oder einen Korrektur-Key setzen), sodass der lange Rock am vorderen Saum zu 0 % clippt.
3. Vollständige Clip-Liste (exakt nach Bibel §5, `dialog.ink` & `DEC-017`, alle Loops nahtlos!):
   - **`NPC_Messenger`:** `Messenger_Talk_Urgent_01`, `Messenger_Talk_Urgent_02`, `Messenger_Turn_To_Camera`, **`Messenger_Rush_In`** (eiliges Hereinlaufen vom Gassenbogen `POI_Messenger_Entrance` zum Trog für den `DEC-017`-Fenster-Auto-Trigger!).
   - **`NPC_Listener`:** `Listener_Frozen_Breath` (absoluter Stillstand bis auf feines Atmen & minimalen Gewichtsausgleich), `Listener_Look_Pitcher` (ruhiger Blick nach unten zum auslaufenden Krug und wieder hoch).
   - **`NPC_Well_1..3`:** `Well_Chat_Laugh`, `Well_Draw_Water` (nahtlose 8–10-s-Loops statt bisheriger 1-s-Platzhalter).
   - **`NPC_Carpenter`:** `Carpenter_Plane_Loop` (passend auf die ~0,80 m Arbeitshöhe des `DEC-016`-Tekton-Arbeitsbocks!), `Carpenter_Look_Up_Skeptical`.
   - **`NPC_Grain`:** `Grain_Sort_Loop` (clipping-frei).
   - **`NPC_Passerby_1..3`:** `Passerby_Walk`, `Passerby_Walk_Basket` (für `NPC_Passerby_2` auch in `scene.json` als `defaultClip` nutzbar).
   - **Look-At-Regel:** Kopf- und Augen-Bones in den Clips dezent/neutral halten, wo zur Laufzeit das Engine-Look-At-Overlay (`src/game/lookAt.ts`) greift; dokumentiere die betroffenen Bones kurz im Gate-Bericht.
4. Export & Optimierung (alle 28 Charakter-GLBs bzw. geteilte Animations-GLB — entscheide nach Gesamtgröße & `sceneRuntime.ts`-Kompatibilität und dokumentiere bei Architektur-Wahl in `docs/DECISIONS.md`):
   - **Standardweg (ohne Engine-Umbau sofort kompatibel):** Animationen direkt in die jeweiligen `chars/*.glb` und `public/shared/characters/*.glb` (LOD0, LOD1, LOD2) exportieren und über `pipeline/optimize_assets.mjs` optimieren.
   - Zwingend im GLB-JSON prüfen: `16/16` Shapekeys (LOD0/LOD1) + `56/56` Bones erhalten, KTX2 (UASTC/ETC1S) + Meshopt aktiv, jede Datei strikt `< 25.000.000` Bytes dezimal, `node pipeline/report_budget.mjs` im Medium-Budget (`<= 45 MB` gesamt, `<= 180 MB` VRAM), `node pipeline/validate_scene.mjs --strict` grün (0 Warnungen).
5. Visuelles Gate M3-Anim (`docs/gates/M3/`):
   - Pro Held (`NPC_Messenger` & `NPC_Listener`) ein 10-s-Eevee-Video-Clip (echte Mocap-Animation + Rhubarb-Lippensync + Gemini-TTS-Audio, H.264 `< 25 MB`, `-crf 23 -maxrate 2500k`) sowie ein Kontaktbogen aller 12+ Loops (inkl. Extremposen- & Fuß-Erdungs-Check) und ein Hardware-WebGPU-Lauf im `tools/spike-viewer` (`isFallbackAdapter: false`, `0` Errors). Alle Boards & Videos vor Commit visuell prüfen!
6. Commit ("assets:") ausschließlich deiner Dateien (keine `.blend`, keine `mocap_fbx/`, keine Änderungen in `src/**`) + push.
```

## 11 · Engine-Refactor, Rendering & Steuerung — Neon · AI Studio *(✅ Abgeschlossen)*

```text
Du bist Lead-Engine-Developer für ostern-live.de. Lies im Repo zuerst docs/PROJEKT_BIBEL.md vollständig (verbindlich), docs/DECISIONS.md (insb. DEC-012, DEC-013), die Projekt-Skills .agents/skills/ostern-live-pipeline-guard/SKILL.md und .agents/skills/ostern-live-engine-and-review/SKILL.md sowie den bestehenden Code in src/ (main.ts ist ein 950-Zeilen-Monolith). Arbeite NUR in src/, index.html, package.json, vite.config.ts, tests/. Assets kommen von anderen Agenten; nutze bis dahin public/scenes/hof-am-brunnen/env_greybox.glb bzw. spike/ oder legacy/.

Ziel: produktionsreife, modulare Engine, auf der später weitere Szenen laufen.
1. Architektur: src/engine (Renderer, Qualitätsstufen, AssetLoader mit Fortschritt/Streaming, SceneRuntime die ausschließlich über scene.json arbeitet, Licht/Lightmaps/Reflection-Probes, LOD-Manager für alle 10 Personen), src/game (Player, Interaction, NPC), src/ui (React 19 + Zustand, nur DOM-UI), src/media (später). Keine Funktion darf verloren gehen; alte Module schrittweise migrieren und löschen.
2. ZENTRALE ENGINE-UHR (kritisch für den HQ-Export in Prompt 13): Alles (AnimationMixer, NPC-Logik, Wasser-Shader, Audio-Scheduling, Handheld-Wackeln) läuft über eine austauschbare Clock (realtime | fixed-step offline). Kein Math.random ohne Seed-RNG, kein performance.now/Date.now in Spiellogik.
3. Renderer: three/webgpu WebGPURenderer mit automatischem WebGL2-Fallback (sauber gekapselt in src/engine/renderer.ts, ausschließlich NodeMaterial/TSL – kein klassisches GLSL-ShaderMaterial; mit Fallback-Schalter auf WebGLRenderer, falls iOS Safari bei captureStream hakt).
   - Lightmaps (uv1, Intensität aus scene.json) + TSL-Normal-Rekonstruktion für statische ENV_*.
   - Lokale gebackene Umgebungs-Reflection-Probes (CubeMap/PMREM aus scene.json) für realistische Wasserflächen (Wassertrog/Brunnen) + transparenter Glanz-Wasserstrahl.
   - Dedizierter lokaler 1024x1024 Echtzeit-Sonnenschatten-Frustum (3-4 m Radius, folgt dynamisch der nächsten Dialog-Figur bzw. dem Spieler) für echte Gesichts-Selbstverschattung (Kopftuch, Augenhöhlen, Nase) und Boden-Shadowcatcher; Light-Probe (L2-SH) + Objekt-AO (occlusionTexture) auf Figuren & dynamischen Props.
   - Neutrales Tonemapping (AgX neutral), KEIN Bloom/DOF/Vignette/Grading. GLB-Loader mit Meshopt + KTX2.
4. Qualitätsstufen exakt nach Bibel §6: Start-Erkennung (detect-gpu + navigator.connection/saveData), Laufzeit-FPS-Regler (zuerst Auflösung, dann Schatten/Post), Tier-abhängige Asset-URLs aus scene.json, distanzbasiertes LOD-Management für alle 10 realistischen Personen (Helden LOD0/1, Nebenfiguren LOD0/1/2), progressives Nachladen (erst spielbar <= 15 MB, dann Upgrade). Debug-Overlay (?debug=1) mit FPS, zuverlässig gezählten Draw Calls (ohne WebGPURenderer-Zählfehler!), Tris, Tier, Backend (WebGPU/WebGL2).
5. Steuerung nach Bibel §11: Tippen/Klicken auf Boden → Navmesh-Pfad (recast-navigation aus NAV_*-Geometrie), sanfte Beschleunigung, dezenter Zielring; Kollision mit three-mesh-bvh; Gyroskop mit iOS-13+-Permission-Dialog (eigener, freundlicher Erklär-Screen), Wischen als Korrektur/Fallback, Desktop Maus-Drag + versteckt WASD. KEIN Joystick (alten entfernen). Augenhöhe 1,62 m, Handheld-Bewegung, Einstellung "Bewegung reduzieren".
6. Layout: Hochkant Vollbild-Sucher (100dvh, safe-area); Breitbild: Szene vollflächig, außerhalb des 9:16-Streifens backdrop-filter blur(12px) + leichte Entsättigung, mittig realistischer Smartphone-Rahmen (SVG) mit der gesamten UI. Lade-Screen mit Fortschritt, Fehler-Screens (kein WebGL/WebGPU, Gyro verweigert).
7. Startoverlay: "Selbst erkunden & filmen" / "Demo-Clip ansehen (22 Sek.)".
8. Tests: Vitest für Clock, RNG, Tier-Auswahl, LOD-Wechsel, Manifest-Parsing (npm run lint, npm run test, npm run build müssen direkt in AI Studio grün sein); schreibe außerdem den Playwright-Smoke-Test (390x844, 1280x720) in tests/e2e inkl. Hardware-WebGPU- UND WebGL2-Fallback-Check (Ausführung erfolgt lokal in Antigravity/OpenCode, falls der AI-Studio-Container kein Chromium hat).
Committe in kleinen Schritten mit Präfix "engine:" / "ui:" auf main. Am Ende: kurze Architektur-Doku docs/ARCHITECTURE.md (Module, Datenfluss, wie man eine neue Szene hinzufügt).
```

## 12 · Dialoge, Audio-Mix & NPC-Verhalten — Neon · AI Studio *(✅ Abgeschlossen · Integrations-Reste → `14`)*

```text
Fortsetzung der Engine-Arbeit für ostern-live.de. Lies docs/PROJEKT_BIBEL.md (§9, §11), docs/ARCHITECTURE.md, content/scenes/hof-am-brunnen/drehbuch.md sowie den Projekt-Skill .agents/skills/ostern-live-engine-and-review/SKILL.md. Arbeite nur in src/ und tests/.
1. Dialog-Runtime mit inkjs, lädt dialog.json aus scene.json; Tags speaker/audio/anim/look/emotion werden ausgewertet.
2. Interaktion: Figur ansprechbar, wenn < 3,5 m und im zentralen Sucherbereich → Button "🎙️ Ansprechen / Filmen". Antwortoptionen als dezente, Instagram-artige Auswahl-Chips im Sucher. Keine Sackgasse, jederzeit verlassbar (Weggehen beendet höflich).
3. Lippensync: <id>.lipsync.json → Viseme-Shapekeys (Bibel §5) mit weichem Überblenden (Coarticulation ~60 ms), Blinzeln zufällig (Seed-RNG), Augenbrauen nach emotion-Tag.
4. Look-At: Kopf-/Augen-Bones drehen sich weich zur Kamera bzw. zum Gesprächspartner (Grenzwinkel, Verzögerung), überlagert auf die Animation.
5. NPC-Verhalten als einfache Zustandsmaschinen: Brunnenfrauen (schöpfen/reden/lachen-Zyklus), Handwerker (hobeln, kurz aufschauen bei Nähe), Getreidefrau, Passanten auf Navmesh-Schleifen mit Ausweichen um den Spieler, Tiere (Ziege idle/umherschauen, Hühner picken/wandern). Am Trog: Botin + Mann komplett still außer Atmen/Blick – das Tempo-Kontrastprinzip muss spürbar sein.
6. Audio: PositionalAudio-Emitter aus AUDIO_*-Empties + ambient_manifest; Mixer mit Bussen (Ambient, Zonen, Dialog, UI); Fokus-Logik: Nähe + Blickrichtung heben die Gesprächszone hervor, Umgebung wird ~6 dB gedämpft; dauerhaftes Wasserplätschern am Krug. Audio-Unlock nach erster Nutzergeste (iOS).
7. Live-Untertitel (standardmäßig an, Größe einstellbar), Sprecherlabel, in beiden Layouts gut lesbar.
8. Tests: Vitest für Dialog-Flow (jede Route erreicht ein Ende ohne Sackgasse), Lipsync-Mapping, Fokus-Mixer-Logik.
Commits "engine:"/"ui:" auf main.
```

## 13 · Aufnahme, Editor, Archiv, Teilen — Neon · AI Studio *(🟡 Live-Pipeline ✅ · Offline-Ultra-HQ → `13b`)*

> [!NOTE]
> **Status (27.12.2026):** Die komplette Live-Story-Pipeline (`src/media/storyRecorder.ts`, `videoBurnIn.ts`, `storyStore.ts`, `StoryEditorModal.tsx`, `StoryArchiveModal.tsx`) mit 720×1280-Aufnahme, Poster-Thumbnail, Text/Stickern/Trimmer/Burn-In, IndexedDB-Archiv und WhatsApp-Share/Download ist bereits implementiert. **Für die Fertigstellung der ersten Demo-App reicht dieser Stand aus.** Der aufwendige Offline-Ultra-HQ-Export (WebCodecs + Mediabunny + `OfflineAudioContext`) ist sauber nach **`13b`** ausgelagert und kann nach Abnahme der Demo-Szene nachgezogen werden.

```text
Fortsetzung für ostern-live.de. Lies docs/PROJEKT_BIBEL.md (§10), docs/ARCHITECTURE.md, den Projekt-Skill .agents/skills/ostern-live-engine-and-review/SKILL.md und den bestehenden Code in src/recorder, src/editor, src/archive, src/storage (migrieren nach src/media). Arbeite nur in src/ und tests/.
1. Live-Aufnahme: Auslöser tippen = Start/Stopp, halten = Aufnahme solange gehalten, max. 20 s, Fortschrittsring. Fester 720x1280-Compositing-Canvas (auch im Breitbild), MediaRecorder (video/mp4;codecs=avc1,mp4a bevorzugt, Fallback webm), Audio über MediaStreamDestination aus dem Mixer.
2. Parallel Replay-Protokoll aufzeichnen (Bibel §10): pro Frame Kamera-Pose, Clock-Zeit, alle Dialog-/Audio-Ereignisse, NPC-Zustände/Seeds, Zoomstufe. Kompakt speichern (IndexedDB zusammen mit dem Video).
3. HQ-Export: Szene mit der Offline-Clock deterministisch neu abspielen, Ultra-Preset (1080x1920, 2x Supersampling, Schatten 4096 weich, GTAO hoch, SSR auf Wasser, 8 jitterte Subframes pro Frame akkumuliert, LOD0 + 2K-Texturen nachladen), Frames per WebCodecs VideoEncoder (H.264 High) encodieren, Audio per OfflineAudioContext aus denselben Ereignissen neu mischen (AAC über AudioEncoder, Fallback: Opus/WebM nur wenn AAC nicht verfügbar), Mux mit Mediabunny zu MP4. Fortschrittsbalken + Restzeit, abbrechbar, Hintergrund-fähig, Speicher schonend (Frame-für-Frame, kein Zwischenspeichern aller Frames). Feature-Detection mit sauberem Fallback (dann HQ = Live-Video mit eingebrannten Overlays).
4. Editor (über geloopter Vorschau): Sofortiges `poster`-Thumbnail aus dem letzten Aufnahme-Frame setzen (verhindert kurzen Schwarzbild-Flash beim Öffnen des Editors). Text-Tool "Aa" mit 3 Schriftstilen (OFL-Fonts, lokal gebündelt), frei verschieb-/skalier-/drehbar per Touch; Sticker ("08:14 Uhr", "📍 Jerusalem · Hof am Brunnen", "Alle machen einfach weiter…"); Originalton an/aus; Untertitel-Burn-in an/aus; einfacher Trimmer. Overlays werden in Live- UND HQ-Export identisch eingebrannt (gleicher Overlay-Renderer).
5. Archiv "Deine Storys" (IndexedDB via idb): Vorinstallierte Beispiel-Story (Demo) mit fehlertolerantem Fallback (falls die Demo-MP4 offline/vor dem Render noch fehlt oder keinen `video/*`-Content-Type liefert, niemals ein schwarzes `<video>` zeigen, sondern sauber auf den Live-3D-Demo-Clip verweisen und Teilen deaktivieren). Story-Player mit Fortschrittsbalken, Tap links/rechts, Halten = Pause; pro Story Buttons "HQ-Version erstellen" und "Für WhatsApp-Status speichern/teilen" (navigator.share({files}) wenn canShare, sonst Download). Speicherverbrauch anzeigen, Löschen.
6. Tests: Vitest für Replay-Serialisierung, Determinismus (zweimal offline gerendert → identische Kamera-/Zustandsfolge), Overlay-Layout (npm run lint, npm run test, npm run build in AI Studio ausführen); Playwright-E2E-Testdatei (aufnehmen → Editor → speichern → Archiv) in tests/e2e anlegen (lokale Ausführung, falls AI Studio kein Chromium hat).
Commits "media:"/"ui:" auf main.
```

## 13b · Offline-Ultra-HQ-Export & Editor-Feinschliff *(Optional / nach Fertigstellung der Demo-Szene)* — Neon · AI Studio / Antigravity

> [!NOTE]
> Dieser Prompt ergänzt die in `13` noch offenen Punkte (Offline-Ultra-HQ-Rendering via WebCodecs + Mediabunny, vollständiges Ereignis-Replay, Touch-Pinch/Rotate im Editor, Speicheranzeige im Archiv). Er blockiert **nicht** die Fertigstellung der Demo-App (`14` → `14b` → `16` → `17`).

```text
Fortsetzung für ostern-live.de (nach M5-Integration). Lies docs/PROJEKT_BIBEL.md (§6, §10), docs/ARCHITECTURE.md, src/media/storyRecorder.ts, src/media/videoBurnIn.ts, src/media/storyStore.ts, src/ui/components/StoryEditorModal.tsx, src/ui/components/StoryArchiveModal.tsx sowie .agents/skills/ostern-live-engine-and-review/SKILL.md. Arbeite nur in src/, package.json und tests/.

1. Vollständiges deterministisches Replay-Protokoll (`storyRecorder.ts`): Erweitere `RawRecordingResult` neben Kamera-Posen + RNG-Seed um Dialog-/Audio-Ereignisse, NPC-Zustände/Clips, Zoomstufe und Editor-Overlays; speichere das kompakte Replay-Protokoll gemeinsam mit dem Video in IndexedDB (`storyStore.ts`).
2. Offline-Ultra-HQ-Export (`src/media/hqExporter.ts`):
   - Installiere `mediabunny` (oder kompatiblen MP4-Muxer) und nutze `EngineClock` im `fixed-step`-Modus (1/30 s), um die Szene im Ultra-Preset (1080×1920, 30 FPS, LOD0 + 2K-Texturen, weiche Schatten, skalierbare Subframes) Frame-für-Frame ohne RAM-Peak neu zu rendern.
   - Ton per `OfflineAudioContext` aus den aufgezeichneten Ereignissen neu mischen, Video via WebCodecs `VideoEncoder` (H.264 High) + Audio via `AudioEncoder` (AAC, Fallback Opus/WebM) muxen; gleiche Overlay-/Untertitel-Burn-In-Funktion wie im Live-Export nutzen.
   - Fortschrittsbalken + Restzeit + Abbrechen-Button; saubere Feature-Detection mit Fallback (wenn WebCodecs fehlt, HQ = Live-Clip mit eingebrannten Overlays).
3. Archiv- & Editor-Feinschliff:
   - In `StoryArchiveModal.tsx`: Button „HQ-Version erstellen“ pro User-Story sowie lokale Speicherverbrauch-Anzeige (`navigator.storage.estimate()`).
   - In `StoryEditorModal.tsx`: Touch-Pinch zum Skalieren/Drehen von Text/Stickern ergänzen.
4. Tests: Vitest für Replay-Serialisierung & 2×-Offline-Determinismus + Playwright-E2E-Test (`tests/e2e/story_flow.spec.ts`: Aufnahme → Editor → Speichern → Archiv). `npm run lint`, `npm run test`, `npm run build` grün.
Commits "media:"/"ui:" + push.
```

## 14 · Integration, Demo-Clip & Demo-MP4 (M5 — Ziel: Demo-Szene spielfertig!) — Neon · Antigravity

> [!IMPORTANT]
> **Stand & aktuelle Blocker (27.12.2026):** Die alten Review-Funde aus `review_2026-12-14.md` (H1–H6, M1–M8, N1–N4) sind bereits behoben. Durch die anschließenden M2-/M3-/Audio-Meilensteine gibt es jedoch **5 konkrete, verifizierte Integrations-Blocker**, die dieser Prompt geschlossen behebt, damit die Demo-Szene komplett rund läuft:
> 1. **Testsuite aktuell rot (`2 failed / 29 passed`):** `@google/genai` fehlt in `node_modules` (`tests/studioAndPitchVideo.test.ts`), und `src/data/dialogues.ts` + `src/game/demoDirector.ts` referenzieren noch veraltete Legacy-Voice-IDs (`trough_overhear_1`, `demo_well_bg`, …) statt der 42 neuen Gemini-TTS-Stimmen (`tests/contentReferences.test.ts`).
> 2. **Ambient-404 im Live-Betrieb:** `resolveAmbientAssetPrefix()` (`src/game/soundscape.ts:76-81`) liefert `'audio/ambient/'` statt Legacy-Fallback, solange `audio/ambient/ambient_manifest.json` (`06b`) fehlt — alle 5 Ambient-/Schritt-Loops laufen sonst ins 404.
> 3. **`DemoDirector` komplett auf Legacy-Stand:** `src/game/demoDirector.ts` nutzt alte Hof-Koordinaten, fehlende `demo_*`-Voice-IDs (Demo-Clip ist aktuell stumm!) und veraltete Untertitel („Drei Schekel“); `public/scenes/hof-am-brunnen/demo_timeline.json` und `pipeline/render_demo.mjs` fehlen noch (`scripts/render_demo_clip.mjs` ist veraltet).
> 4. **`DEC-017` Obergemach-Feinschliff:** `appController.ts:771` spielt beim Hereineilen der Botin `'Talk_Urgent'` statt eines Lauf-/Geh-Clips ab; `DemoEndOverlay.tsx` sagt noch „Selbst im Hof erkunden“ statt Obergemach; `RootApp.tsx` blendet oben rechts noch den „Projektfilm“-Button über dem Sucher ein.
> 5. **Vorbedingung:** Etwaige uncommittete lokale Änderungen aus `M2-Vegetation` & `M2-Tiere` müssen vorher sauber committed sein; zudem sollte vor dem finalen MP4-Render mit dem Projektleiter geklärt sein, ob (a) der 22-s-Demo-Clip am Aliyah-Fenster startet oder als direkter Hof-One-Take über `CAM_Demo_*` fährt und (b) die Texte in `StartOverlay.tsx` / `dialog.ink` beim Ostermorgen bleiben (gegenüber dem optischen Umbau `M2-vor-dem-fest`).

```text
Projekt ostern-live.de (g:\0_Claude\261127_Oster-App-Vorstellung). Lies docs/PROJEKT_BIBEL.md, docs/DECISIONS.md (insb. DEC-016, DEC-017, DEC-018), docs/ARCHITECTURE.md, docs/gates/M3/README.md, content/scenes/hof-am-brunnen/demo_timeline.md, public/scenes/hof-am-brunnen/scene.json sowie die Projekt-Skills .agents/skills/ostern-live-pipeline-guard/SKILL.md, .agents/skills/ostern-live-engine-and-review/SKILL.md und .agents/skills/visual-3d-gate-audit/SKILL.md. git pull --rebase. Meilenstein M5 "Demo-Integration & Demo-MP4".

1. Blocker & Test-Suite grün machen:
   - Prüfe `git status` (stelle sicher, dass keine uncommitteten 3D-WIP-Dateien überschrieben werden) und führe ggf. `npm install` aus, damit `@google/genai` in `node_modules` liegt (`tests/studioAndPitchVideo.test.ts` grün).
   - Aktualisiere `src/data/dialogues.ts` (Fallback-Daten & `INTERACTIVE_NPCS`/`OVERHEAR_ZONES`) vollständig auf die 42 kanonischen Gemini-TTS-Audio-IDs aus `public/scenes/hof-am-brunnen/audio/voices/voices_manifest.json` (`messenger_overhear_01`, `well1_overhear_01`, `messenger_react_01`, usw.) — damit `tests/contentReferences.test.ts` 100 % grün ist.
   - **Ambient-Absicherung (`src/game/soundscape.ts`):** Falls Prompt `06b` bereits `audio/ambient/ambient_manifest.json` geliefert hat, verifiziere alle Loops (inkl. `water_spill_loop` ungeduckt). Falls `manifest.audio.ambient` noch fehlt, korrigiere `resolveAmbientAssetPrefix()` so, dass bei fehlendem `manifest.audio.ambient` sauber auf `legacy/audio/ambient/` zurückgefallen wird (0× 404 im Browser-Netzwerk-Tab!).
   - Prüfe `node pipeline/validate_scene.mjs --strict` (0 Warnungen) und alle 10 M3-Figuren + 8 Tier-Loops + neue Mocap-Clips aus Prompt `10` beim Laden aller Tiers (`low`, `medium`, `high`). Fehlende/abweichende Node- oder Clip-Namen in `docs/reviews/integration_M5.md` melden statt 3D-Assets eigenmächtig umzubauen.

2. `DEC-017` Obergemach-Spielerlebnis & UI-Feinschliff:
   - In `src/engine/appController.ts`: Nutze beim automatischen Fenster-Trigger (`messenger_arriving`) einen echten Lauf-/Geh-Clip (`Messenger_Rush_In` bzw. `Passerby_Walk` als Fallback) und erst nach Ankunft am Trog `Messenger_Talk_Urgent_01`.
   - Prüfe Interaktion & Texte für das Obergemach (`DEC-017`): `StartOverlay.tsx`, `DemoEndOverlay.tsx` („Selbst im Hof erkunden“ → passend zum Obergemach/Fensterblick formulieren) und prüfe in `RootApp.tsx`, ob der schwebende „Projektfilm“-Button oben rechts in der Demo-App per Dev-Flag oder diskret im Menü statt über dem Sucher-UI platziert wird.
   - Miss die Echtzeit-Draw-Calls am Aliyah-Hauptfenster mit allen 10 Figuren in der echten App (Gate M3 meldete im un-gebatchten Spike-Viewer 205–240 bei Totale; prüfe, wie `CharacterLodManager` + Frustum-Culling in der echten Engine abschneiden und optimiere bei Bedarf die LOD-Distanzen für `medium`).

3. Moderne 22-s-Demo-Choreografie (`demo_timeline.json` + `DemoDirector`):
   - Erstelle `public/scenes/hof-am-brunnen/demo_timeline.json` auf Basis von `content/scenes/hof-am-brunnen/demo_timeline.md` und baue `src/game/demoDirector.ts` vollständig datengetrieben um:
     - Nutzt echte Szenen-Marker (`CAM_Demo_Start`, `CAM_Demo_Well`, `CAM_Demo_Carpenter`, `CAM_Demo_Trough`, `CAM_Demo_Messenger`, `CAM_Demo_Pitcher`, `CAM_Demo_Listener` — bzw. optionalen Auftakt ab `CAM_Interior_Window_Main`, falls vom Projektleiter gewünscht) sowie `POI_*` aus dem geladenen GLB statt harter Koordinaten.
     - Spielt die **5 echten Gemini-TTS-Audio-IDs** (`well1_overhear_01`, `carpenter_overhear_01`, `messenger_react_01`, `messenger_overhear_01`, `listener_reply_01`) inkl. echtem Rhubarb-Lippensync (`*.lipsync.json`), korrekten Text-Untertiteln („Zwei Münzen mehr für ein Maß Gerste!“ usw.), Stickern (`08:14 Uhr`, `Jerusalem · Hof am Brunnen`, `Alle machen einfach weiter…`) und der Endtafel („Die Welt dreht sich weiter. Für manche steht sie still. · ostern-live.de“).
     - Rein `EngineClock`-getrieben (0 `performance.now()`, 0 `Math.random()`), organisches Handheld-Atmen, Endbildschirm mit „Nochmal ansehen“, „Als WhatsApp-Status speichern“, „Selbst erkunden“.

4. Neuer Demo-MP4-Exporter (`pipeline/render_demo.mjs` ersetzt das alte `scripts/render_demo_clip.mjs`):
   - Startet die App per Playwright (`channel: "chrome"`, Hardware-WebGPU aktiv, Fallback WebGL2) im deterministischen `fixed-step`-Capture-Modus (`?captureDemo=1`), rendert 660 Frames (`22 s × 30 fps`) in `1080×1920` (High/Ultra-Einstellung) mit echtem Rhubarb-Lippensync und mischt die echten 5 Gemini-TTS-Stimmen + aktiven Ambient-Loops via FFmpeg zu:
     - `exports/ostern-live-demo-9x16.mp4` (`1080×1920`, 30 fps, H.264 High `yuv420p`, AAC 48 kHz, `-14 LUFS`, `+faststart`, nicht in Git).
     - Kompakte Web-Kopie (`720×1280`, `-preset medium -crf 23 -maxrate 2500k -bufsize 5000k`, strikt `< 25.000.000` Bytes dezimal) unter `public/scenes/hof-am-brunnen/demo/ostern-live-demo-9x16.mp4`.
   - Aktualisiere `public/scenes/hof-am-brunnen/scene.json` (`demo`), `src/media/storyStore.ts` (`PREINSTALLED_DEMO_STORY.preinstalledUrl`) und `package.json` (`render:demo` → `node pipeline/render_demo.mjs`).

5. Verifikation & Gate M5 (`docs/gates/M5/`):
   - `ffprobe` (Codec, 1080×1920 / 720×1280, Dauer `22,0 s ± 0,3 s`, 30 fps, Audio-Sync an 3 Stellen prüfen) + 6 Kontaktbilder aus der MP4 nach `docs/gates/M5/`.
   - **Low-FPS / 4× CPU-Throttle-Sync-Check** des Live-In-App-Demo-Clips: muss in realen `22 s ± 0,5 s` durchlaufen und synchron zu den 5 Stimmen bleiben.
   - Playwright-Verifikation (`390×844` & `1280×720`, Hardware-WebGPU `isFallbackAdapter: false` + `?renderer=webgl`-Fallback, `0` Console-/Network-404-Errors): Startoverlay, Obergemach-Bewegung, automatischer Fenster-Trigger + Hofszene + Live-Untertitel, 22-s-Live-Demo, Live-Aufnahme → Editor → Speichern → Archiv. Screenshots + Performance-Trace (FPS, Draw Calls, Tris) nach `docs/gates/M5/` (vor Commit alle Bilder visuell prüfen!).
   - `npm run lint`, `npm run test`, `npm run build`, `node pipeline/validate_scene.mjs --strict` und 25-MB-Dezimal-Guard alle 100 % grün.

Commit (`engine:`, `pipeline:`, `content:`) + push. Bericht mit Kontaktbildern, Messwerten und priorisierten Restpunkten.
```

## 14b · Gameplay-Video-Audit & Regie-Polish (M5.5) — Neon · AI Studio / Antigravity

```text
Projekt ostern-live.de, Meilenstein M5.5 (verbindliches visuelles & spielerisches Regie-Gate vor Abschluss-QA Prompt 17). Lies docs/PROJEKT_BIBEL.md (§1, §9, §11), docs/DECISIONS.md (DEC-017, DEC-018), docs/ARCHITECTURE.md, den M5-Bericht in docs/gates/M5/ sowie die Projekt-Skills .agents/skills/ostern-live-pipeline-guard/SKILL.md, .agents/skills/visual-3d-gate-audit/SKILL.md und .agents/skills/ostern-live-engine-and-review/SKILL.md. git pull --rebase.

Ziel: Die vollständig integrierte finale Demo-Szene (`hof-am-brunnen`: 1.-Jh.-Obergemach *Aliyah* + Hof mit 10 animierten M3-Figuren, 8 Tiergruppen & realistischer Vegetation) über echte Gameplay-Videos und Nahaufnahmen wie ein Regisseur prüfen und letzte Übergangs-, Framing-, Audio- und UI-Mängel beheben.

1. Systematische Screenshot-Serie (390×844 Mobil-Hochkant UND 1280×720 Breitbild, Hardware-WebGPU `isFallbackAdapter: false`) nach `docs/gates/M5.5/`:
   - Start-Overlay über dem Obergemach (Lesbarkeit der Karte, gerätespezifische Steuerungshinweise Desktop vs. Touch, keine verdeckenden Dev-Buttons).
   - Obergemach-Innenraum (Esstisch, `08:14`-Morgenlicht, Dachleiter, *Keli Even*) + Blick durch das Zwillings-Rundbogenfenster (`POI_Window_Main`) und Westfenster (`POI_Window_West`) auf alle 4 Hofzonen, 10 Figuren, Tiere & 30-n.-Chr.-Tempelberg-Panorama.
   - `2×`-Zoom-Nahaufnahme vom Fenster auf Wassertrog (`NPC_Messenger` + `NPC_Listener` + `PROP_SpilledPitcher`), Brunnengruppe, Tekton-Werkbank und Getreide-Ecke (Prüfung auf Gesichts-Realismus, Blickrichtung, Fuß-Erdung, kein Ärmel-/Rock-Clipping, keine dunklen Alt-Bodenflecken aus `lm_ground_hero`).
   - Aktive Live-Untertitel, Einstellungen, Story-Editor (ohne Schwarzbild-Flash) und Story-Archiv (inkl. neuer Demo-MP4).
2. Zwei vollständige Gameplay-Videos per Playwright aufzeichnen und Sekunde für Sekunde visuell auswerten:
   - **Video A (Obergemach-Walkthrough ~45–60 s):** Start → Umsehen im Obergemach (Hofgeräusche angenehm gedämpft) → zum Zwillingsbogenfenster gehen (Kollisionsstopp sauber an der Fensterbank, kein Durchclippen in den Hof) → automatischer Fenster-Blick-Trigger (`NPC_Messenger` eilt flüssig zum Trog, `overhear_WaterTrough` + Live-Untertitel + Rhubarb-Lippensync) → Blickschwenk zu Brunnen / Werkbank / Westfenster (akustischer Fokus & Untertitel wechseln sauber ohne Klebenbleiben) → 8 s Live-Aufnahme (Zoom bedienbar, Aufnahme-Ring sauber) → Editor (sofortiges Poster-Thumbnail, Text/Sticker/Trimmer) → Speichern → Archiv.
   - **Video B (Live-Demo-Clip komplett 22 s):** Start → Demo-Button → alle 3 Akte (Brunnen `well1_overhear_01` → Werkbank `carpenter_overhear_01` → Trog `messenger_react_01` / `messenger_overhear_01` → Krug & Mann `listener_reply_01` + Endtafel) in realen `22 s ± 0,5 s`, Fortschrittsbalken, Überspringen-Button, sauberer Übergang in den Demo-Endscreen.
3. Defekt-Triage & Polish-Schleife (max. 2 Runden):
   - Engine-/UI-/Kamera-/Audio-/Timing-Mängel direkt in `src/` und `tests/` beheben und mit neuem Video + Screenshots gegenprüfen.
   - Etwaige verbliebene 3D-Asset-, Lightmap- (z. B. alte Bodenflecken in `lm_ground_hero`) oder Mocap-Mängel klar priorisiert in `docs/reviews/audit_M5.5.md` für Carbon dokumentieren (keine provisorischen Code-Hacks gegen defekte Meshes).
4. Verifikation: `npm run lint`, `npm run test`, `npm run build`, `node pipeline/validate_scene.mjs --strict` grün; alle Video-Clips strikt `< 25.000.000` Bytes dezimal (oder außerhalb Git); Abschlussbericht mit Vorher/Nachher-Vergleich in `docs/gates/M5.5/README.md` (nur relative Links!).
Commit "polish:"/"docs:" + push.
```

## 15 · Review & Tests (nach jedem größeren Push) — DeepSeek v4.1 Flash · OpenCode

```text
Du bist Code-Reviewer und Test-Engineer für ostern-live.de (Repo im aktuellen Ordner). Führe git pull --rebase aus. Lies docs/PROJEKT_BIBEL.md, docs/DECISIONS.md (insb. DEC-016..018), docs/ARCHITECTURE.md sowie die Projekt-Skills .agents/skills/ostern-live-pipeline-guard/SKILL.md und .agents/skills/ostern-live-engine-and-review/SKILL.md.
Prüfe alle Commits seit dem letzten Review (`reviewed/2026-12-14` bzw. ab Commit `5dc330f` inkl. Aliyah-Innenraum/`WindowObservationDirector`, 42 Voices, M3-Charaktere, M2-Vegetation/Tiere und M5-Integration):
1. Verstöße gegen die Bibel: verbotene Effekte (Bloom, DOF, Vignette, Grading, Nebel), Joystick-Reste, `Math.random`/`performance.now` in 3D-Spiellogik (bricht Determinismus), Asset-Pfade außerhalb von `scene.json`, falsche Node-/Clip-/Audio-Namen, API-Keys oder Secrets im Code, Dateien `>= 25.000.000` Bytes dezimal, verirrte `node:test`-Dateien in `src/`, fehlende `DECISIONS.md`-/`CREDITS.md`-Einträge.
2. Codequalität: TypeScript-Fehler, Memory-Leaks (nicht disposed Geometrien/Texturen/AudioNodes, Event-Listener, `WindowObservation`/Animal-Timer), unbehandelte Promise-Fehler, iOS-Safari-Fallstricke (Audio-Unlock, DeviceOrientation-Permission, MediaRecorder-MIME), Barrierefreiheit (Untertitel, Bewegung reduzieren).
3. Führe `npm run lint`, `npm run test`, `npm run build` und `node pipeline/validate_scene.mjs --strict` aus.
4. Schreibe fehlende Vitest-Tests für neue Logik (nur in `tests/**` — z. B. `DemoDirector` mit `demo_timeline.json`, `WindowObservationDirector`-Kantenfälle, Tier-Verhaltens-FSMs, Ambient-Fallback), KEINE Änderungen an `src/`.
5. Ergebnis als `docs/reviews/review_<YYYY-MM-DD>.md`: Tabelle (Datei:Zeile, Schweregrad hoch/mittel/niedrig, Problem, konkreter Fix-Vorschlag). Hohe Funde zuerst.
Commit nur `tests/**` und `docs/reviews/**` mit Präfix "review:", setze den Tag `reviewed/<YYYY-MM-DD>`, push.
```

## 16 · Deploy, PWA-Präsentationsmodus & Recht (M6) — Hydrogen · Antigravity

```text
Projekt ostern-live.de. Lies docs/PROJEKT_BIBEL.md (§2 Hosting), docs/ARCHITECTURE.md, src/ui/RootApp.tsx sowie die Projekt-Skills .agents/skills/ostern-live-pipeline-guard/SKILL.md und .agents/skills/ostern-live-engine-and-review/SKILL.md (Dev-Studio-Endpunkte `/api/studio/*` sind bereits über `import.meta.env.DEV` ausgeblendet — gegenprüfen, dass im statischen Build keine `/api/studio`-Aufrufe aktiv sind). git pull --rebase. Meilenstein M6.
1. PWA mit `vite-plugin-pwa`: Manifest (Name `ostern-live.de`, Icons, `display: standalone`, `orientation: portrait`), Service-Worker mit Precache für App-Shell; Szenen-Assets (`env_*.glb`, `chars/*.glb`, `lightmaps/`, `audio/`) per Runtime-Cache. „Präsentationsmodus“ (Schalter im `SettingsDrawer` + URL `?praesentation=1`): lädt ALLE benötigten Assets der High-Stufe (inkl. Demo-MP4) vorab mit Fortschrittsanzeige in den Cache und meldet „Bereit – funktioniert jetzt offline“.
2. Cloudflare: Anleitung + Skripte für Cloudflare Pages (App) und R2 (große Assets unter `assets.ostern-live.de`, CORS, Cache-Header `immutable` mit Hash-Dateinamen). `wrangler.toml`/Konfiguration ins Repo; Logins/Tokens führt der Projektleiter selbst aus – klare Schritt-für-Schritt-Anleitung in `docs/DEPLOY.md`. Cloudflare Web Analytics (cookielos) einbinden.
3. Recht: Seiten/Modals „Impressum“, „Datenschutz“, „Credits“ direkt in der App erreichbar (Impressum/Datenschutz als saubere Vorlagen mit klar markierten Platzhaltern; Credits automatisch aus `docs/CREDITS.md` generiert). Transparenter Hinweis: keine Cookies, Storys bleiben rein lokal in IndexedDB, Einsatz von Gemini TTS / Veo / Open-Source-Assets offen ausgewiesen.
4. Routing & Landingpage: Sauberes Routing für Demo-Präsentation und spätere Szenen — kleine Landingpage (`/`) mit neuer 22-s-Teaser-MP4, „Demo starten“-Button und Unterstützer-Kontakt; die interaktive App unter `/hof-am-brunnen` (sowie erweiterbar `/<sceneId>`). Dev-only `VideoShowcasePage`/`FilmStudioDrawer` bleibt unter `?view=film` erhalten, stört aber nicht mehr als schwebender Button über dem Sucher.
5. Lighthouse-Lauf (mobile) und Bericht in `docs/gates/M6/README.md`.
Commit "pipeline:"/"ui:" + push.
```

## 17 · Abschluss-QA auf echten Geräten (M6) — Neon · Antigravity

```text
Projekt ostern-live.de, Meilenstein M6 (Finaler Abnahme-Check der Demo-App vor Präsentation). Lies docs/PROJEKT_BIBEL.md (§6, §12), docs/DECISIONS.md (DEC-017, DEC-018), alle Berichte in docs/reviews/ und docs/gates/ sowie die Projekt-Skills .agents/skills/ostern-live-pipeline-guard/SKILL.md und .agents/skills/ostern-live-engine-and-review/SKILL.md. git pull --rebase.
1. Starte den Dev-Server mit lokalem HTTPS (`@vitejs/plugin-basic-ssl`, `--host`, Port 3000) und gib dem Projektleiter die lokale WLAN-URL + kurze Anleitung für Chrome Remote Debugging (Android) und Safari Web Inspector (iPhone).
2. Erstelle `docs/gates/M6/geraete_checkliste.md`: pro Gerät (Mittelklasse-Android, iPhone ≥ 12, Desktop) alle Prüfpunkte: Ladezeit bis spielbar (`<= 15 MB`), FPS & Draw Calls je Tier, Gyro-Permission + Wisch-Fallback, Tippen-zum-Gehen im Obergemach (sauberer Stopp an der Fensterbank), automatischer Fenster-Blick-Trigger + Ankunft der Botin + Rhubarb-Lippensync, akustischer Fokus-Wechsel + Ambient-Loops ohne 404, Untertitel-Größen, 22-s-Live-Demo & Demo-MP4, Live-Aufnahme → Editor → Archiv → WhatsApp-Teilen, Breitbild-Smartphone-Rahmen, Offline-Präsentationsmodus (`?praesentation=1`), Impressum/Datenschutz/Credits.
3. Werte die vom Projektleiter gemeldeten Ergebnisse/Remote-Traces aus, behebe kleine Fehler direkt in `src/` und dokumentiere ggf. größere Nacharbeiten priorisiert in `docs/reviews/qa_M6.md`.
4. Finale Messwerte (Download-Größen je Tier, FPS, VRAM, Draw Calls) gegen Bibel §6 prüfen, finale 22-s-Demo-MP4 (`exports/ostern-live-demo-9x16.mp4`) gegenprüfen.
5. Übergabe-Übersicht in `README.md` aktualisieren: Startbefehl fürs Handy, Ort der Demo-MP4, wie Stimmen durch echte Sprecher ersetzt werden (Datei + `npm run lipsync`), wie Ambient-Loops aktualisiert werden (`npm run ambient:build`), und wie eine zweite Oster-Szene angelegt wird.
Commit + push.
```
