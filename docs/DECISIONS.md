# ostern-live.de – Entscheidungslog (ADR / Decisions)

> Verbindliche Architektur-, Design- und Prozessentscheidungen gemäß `docs/PROJEKT_BIBEL.md`.
> Abweichungen von der Bibel müssen hier als neuer Eintrag (Status: `Vorschlag`) dokumentiert und vom Projektleiter freigegeben werden.

---

## DEC-001: Dokumentarischer Alltagsrealismus statt „Kino-Look“
- **Datum:** 02.12.2026
- **Status:** Freigegeben (Bibel §1)
- **Entscheidung:** Ego-Perspektive wie eine Smartphone-Story („Instagram-Story-Cam“). Helles, neutrales Frühlingstageslicht (~5600 K), hohe Schärfentiefe, staubige Oberflächen, ablenkende Alltagsfülle. **Verboten:** God Rays, Kunstnebel, Bloom, Bokeh/DOF, Color Grading/LUT, Vignetten, pathetische Musik, Low-Poly-/Comic-Stil.
- **Begründung:** Glaubwürdigkeit der Begegnung entsteht durch Kontrast in Verhalten und Tempo (lebendiger Hof vs. zwei stille Menschen am Trog), nicht durch filmische Effekte.

## DEC-002: Engine- & UI-Architektur (Three.js WebGPURenderer + React 19 DOM-UI)
- **Datum:** 02.12.2026
- **Status:** Freigegeben (Bibel §2)
- **Entscheidung:** Build mit Vite + TypeScript (`strict`). 3D-Loop bleibt Vanilla-TypeScript mit `WebGPURenderer` (automatischer WebGL2-Fallback, TSL/`NodeMaterial`, kein GLSL-`ShaderMaterial`, kein `react-three-fiber`). React 19 + Zustand ausschließlich für DOM-UI (Sucher, Dialoge, Editor, Archiv, Menüs).
- **Hinweis M0/M1:** `captureStream` / 2D-Canvas-Copy mit `WebGPURenderer` auf iOS Safari explizit prüfen; gekapselter `WebGLRenderer`-Fallback bleibt vorgesehen.

## DEC-003: Multi-Szenen-Paketformat (`scene.json`)
- **Datum:** 02.12.2026
- **Status:** Freigegeben (Bibel §4)
- **Entscheidung:** Jede Szene liegt eigenständig unter `public/scenes/<sceneId>/` und wird ausschließlich über `scene.json` beschrieben (`src/engine/sceneManifest.ts`, Schema in `public/scenes/scene.schema.json`). Gemeinsame Assets liegen unter `public/shared/`.
- **Begründung:** Ermöglicht parallele Arbeit mehrerer Agenten und spätere Erweiterung um weitere Oster-Szenen ohne Engine-Umbau.

## DEC-004: Asset- & Textur-Pipeline (Meshopt + KTX2 + Cycles Lightmaps)
- **Datum:** 02.12.2026
- **Status:** Freigegeben (Bibel §2, §6, §7)
- **Entscheidung:** Ablösung von Draco/WebP durch glTF 2.0 + **Meshopt** + **KTX2** (UASTC für Normal-/Occlusion-/Roughness-/Lightmaps, ETC1S für Albedo/BaseColor) + `EXT_mesh_gpu_instancing`. Statisches Umgebungslicht wird in Blender Cycles auf `UV1` gebacken; Echtzeit-Sonnenschatten nur für Figuren/bewegte Objekte. Drei Laufzeit-Qualitätsstufen (`low` 512 / `medium` 1K / `high` 2K) plus Offline-Preset `ultra` für HQ-Videoexport.
- **Begründung:** Kleinste Downloads (≤ 15 MB bis spielbar) und geringer GPU-Texturspeicher (≤ 180 MB Medium) auf Mittelklasse-Smartphones.

## DEC-005: Figuren-Pipeline (MPFB2 in Blender 5.3)
- **Datum:** 02.12.2026
- **Status:** Abgelöst durch **DEC-012** (03.12.2026)
- **Entscheidung:** Ursprünglicher Ansatz über reine MPFB2-Standard-Meshes. Im M0-Look-Spike zeigte sich, dass MPFB2 im Close-up (< 1,2 m) durch Full-Body-UV (~420 px Gesicht), grobe Augen-/Lid-Topologie und fehlende Selbstverschattung unter Konzeptbild-Niveau bleibt.

## DEC-006: Dialoge, Stimmen & Lippensync (Ink + Gemini TTS + Rhubarb)
- **Datum:** 02.12.2026
- **Status:** Freigegeben (Bibel §2, §9)
- **Entscheidung:** Dialoge werden in **Ink** (`content/scenes/<sceneId>/dialog.ink`) gepflegt und zu `dialog.json` kompiliert. Stimmen entstehen per Gemini TTS und sind über identische Audio-IDs 1:1 durch Studio-Sprecher ersetzbar. Lippensync erfolgt lokal und sprachunabhängig mit **Rhubarb Lip Sync** (`-r phonetic`).

## DEC-007: Video-Aufnahme & Offline-HQ-Export
- **Datum:** 02.12.2026
- **Status:** Freigegeben (Bibel §10)
- **Entscheidung:** Live-Aufnahme über 720×1280-Compositing-Canvas + `MediaRecorder` (max. 20 s) bei gleichzeitigem deterministischem Replay-Protokoll. HQ-Export rendert die Szene offline Frame für Frame im Ultra-Preset (1080×1920, 30 FPS) mit `OfflineAudioContext` und encodiert via WebCodecs `VideoEncoder` + Mediabunny zu MP4 (H.264/AAC). Lokale Speicherung ausschließlich privat in IndexedDB (`idb`).

## DEC-008: Steuerung ohne Joystick
- **Datum:** 02.12.2026
- **Status:** Freigegeben (Bibel §11)
- **Entscheidung:** Tippen/Klicken auf den Boden für Navmesh-Pfadfindung (`recast-navigation`), Umschauen per Gyroskop (mit sauberem iOS-Permission-Flow) bzw. Wisch-Geste / Maus-Drag. Kein virtueller Joystick. WASD nur als versteckter Desktop-Fallback.

## DEC-009: Hosting & Datenschutz (Cloudflare Pages + R2)
- **Datum:** 02.12.2026
- **Status:** Freigegeben (Bibel §2)
- **Entscheidung:** Statisches Hosting über Cloudflare Pages, große 3D-/Audio-Assets über Cloudflare R2, Reichweitenmessung über cookielose Cloudflare Web Analytics. Keine User-Accounts, kein eigenes Backend, Nutzer-Videos verlassen das Gerät nur auf explizite Share-Aktion.

## DEC-010: Speicherplatz-Regel am Arbeitsrechner (Laufwerk `G:`)
- **Datum:** 02.12.2026
- **Status:** Freigegeben (Bibel §3)
- **Entscheidung:** Da Laufwerk `C:` nur ~5–9 GB freien Speicher hat, liegen alle großen Tool-Daten, Caches und temporären Verzeichnisse zwingend auf Laufwerk `G:` (`G:\tools\`, `G:\tools\mpfb2_data`, `G:\tmp\blender`, `G:\tmp\npm-cache`).

## DEC-011: M0 Legacy-Bridge (`legacy/` + `scene.json`)
- **Datum:** 02.12.2026
- **Status:** Freigegeben (Meilenstein M0)
- **Entscheidung:** Bestehende Prototyp-Assets (`innenhof.glb`, `courtyard_ao.jpg`, Legacy-Audio, Legacy-Demo-MP4) werden nach `public/scenes/hof-am-brunnen/legacy/` und `public/shared/hdri/` verschoben, während `src/` zunächst nur Pfadanpassungen erhält. `public/scenes/hof-am-brunnen/scene.json` trägt `"legacy": true`, bis M1/M2 neue Bibel-§5-konforme Assets liefern.

## DEC-012: Einheitliche realistische Charakter-Pipeline für alle 10 Personen (löst DEC-005 ab)
- **Datum:** 03.12.2026
- **Status:** Freigegeben (Bibel §6, §8)
- **Entscheidung:**
  1. **Alle 10 Personen** (Helden **und** Nebenfiguren/Passanten) erhalten denselben realistischen Qualitätsstandard und teilen sich **ein einheitliches Skelett** (kein Stilbruch zwischen Helden und Nebenfiguren). Budgetsteuerung erfolgt über LODs (`Helden LOD0 ≤ 32k / LOD1 ≤ 12k`, `Nebenfiguren LOD0 ≤ 20k / LOD1 ≤ 10k / LOD2 ≤ 3k`) und Textur-Tiers (`2K` Heldenkopf / `1K` Nebenfiguren-Kopf + geteilte Kleidungs-Atlanten).
  2. **Standardweg (Option A, 0 € & GitHub-kompatibel – Nachweis im M0.5-Spike):** Topologie-identisches **CC0-Master-Kopf- & Körper-Template** (*Blender Studio Human Base Meshes CC0* oder geprüfter *Sketchfab CC-BY*-Kopfscan) mit eigener **1:1-Kopf-UV-Insel**, ausmodellierter Lidkante/Karunkel, oberer Lid-Occlusion-Karte, abgedunkeltem Mundraum, sichtbarem Haaransatz/Innenhaube und mehrlagiger Cloth-Sim-Kleidung mit grober Webstruktur-PBR. Optionaler kostenloser 3D-Formtransfer aus Open-Weights-KI (*Hunyuan3D 2.1* / *TRELLIS*) anhand der 30 Referenzfotos (`docs/art/refs/characters/`) auf das topologie-identische Master-Mesh, sodass alle 16 Rhubarb-/ARKit-Shapekeys automatisch für alle 10 Figuren funktionieren.
  3. **Fallback (Option B – nur falls Gate M0.5 im Close-up < 1,2 m nicht überzeugt):** Reallusion Character Creator 4/5 + Headshot (1-Monats-Abo) für alle 10 Basis-Figuren + Blender-Cloth-Sim. **Zwingende Lizenzauflage für Option B:** Proprietäre CC-GLBs dürfen **niemals** in ein öffentliches GitHub-Repository (`.gitignore`), sondern ausschließlich lokal/privat gesichert und optimiert über Cloudflare R2 ausgeliefert werden.
  4. **Ausdrückliche Ausschlüsse (Lizenz- & EULA-Schutz):** Keine Non-Commercial-Assets (*3DScanStore Free*, *FLAME-2020/MICA/HRN mit InsightFace-NC*, *Meshy/Tripo Free Tier*) und **keine MetaHuman-GLBs in einem öffentlichen GitHub-Repo** (Epic-EULA verbietet öffentliches Hosting von MetaHuman-Assets).
- **Begründung:** Verhindert Uncanny-Valley-Stilbrüche im Hof, hält das Medium-Budget (`≤ 300k` Tris, `≤ 180 MB` VRAM) ein, schützt das Projekt rechtssicher vor EULA-/NC-Fallen und prüft die 0-€-Open-Pipeline risikofrei an einer einzelnen Figur im M0.5-Spike.

## DEC-013: M0.5-Korrektur-Spike & Nachbesserungen zum Konzeptbild-Niveau
- **Datum:** 03.12.2026
- **Status:** Freigegeben (Voraussetzung für M2 & M3)
- **Entscheidung:** Vor dem Ausbau des vollen 18×24-m-Hofs (Prompt 07) und aller 10 Personen (Prompts 08/09) wird ein fokussierter **M0.5-Korrektur-Spike (Prompt 02b)** eingeschoben, der alle im M0-Audit festgestellten Lücken auf dem 6×6-m-Ausschnitt schließt:
  - Unregelmäßigeres Kalkstein-Mauerwerk mit fließenden Lehmputz-Übergängen (`#AE9E8B`) und lesbarem Türinnenraum.
  - Lokale gebackene Umgebungs-Reflection-Probe am Wassertrog + glänzend-transparenter Wasserstrahl + Spritzwasser-/Laufspur-Nässe.
  - Gebackene Objekt-AO (`occlusionTexture`) auf allen beweglichen `PROP_*`-Objekten, warmes geflochtenes Stroh mit ausgefransten Korbrändern und organischer Kleinkram (Strohhalme, Holzspäne, Staubübergänge).
  - Komplette realistische Master-Figur (`NPC_Messenger`) nach `DEC-012` inkl. dediziertem `1024×1024` 3–4-m-Gesichts-Schatten-Frustum in TSL.
  - Behebung der M0-Mess- & Pipeline-Lücken: echter Hardware-WebGPU-Prüflauf (nicht nur `WebGL2-Fallback`), korrekter DrawCall-Zähler, verifizierte `mediaRecorderBytes > 0` in jedem Viewport-Lauf, `metallicRoughnessTexture` auf UASTC in `pipeline/optimize_assets.mjs` sowie Git-Vollständigkeit aller Spike-Tiers (`env_low/med/high.glb`).
- **Begründung:** Beweist Konzeptbild-Parität für Architektur, Wasser, Props, realistische Figuren und echtes WebGPU an einem kleinen Ausschnitt, bevor der Aufwand mit 18×24 m und 10 Figuren multipliziert wird. Engine-Refactor (Prompt 11), Stimmen (Prompt 06) und Veo-Mocap (Prompt 05) laufen währenddessen ohne Zeitverlust parallel weiter.

## DEC-014: 100 % Open-Source-Figurenpipeline (2026 SOTA, streicht Option B / CC4 & EU-gesperrtes Hunyuan3D)
- **Datum:** 05.12.2026
- **Status:** Freigegeben (Projektentscheidung: 100 % Open-Source & GitHub-kompatibel; ergänzt/präzisiert `DEC-012`)
- **Kontext:** In Gate M0.5 zeigte sich, dass rein prozedurales Sculpting/Texturieren auf CC0-Basis im Nahbereich `< 1,2 m` noch zu glatt wirkt. Gleichzeitig soll das gesamte Projekt strikt **100 % Open-Source (OSI-kompatibel / CC0, 0 €)** bleiben — kein proprietäres CC4-Abo (Option B gestrichen). Eine aktuelle Lizenz- und Stand-der-Technik-Prüfung (2025/2026) ergab zudem, dass **Tencent Hunyuan3D 2.x/3.x** unter der *Tencent Hunyuan Community License* **ausdrücklich nicht in der EU, UK und Südkorea genutzt werden darf** und daher für `ostern-live.de` ausscheidet.
- **Entscheidung:** Alle 10 Figuren (M3, Prompts `08`/`09`) werden durchgängig mit einer **100 % offenen, EU- & kommerziell zulässigen 2026-Open-Source-Pipeline** gebaut:
  1. **Hochauflösende 3D-Kopf- & Gewand-Vorlagen via `Microsoft TRELLIS.2-4B` (MIT-Lizenz):** Erzeugt per `O-Voxel` aus den Referenzbildern (`docs/art/refs/characters/`) anatomisch reife 3D-Kopf- & Faltenwurf-Sculpts inkl. nativer PBR-Kanäle (`BaseColor`, `Roughness`, `Metallic`, `Opacity`) — nutzbar über den kostenlosen offiziellen Hugging Face Space (`huggingface.co/spaces/microsoft/TRELLIS.2`) oder Cloud-GPU (kein 24-GB-VRAM-Zwang auf der lokalen GTX 1070). Ergänzend für feine Geometrie-Details/Props: `Hi3DGen` / `Direct3D-S2` (beide **MIT**).
  2. **PBR-Delighting (Apache 2.0 / MIT):** Vor dem Material-Export werden etwaige gebackene Studio-Schatten/Glanzlichter mit **`Marigold V2` / `Lotus`** (Apache 2.0) bzw. **`StableDelight`** neutralisiert, damit das Echtzeit-`1024×1024`-Sonnenlicht in WebGPU natürlich verschattet.
  3. **Topologie-identisches CC0-Master-Mesh + Cycles `Selected-to-Active`-Bake (Blender 5.3, GPL/CC0):** Rohe KI-Dreieckssuppe wird **niemals** direkt ausgeliefert. Stattdessen wird unser sauberes **Blender Studio CC0 Master-Mesh** (`GEO-head_animation_realistic`, 1:1-2K-Kopf-UV, 56-Bone-Master-Rig, alle 16 Rhubarb/ARKit-Shapekeys aus M0.5) per **Shrinkwrap + Multires** (mit geschützten Augenlid-/Lippen-Loops) auf den `TRELLIS.2`-Sculpt angepasst; Albedo, Roughness und Tangent-Space-Normals werden in Cycles 1:1 auf die Master-UV gebacken und mit CC0-Mikroporen sowie Poly-Haven-Leinen-/Woll-PBR (`rough_linen`, `hessian_380`) kombiniert. Optional für automatisches Rigging/Skinning komplexer Gewänder & Tiere: **`UniRig`** (**MIT**) sowie **Meta `MHR` (Momentum Human Rig, Apache 2.0)** als voll offener SMPL-Ersatz.
  4. **Mini-Gate vor Skalierung:** Prompt `08` verifiziert diesen `TRELLIS.2 → Shrinkwrap/Bake → CC0-Master`-Durchlauf zuerst an **`NPC_Messenger`** (Nahaufnahme `< 1,2 m` neben `npc_messenger_face_front.jpg`), bevor die übrigen 9 Figuren erzeugt werden.
  5. **Erweiterte Verbotsliste (Rechtssicherheit in der EU):** Zusätzlich zu `3DScanStore Free`, `FLAME/SMPL-X (NC)`, `Meshy/Tripo Free` und `MetaHuman/CC4` sind auch **Tencent Hunyuan3D 2.x/3.x** (EU-Ausschluss in Lizenz) sowie **Alibaba LAM / LHM++** (hängen an FLAME/SMPL-X NC) für den kommerziellen/öffentlichen Einsatz ausgeschlossen.
- **Begründung:** Verbindet fotorealistische 2026-KI-Qualität für Gesichter & Faltenwürfe mit sauberer Animations-Topologie, 16 identischen Shapekeys, 100 % EU-konformer Open-Source-Lizenz (MIT / Apache-2.0 / CC0) und voller GitHub-Öffentlichkeit ohne laufende Abo-Kosten.

## DEC-015: Veo-Mocap-Workflow – Einzelclips (`1 Clip = 1 Datei`) in `mocap_src/` & kurze figurbetonte Kleidung
- **Datum:** 05.12.2026 *(Stand aktualisiert: 13.12.2026 — 12/12 Clips vollständig im Repo)*
- **Status:** Freigegeben (Bibel §3, §5, §8)
- **Entscheidung:**
  1. **Aufteilen statt Kombi-Clips (`1 Clip = 1 Datei`):** Mehrteilige Veo-Takes werden vor dem Video-Mocap frame-genau am Ruhepunkt in einzelne Clip-Dateien (`mocap_src/<clipname>.mp4`) aufgeteilt (umgesetzt für `messenger_talk_urgent_01.mp4` 00:00–00:09,5 s und `messenger_talk_urgent_02.mp4` 00:09,5–00:20,0 s). Das verhindert Drift-/VRAM-Probleme in Rokoko Vision Free und lokalem GVHMR (GTX 1070 8 GB) und erhält das exakte 1:1-Dateinamen-Mapping für Prompt 10.
  2. **Ablage direkt im Repo (`mocap_src/`):** Da 720p-Veo-Clips (8–10 s) nur ~1,7–2,9 MB groß sind (weit unter dem 25-MB-Git-Limit) und außerhalb von `public/` liegen (kein Einfluss auf das Web-Bundle), werden abgenommene Referenzclips direkt unter `mocap_src/` im Repo versioniert. Alle **12/12 Clips** (`01`–`12`) liegen vollständig im Repo vor und sind bereit für Prompt 10.
  3. **Kurze, sehr figurbetonte Kleidung in allen Prompts:** Der gemeinsame Veo-Prompt-Rahmen in `docs/AGENTEN_PROMPTS.md` §05 nutzt eng anliegende, kurze dunkelgraue Sportkleidung (eng anliegendes Kurzarm-Kompressionsshirt + enge Shorts bis Mitte Oberschenkel, barfuß), sodass Schultern, Ellbogen, Hüften, Knie und Knöchel für das Video-Mocap maximal lesbar bleiben. Die bereits abgenommenen stehenden Clips 01–03 (`messenger_*`) behalten volle Gültigkeit.
- **Begründung:** Sauberes Skelett-Tracking ohne Stoffverdeckung an Knien/Hüften (besonders kritisch für Geh- und Knie-Clips), geringere Fehleranfälligkeit im Mocap-Retargeting (Prompt 10) und sofortige Verfügbarkeit der Referenzvideos für alle beteiligten Agenten per `git pull`.

## DEC-016: Historische Jerusalem-Authentizität 1. Jh. n. Chr. (Pessach-Woche / April, bewusste Präzisierung gegenüber `Konzeptbild.jpg` & Bibel §1)
- **Datum:** 18.12.2026
- **Status:** Freigegeben (Auftrag Historischer Umbau M2-Hist; ergänzt `PROJEKT_BIBEL.md` §1 & `docs/ART_BIBLE.md` §2.2)
- **Kontext:** Das frühe `Konzeptbild.jpg` etablierte den dokumentarischen Smartphone-Look (~5600 K, neutraler Kalkstein, Alltagsfülle), enthielt jedoch typische Mittelmeer-/19.-Jh.-Klischees (europäischer Brunnenturm mit Holzgalgen & Seilrolle, Druckwasser-Metallrohr am Trog, verfallene Ruinenwände, 5 m hoch quer gespannte Wäscheleine, loser Wüstensandboden, europäische Renaissance-Hobelbank, prominente Hofhühner). Für maximale historische Glaubwürdigkeit wird der Wohn-Innenhof (*Chatzer* / Insula) gezielt an den archäologischen Forschungsstand für Jerusalem um 30 n. Chr. in der Pessach-Woche (Nisan / April) angepasst.
- **Entscheidung (9 archäologische Präzisierungen bei 100 % Engine- & Drehbuch-Kompatibilität):**
  1. **Unterirdische Fels-Zisterne (*Bor*) statt Ziehbrunnen-Turm:** Entfernung von `ENV_WellTimber` (Holzgalgen/Umlenkrolle) und hohem Brunnenturm; stattdessen niedriger, monolithisch behauener Kalkstein-Zisternenhals (*Chulia*, ~46 cm Höhe, mit Seil-Schleifrillen), seitliche steinerne Abdeckplatte, eingelassene Zulauf-Absetzmulde, genähter dunkler Lederschöpfsack (*Deli* als `PROP_WellBucket`) und Hanfseil (`PROP_WellRope`). Node-Namen `ENV_CourtyardWell` und `PROP_CourtyardWell_Water` (abgesenkt in den dunklen Fels-Zisternenschacht) bleiben für Engine/Reflection-Probe erhalten.
  2. **Handbefülltes Kalkstein-Schöpfbecken & *Keli Even* statt Druckwasserrohr:** Vollständige Entfernung des Metallrohrs (`PROP_TroughSpout`). `ENV_WaterTrough` wird als massives, handbehauenes Kalkstein-Schöpfbecken gestaltet; `PROP_SpilledPitcher` bleibt als fein gerillter judäischer Tonkrug das zentrale Erzählmotiv für `NPC_Listener` (mit unmittelbar aus dem gekippten Krug laufendem Wasserstrahl `PROP_Water_Stream` / `PROP_WaterSplash`). Ergänzung weißer, gedrechselter Kalksteingefäße (*Keli Even*, vgl. Joh 2,6: große *Qalal*-Krüge, Messbecher, Steinschale).
  3. **Kalkstein-Pflaster (*Ritzpah*) & Regenwasser-Rinne statt losem Sand:** Hofboden (`ENV_Ground`, `ENV_South_AlleyFloor`) als unregelmäßige, abgelaufene Jerusalemer Kalksteinplatten mit staubigen Fugen, Kalkestrich-Rändern (*Gir*) und eingelassener flacher Entwässerungsrinne von den Dachabläufen zur Zisternen-Absetzmulde.
  4. **Gepflegtes herodianisches Jerusalem zur Pessach-Woche:** Ablösung der „verfallenen Ruinen-Optik“ durch frisch gekalkten, neutral-cremeweißen Kalkputz (*Tich*, `#DDD6C8`–`#CFC7B8`, ohne grelles Reinweiß) in Kombination mit sauber behauenem Kalkstein-Quadermauerwerk (teils herodianischer Randschlag), echte Keilstein-Rundbögen (Süddurchgang, Nordwest-Durchgang, Gewölbe unter West-Außentreppe), Bohlen-Türen mit Stein-Schwellen & Türangel-Pfannen, **Mesusa** am rechten Haupttürpfosten, angedeuteter gestufter Abgang zu einer rituellen **Mikwe** unter dem West-Treppenbogen sowie durchgehende Dachbrüstungen (*Ma'akeh*) und Wasserspeier.
  5. **Historische Wäschetrocknung statt 5-m-Hochseil-Wäscheleine:** Entfernung der quer über den Himmel gespannten Leine (`PROP_Clothesline_Rope_1`). Die 6 gewaschenen Leinen-/Wolltücher (`PROP_Clothesline_Cloth_1..6`, Beibehaltung der Node-Namen & Top-Edge-Pivots für Engine-Windbewegung) trocknen über den besonnten oberen Dachbrüstungen (*Ma'akeh*) und an einer niedrigen Naturholz-Trockenstange entlang der Westwand (erhält zudem den Dialog-Bezug in `dialog.ink`, dass die Ziege an zu niedrig hängender Wäsche vorbeistreift).
  6. **Sparsames Naturholz & judäischer *Tekton*-Arbeitsplatz (Mocap-Kompromiss):** Ost-Pergola (`ENV_Canopy_Carpenter`) aus unregelmäßigen, leicht krummen Naturstangen mit Schilfmatten, Palmzweigen und dunklem Ziegenhaartuch. Die europäische Hobelbank (`PROP_Workbench`) wird durch eine rohe Naturholz-Doppelbock-Konstruktion (*Arbeitsbock*) mit schwerem behauenem Olivenholz-Balken (~0,80 m Arbeitshöhe als historisch vertretbarer Kompromiss für die bestehende stehende Mocap-Animation `Carpenter_Plane_Loop` / `POI_CarpenterBench`), einen niedrigen Hauklotz, halb bearbeitete Kalkstein-Quader (da ein *Tekton* Holz **und** Stein bearbeitete) sowie 1.-Jh.-Werkzeug (Dechsel *Ma'atzad*, Bogenbohrer, Zugsäge, Eisenmeißel, Holzschlägel, Holzwinkel/Schnurlot) ersetzt.
  7. **Archäologische judäische Keramik, Lehmbackofen (*Tabun*) & Basalt-Handmühle:** Fein gerillte (*wheel-ridged*) sackförmige Vorratsamphoren, dünnwandige Kochtöpfe mit Bandhenkeln, birnenförmige Krüge und herodianische Ton-Öllampen mit spatelförmiger Schnauze in Wandnischen; Reduzierung moderner Kartoffelsäcke zugunsten versiegelter Amphoren, Palmfaserkörben und dunkler Ziegenhaar-Säcke; Ergänzung einer schwarzen Basalt-Drehmühle (*Quern*) in `POI_GrainCorner` sowie eines kuppelförmigen Lehmbackofens (*Tabun*) mit Tondeckel, Aschebett und Oliven-Reisig.
  8. **Tiere (Mischna Bava Kamma 7,7), April-Frühling & Hügel-Horizont:** Aufgrund des in der Mischna überlieferten Jerusalemer Hühnerverbots werden die drei prominenten Hofhühner (`ANIMAL_Chicken_1..3`) aus dem sichtbaren Hof entfernt und in `scene.json` zugunsten historisch unstrittiger Pessach-Tiere abgelöst: Tauben an Dachbrüstungen & gemauerten Taubenschlag-Nischen (*Columbarium*), realistische Ziege (`ANIMAL_Goat`), angebundenes Pessach-Lamm/Awassi-Schaf (`ANIMAL_PassoverLamb`, Clip `Lamb_Idle`) sowie ein im Gassen-Eingang angebundener Esel (`ANIMAL_Donkey`, Clip `Donkey_Idle`). Der bestehende Zone-Ambient-Verweis `chickens_goat_loop` im Legacy-Audio bleibt vorerst unangetastet, bis die finalen CC0-Ambient-Loops (`audio/ambient/`) eingespielt werden. Frühlingskräuter/Wildblumen in Pflasterfugen, Oliven-/Feigen-/blühende Granatapfel-Zweige über Gartenmauern sowie terrassierte Hang-Nachbarhäuser und die ferne helle Kalkstein-Silhouette von Tempelberg/Oberstadt (flache herodianische Kolonnaden/Quaderwände, keine mittelalterlichen Kuppeln) verorten die Szene eindeutig in Jerusalem.
  9. **Engine-, Validierungs- & Budget-Kompatibilität:** Alle erforderlichen `SPAWN_Player`, `NAV_*`, `COL_*`, `POI_*`, `CAM_*`, `AUDIO_*` bleiben erhalten bzw. exakt angepasst (`NAV_Courtyard` & `COL_*` auf den neuen Grundriss zugeschnitten); alle drei GLB-Stufen (`env_low.glb`, `env_med.glb`, `env_high.glb`) bleiben strikt `< 25.000.000` Bytes dezimal, `scene.json` referenziert nun auch `env_high.glb` für High-Tier und besteht `validate_scene.mjs --strict` mit 0 Warnungen.
- **Begründung:** Verbindet archäologische Präzision des herodianischen Jerusalem zur Pessach-Woche mit dem dokumentarischen 5600-K-Smartphone-Realismus und bricht keine bestehenden Engine-, Dialog-, Mocap- oder Test-Schnittstellen.

## DEC-017: Spieler-Innenraum (*Aliyah* / Obergemach) mit Hofblick & automatischem Fenster-Blick-Trigger
- **Datum:** 24.12.2026
- **Status:** Freigegeben (Direktive Projektleitung; baut auf `DEC-016` auf)
- **Kontext:** Der Spieler soll den Hof nicht mehr selbst betreten, sondern sich frei **ausschließlich in einem realistischen Wohn-Innenraum** eines der angrenzenden Häuser im Jerusalem des 1. Jh. n. Chr. bewegen und von dort das Geschehen im Innenhof durch offene Fenster beobachten. Zugleich soll die Umgebung am Morgen (`08:14 Uhr`, Pessach-Woche / Nisan) indirekt Alltagsleben zur Zeit Jesu vermitteln und den Spieler ohne aufdringliche Pfeile zum Fenster ziehen; die zentrale Hofszene (Botin & Mann am auslaufenden Tonkrug) soll automatisch starten, sobald der Spieler tatsächlich zum Fenster blickt.
- **Entscheidung:**
  1. **Begehbares Obergemach (*Aliyah*) im Südhaus (`Z_floor = 2,85 m`, oberhalb von `ENV_South_Archway`):** Historisch verbürgtes Jerusalemer Obergeschoss über dem Hofdurchgang (*Herodianisches Viertel*, Mischna *Bava Batra* / *Eruvin*, Mk 14,15 / Apg 1,13). Innenmaß `6,6 m × 3,85 m × 2,80 m`, begehbarer Boden (`NAV_Courtyard`) sowie umlaufende `COL_Interior_*`-Kollider liegen **ausschließlich im Innenraum** — der Hof ist für den Spieler physisch unerreichbar (verriegelte Bohlen-Eingangstür mit *Beriach*-Riegel und *Mesusa* an der Westwand).
  2. **Freier Hofblick ohne Notlösung Dachterrasse:** Großes, unvergittertes, zweigeteiltes Rundbogen-Doppelfenster (`POI_Window_Main`, mit behauenem Kalkstein-Mittelpfeiler, tiefer Fensternische und nach innen geöffneten Bohlen-Fensterläden) sowie zweites West-Hoffenster (`POI_Window_West`) ermöglichen freien Blickwinkel auf den gesamten Hof (Wassertrog mit `NPC_Messenger` & `NPC_Listener`, Zisterne/*Chulia*, *Tabun*/Basaltmühle, *Tekton*-Werkbank, Tiere und Jerusalem-Horizont).
  3. **Realistische Tageszeit (`08:14 Uhr`, Nisan-Morgen) & indirektes Alltagswissen:** Ost-Morgenfenster über dem abgestuften Nachbardach lässt einen schrägen, klaren `08:14`-Sonnenstrahl quer über den Kalkstein-Innenboden in Richtung des offenen Hoffensters fallen. Authentische Morgen-Ausstattung vermittelt indirekt die Lebensweise zur Zeit Jesu: zusammengerollte Schilf-Schlafmatten (*Mahatzalot*) & gefaltete Wollmäntel, weiße *Keli Even*-Handwaschgefäße (*Qalal*, Messbecher, Schale), niedriger Jerusalemer Esstisch mit Kissen, ungesäuertem Pessach-Fladenbrot (*Matzot*), Oliven & Feigen, gelöschte rußgeschwärzte herodianische Öllampen in Wandnischen (*Gomcha*), hohe Nische mit Pergamentrolle & *Tzitzit*-Leinentuch, sichtbare Zypressen-Deckenbalken mit Schilf-/Lehmlage (*Ma'aziva*), Vorratsamphoren, Holztruhe, Palmwedel-Besen und erkaltete Ton-Kohleschale.
  4. **Automatischer Fenster-Blick-Trigger (`WindowObservationDirector`) & Fenster-Akustik:** Solange der Spieler den Innenraum erkundet, bleiben Hofgeräusche leicht gedämpft/räumlich am Fenster verortet und `NPC_Messenger` wartet im nordwestlichen Gassenbogen (`POI_Messenger_Entrance`). Sobald der Spieler durch das offene Hoffenster blickt (Blickrichtung + Sichtfeldprüfung über `EngineClock`), startet die Hofszene vollautomatisch: `NPC_Messenger` eilt zum erstarrten `NPC_Listener` an den Wassertrog und das vollständige Hofgespräch (`overhear_WaterTrough`) ertönt mit voller Fenster-Klarheit und Live-Untertiteln; Schwenks zu Brunnen, Werkbank oder Getreide-Ecke verschieben den akustischen Fokus natürlich auf die jeweilige Hofzone.
  5. **Dedizierter 5. Lightmap-Atlas (`lm_interior`) & Budget-Wahrung:** Eigener `lm_interior`-Atlas (`512`/`1k`/`2k` KTX2) für präzises Cycles-GI & schräges Morgenlicht im Innenraum; Wiederverwendung bestehender historischer PBR-Materialien hält alle drei GLB-Stufen strikt `< 25.000.000` Bytes dezimal und `<= 150.000` Viewer-Dreiecke.
- **Begründung:** Erfüllt die neue Beobachter-Perspektive historisch und erzählerisch punktgenau (Jerusalemer Obergemach am Ostermorgen), garantiert die strikte Bewegungsbegrenzung auf den Innenraum und verhindert, dass Spieler den Schlüsselmoment im Hof verpassen.



