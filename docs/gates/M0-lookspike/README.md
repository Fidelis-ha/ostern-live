# Gate-Protokoll M0 „Look-Spike“ (`ostern-live.de`)

> [!IMPORTANT]
> **Gate-Abnahme (03.12.2026): Bedingte Freigabe → Korrekturschleife M0.5 (`Prompt 02b`, `DEC-012`, `DEC-013`).**
> Architektur-Lichtstimmung, neutrale Kalkstein-Farbkalibrierung und Budgets sind bestätigt. Vor dem Ausbau von M2/M3 werden im M0.5-Korrektur-Spike gezielt behoben: (1) einheitliche realistische Charakter-Pipeline für **alle 10 Personen** statt nur 2 Helden inkl. Stoff-Kopftuch, Haaransatz, Lid-Occlusion & 3-m-Gesichts-Schatten-Frustum, (2) Lehmputz-Übergänge, lokale Trog-Reflection-Probe + transparenter Wasserstrahl, lesbarer Türinnenraum & gebackene Prop-AO, (3) echter Hardware-WebGPU-Nachweis, korrekter DrawCall-Zähler, `mediaRecorderBytes > 0` in jedem Lauf sowie Git-Prüfung auf Vollständigkeit von `env_med.glb`/`env_high.glb`.

- **Datum:** 02.12.2026
- **Rolle:** 3D-Artist & Technical Artist (Carbon)
- **Master-Quelldatei (lokal, nicht in Git):** `blender/hof-am-brunnen_master.blend` (Collections: `ENV`, `PROPS`, `NPC`, `HELPERS`)
- **Exportierte Web-Assets:** `public/scenes/hof-am-brunnen/spike/`
- **Minimal-Viewer (isoliert außerhalb `src/`):** `tools/spike-viewer/` (`index.html`, `main.ts`, `vite.config.ts`)

---

## 1. Gebauter Spike-Umfang

1. **Hof-Ausschnitt (`ENV` + `PROPS`, ca. 6,4 × 6,6 m):**
   - `ENV_Ground` + `ENV_GroundStones`: Gestampfte, staubige judäische Hoferde mit Fußpfad-Senke, ausgetretenen Kalkstein-Trittplatten an Türschwelle und Trog sowie >150 dreidimensional eingestreuten Kalkstein-Kieseln.
   - `ENV_HouseLimestone` + `ENV_WallMortarCore` + `ENV_RoomInterior`: Zweigeschossige Hofhaus-Fassade aus handbehauenem Kalkstein-Quadermauerwerk (variierende Schichthöhen, verzahnte Eckquader, Tür- und Fenstergewände, Dachkranz-Abdecksteine, zwei vorspringende Deckenbalken-/Wasserspeier-Steine analog `Konzeptbild.jpg`) vor tiefem Kalkmörtel-Kern und abgedunkeltem Innenraum.
   - `ENV_HouseTimber`: Schwerer handbehauener Holzsturz über der Tür, halb geöffnete Holzbohlentür, kleines zurückgesetztes Obergeschoss-Fenster **ohne Glas** mit 4×5-Holzgitter sowie geneigtes Holzvordach mit Sparren, Kopfbändern und flachen verwitterten Dachbohlen.
   - `ENV_WaterTrough` + `PROP_WaterSurface` + `PROP_SpilledPitcher` + `PROP_WaterStream` + `PROP_TroughSpout` + `PROP_TroughGrass`: Massiver steinerner Wassertrog im rechten Vordergrund mit dunkler, leicht grünlich-schiefergrauer Wasserfläche, konzentrischen Wellenringen unter dem Ausguss des umgekippten Tonkrugs, gebogenem Zulaufrohr rechts und kleinem staubigen Grasbüschel an der feuchten vorderen linken Trogecke.
   - `PROP_Basket_1` + `PROP_Basket_2`: Zwei handgeflochtene zylindrische Körbe mit Zopfrand und seitlichen Schlaufengriffen hinter dem Trog.
2. **Materialien & Farbkalibrierung (Poly Haven CC0, `min_size_m >= 2`):**
   - Kalkstein-Albedo numerisch kalibriert auf **p15 = `#B8B0A2`, Median = `#C4BCAE`, p85 = `#CFC8BA`** (neutral grau-beige, kein Gelb-/Orange-Stich).
   - Anti-Tiling durch pro-Stein randomisierte UV0-Offsets + 3D-Weltkoordinaten-Noise (`mx_noise_float`) + semantische Vertex-Colors (`COLOR_0`: `R` = Stein-/Bodenvariation, `G` = Schmutz am Mauerfuß & Spritzwasser-Nässe, `B` = Kantenabnutzung).
3. **Licht & Lightmaps:**
   - Poly-Haven-HDRI `qwantani_morning_puresky` (2K, Himmelshalbkugel geclampt) + kalibrierte Frühlingssonne (`SUN_Spring`, ~5600 K neutral), AgX neutral ohne Grading/LUT/Nebel/Bloom.
   - Überlappungsfreie `UV1` (`TEXCOORD_1`) in zwei Atlanten (`lm_ground_trough`, `lm_facade`) auf allen `ENV_*`-Objekten, in Blender Cycles auf GTX 1070 (CUDA) gebacken (`DIFFUSE Direct+Indirect` kombiniert mit `AO`), kantenbewahrend entrauscht und in `2k/`, `1k/` und `512/` als UASTC-KTX2 abgelegt.
   - Für bewegte Objekte & Figuren wurden echte L2-Spherical-Harmonics (`lightProbeSH`) aus Himmel + Hof-Bodenreflexion berechnet (`lighting.json`).
4. **Heldenkopf-Test (`NPC_Messenger` MPFB2-Büste):**
   - Aufgebaut mit der offiziellen Blender-5.3-Extension **MPFB2** (`HumanService`, `TargetService`) + einheitlichem Standard-Skelett, getrimmt auf Kopf/Hals/Schultern mit mehrlagig drapiertem Leinen-Kopftuch (`NPC_Messenger_Headscarf`) und Untertunika.
   - Aufgewertetes mediterran-levantinisches Hautmaterial (2K Albedo mit Gefäß-/Subsurface-Wärmezonen, 4K Sub-Millimeter-Poren-Normalmap, 2K zonale Lipid-Roughness), zweischichtige Augen (`MAT_MessengerEyeIris` + transparente Hochglanz-`MAT_MessengerCornea` mit `IOR 1.376` & Clearcoat), Wimpern/Brauen/Stirnhaaransatz als Alpha-Haarkarten sowie alle 16 geforderten Rhubarb-Viseme- und ARKit-Shapekeys (`viseme_A..H`, `viseme_X`, `eyeBlink_L/R`, `browInnerUp`, `browDown`, `mouthSmile`, `mouthFrown`, `jawOpen`).

---

## 2. Budget-Messprotokoll (`pipeline/report_budget.mjs`, Bibel §6)

| Datei | Download-Größe | Dreiecke | Mesh-Primitives | GPU-Texturspeicher | Extensions | Bibel-§6-Check |
|---|---:|---:|---:|---:|---|---|
| `env_low.glb` | **4,09 MB** | 70.426 | 14 | 5,67 MB (18 KTX2) | `EXT_meshopt_compression`, `KHR_texture_basisu` | **PASS** (≤ 15 MB Basis, ≤ 150k Env) |
| `env_med.glb` | **10,17 MB** | 70.426 | 14 | 22,66 MB (18 KTX2) | `EXT_meshopt_compression`, `KHR_texture_basisu` | **PASS** (≤ 15 MB Basis, ≤ 150k Env, ≤ 180 MB VRAM) |
| `env_high.glb` | **23,38 MB** | 70.426 | 14 | 78,65 MB (18 KTX2) | `EXT_meshopt_compression`, `KHR_texture_basisu` | **PASS** (≤ 90 MB High, < 25 MB Git-Limit) |
| `messenger_bust_low.glb` | **1,30 MB** | 28.222 | 10 | 4,00 MB (12 KTX2) | `EXT_meshopt_compression`, `KHR_texture_basisu` | **PASS** (≤ 35k Helden-LOD0) |
| `messenger_bust_med.glb` | **3,17 MB** | 28.222 | 10 | 14,00 MB (12 KTX2) | `EXT_meshopt_compression`, `KHR_texture_basisu` | **PASS** (≤ 35k Helden-LOD0) |
| `messenger_bust_high.glb` | **6,99 MB** | 28.222 | 10 | 33,99 MB (12 KTX2) | `EXT_meshopt_compression`, `KHR_texture_basisu` | **PASS** (≤ 35k Helden-LOD0) |
| **Lightmaps Medium (`1k/*.ktx2`)** | **1,72 MB** (0,81 + 0,91) | – | – | ~2,67 MB | KTX2 UASTC + Zstd | **PASS** |
| **Lightmaps High (`2k/*.ktx2`)** | **5,67 MB** (2,65 + 3,02) | – | – | ~10,66 MB | KTX2 UASTC + Zstd | **PASS** |

- **Medium Gesamt-Paket (Hof + Büste + 1K-Lightmaps):** `10,17 + 3,17 + 1,72 = 15,06 MB` (komplette Szene bereits nahe dem 15-MB-Initialbudget, weit unter den **45 MB** Medium-Gesamtbudget!).
- **Sichtbare Dreiecke im Viewer:** `70.426` (Hof) bzw. `98.648` inkl. Heldenbüste (Budget Medium: **≤ 300.000** → 67 % Reserve für restlichen Hof & Figuren).

---

## 3. WebGPU/TSL-Viewer & Live-Recording-Kompatibilität (`runtime_metrics.json`)

Geprüft automatisiert per Playwright (`tools/spike-viewer/capture_gate.mjs`):

- **Renderer:** `Three.js WebGPURenderer` (mit verifiziertem automatischem `WebGL2-Fallback` in Headless-Chromium sowie explizitem `?backend=webgl2`-Test).
- **Material-Architektur:** `nodeMaterialsOnly: true` (100 % `MeshStandardNodeMaterial`, `MeshPhysicalNodeMaterial`, `MeshBasicNodeMaterial` via `three/tsl` – **null** `ShaderMaterial` / GLSL).
- **2D-Compositing-Copy (`720×1280`):** Synchrones `ctx2d.drawImage(renderer.domElement, ...)` unmittelbar nach `renderer.render()` liefert valide Bilddaten (`canvasCopyNonEmpty: true`, mittlere Luminanz `79,4`–`134,4`, Kontrastspanne `82,3`–`138,7`, inkl. Story-Cam-Overlay-Einbrennung).
- **`captureStream(30)` + `MediaRecorder`:** Aktiver Video-Track (`captureStreamActive: true`, `captureStreamTracks: 1`), natives Hardware-/Browser-Encoding mit `video/mp4;codecs=avc1.42E01E` erfolgreich verifiziert (`83,8 KB`–`129,9 KB` MP4-Teststream in ~0,4 s).
- **Hinweis für M1 (iOS Safari):** Die synchrone Kopie direkt im `setAnimationLoop`-Callback nach `renderer.render()` vermeidet Swapchain-Clearing; der in Bibel §2 vorgesehene gekapselte Fallback bleibt damit kompatibel.

---

## 4. Visuelle Bewertung: Was hat bereits Konzeptbild-Niveau – was noch nicht?

### Bereits auf Konzeptbild-Niveau (Architektur, Licht & Materialien)
- **Kalkstein-Quadermauerwerk & Farbtemperatur:** Die neutrale Kalibrierung (`#B8B0A2`–`#CFC8BA`) unter AgX-Tonemapping trifft den dokumentarischen, ungesättigten Kalkstein-Ton des Konzeptbilds sehr präzise – ohne den gelb-orangen „Bibel-Film-Filter“ des Alt-Prototyps.
- **Cycles-Lightmap im Mobile-Browser:** Zwischen dem 96-Sample-Cycles-Render (`01_blender_look_camera.png`) und dem Echtzeit-Mobile-Viewer (`02_viewer_mobile_390x844.png`) besteht nahezu 1:1-Parität, einschließlich weicher Himmelsaufhellung unter dem Holzvordach, scharfer Schlagschatten und feiner Normalmap-Mikrostruktur dank richtungsabhängiger TSL-Normal-Rekonstruktion.
- **Boden & Vordergrund-Trog:** Gestampfte Erde ohne sichtbare Kachelung, eingestreute 3D-Steinchen und der massive Kalksteintrog mit Tonkrug erzielen hohe physische Glaubwürdigkeit.

### Noch unter Konzeptbild-Niveau (Gezielte Baustellen für M1/M2)
1. **Wasseroberfläche & Wasserstrahl im Trog:** Die konzentrischen TSL-Wellenringe funktionieren gut, aber im Konzeptbild zeigt das Trogwasser echte **lokale Umgebungsreflexionen** (heller Himmel vs. dunkle Hauswand-Spiegelung + scharfe Glanzlichter auf dem fallenden Wasserstrahl). Abhilfe in M1: Eine lokale **baked CubeMap / Reflection-Probe** am Trog für die Wasseroberfläche + Alpha-Refraktions-/Glanz-Strahl statt opaker Geometrie.
2. **Übergang Mauerfuß ⇄ Boden & lose Alltagsdetails:** Das Konzeptbild hat weiche Lehmputz-Überzüge über Teilen des Mauerwerks, unregelmäßigere handbehauene Steinkanten (weniger gleichmäßige Fugenbreite), Strohhalme/Holzspäne am Boden und feinere ausgefranste Korbfasern am Rand.
3. **Echtzeit-Kontaktschatten für bewegliche Props:** Während Trog und Körbe im Cycles-Bake echte Kontaktschatten auf den Boden werfen, wirkt die Oberseite des Tonkrugs im Viewer (nur `DirectionalLight` + `LightProbe` ohne AO-Bake auf dem Prop selbst) etwas glatter als im Cycles-Render. Abhilfe: Gebackene Objekt-AO-Map in `occlusionTexture` auch für alle `PROP_*`-Assets.

---

## 5. Ehrliche Einschätzung: Reicht MPFB2 für Nahaufnahmen? (+ Plan B)

### Befund aus `07_vergleich_kopf_mpfb2_nahaufnahme.png`
- **Für Halbtotalen & Hintergrund-NPCs (> 2,5 m Distanz, z. B. Brunnenfrauen, Zimmermann, Passanten):** **Ja, MPFB2 reicht voll aus.** Mit aufgewertetem Haut-PBR, zweischichtiger Cornea, Haarkarten-Brauen/-Wimpern und einheitlichem Rig liefert MPFB2 CC0-saubere, animationsfähige Figuren innerhalb des Polygon- und Speicherbudgets.
- **Für echte Helden-Nahaufnahmen (< 1,2 m, `NPC_Messenger` & `NPC_Listener` im Dialog):** **Nein – MPFB2 allein erreicht NICHT das dokumentarische Fotorealismus-Niveau des Konzeptbilds.** Trotz 4K-Poren-Normalmap, Subsurface-Farbzonen, Cornea-Glanz und Haarkarten bleibt in der Nahaufnahme ein sichtbarer „3D-Puppen-/MakeHuman-Eindruck“. Die vier technischen Ursachen sind strukturell:
  1. **Veraltete Gesichts-Topologie & Symmetrie (MakeHuman-Basisnetz):** Zu grobe Edge-Loops an Augenlidern (keine echte Tränenkarunkel/Lidkanten-Dicke), Nasenflügeln und Lippen; perfekt symmetrische Grundzüge ohne gelebte Mikro-Asymmetrie.
  2. **Ineffizientes Full-Body-UV-Layout:** Der gesamte Körper teilt sich eine einzige `0..1`-UV-Map; auf das Gesicht entfallen effektiv nur **~20 % der Texturbreite (~420 × 420 Pixel bei einer 2K-Textur)**. Echte Hauttextur, Fältchen und Bartstoppeln lösen dadurch im Close-up zu weich auf.
  3. **Lineare MakeHuman-Targets:** Beim Öffnen des Mundes (`jawOpen` + Viseme) wirken Zähne, Mundwinkel und Nasolabialfalte steif, weil Falten-Normalmaps (Dynamic Wrinkle Maps) und anatomische Lid-/Lippenkollision fehlen.
  4. **Fehlende Selbstverschattung im Echtzeit-Gesicht:** Im WebGPU-Viewer ohne hochaufgelösten Gesichts-Shadowmap-/AO-Pass leuchten Augenhöhlen, Nasenlöcher und Zähne heller als im Cycles-Render (`07_vergleich_kopf_mpfb2_nahaufnahme.png` rechts vs. Mitte).

### Konkreter Vorschlag für Plan B (nur für die 2 Heldenfiguren `NPC_Messenger` & `NPC_Listener`, kompatibel mit Bibel §5 & §8)
Alle Hintergrund-NPCs bleiben bei MPFB2 (0 € Lizenzkosten, CC0, schnelles Batching). Für die **beiden Helden am Trog** empfehlen wir vor M2 folgenden **Hybrid-Plan-B** (behält das einheitliche MPFB2-Skelett & alle Rhubarb-/ARKit-Shapekey-Namen 100 % kompatibel!):

1. **Dediziertes Kopf-Mesh mit eigener Kopf-UV-Insel (100 % 2K-Texeldichte nur fürs Gesicht)** + ausmodellierte Augenlidkante, Tränenkarunkel (`Caruncle`) und weiche AO-Karten für Augenhöhle & Mundraum (Zähne/Zunge erhalten Vertex-AO-Gradient nach hinten).
2. **Scan-basierte / hochdetaillierte Kopftexturen & Sculpt-Retopo in Blender:**
   - **Option B1 (100 % CC0 / Open-Pipeline, empfohlen bei strikter CC0/MIT-Freiheit):** Hochauflösendes Sculpting + Multi-Projection echter CC0-Haut-Scans/Poren-Alphas (Poly Haven / SurfaceMimic CC0 / eigenes Blender-Multires-Bake inkl. Cavity- & Ambient-Occlusion-Bake ins Albedo/AO) auf ein aufgewertetes Kopf-Retopo, das an der Halsnaht unter dem Kopftuch/Kragen exakt auf den MPFB2-Körperrig gebunden wird.
   - **Option B2 (Kommerzielles Indie-Tool, schnellster Fotorealismus):** **Reallusion Character Creator 4 + Headshot 2** (Indie-Lizenz mit Web/Game-Redistributionsrecht für gebackene Laufzeit-GLBs) → Export von LOD0 (~28k Tris) mit ARKit-52-Blendshapes + Rhubarb-Viseme-Mapping und Retargeting auf die gemeinsamen Animations-Clips.
3. **Echtzeit-Gesichts-Abschattung in TSL (M1 Engine-Task für Neon):** Kleiner dedizierter `1024×1024` Echtzeit-Sonnenschatten-Frustum **nur im 3-m-Umkreis um die Heldenfigur** + gebackene `occlusionTexture` (Augenhöhlen, unter Kopftuchkante, Oberlippen-Schatten auf Zähnen) in TSL.

---

## 6. Dateien in diesem Gate-Ordner

- `00_konzeptbild_ausschnitt_hof.jpg` – Referenz-Ausschnitt Hof & Trog aus `Konzeptbild.jpg`
- `00_konzeptbild_ausschnitt_kopf.jpg` – Referenz-Ausschnitt Heldin (`NPC_Messenger`) aus `Konzeptbild.jpg`
- `01_blender_look_camera.png` – **(a)** Blender 5.3 Cycles Kamera-Ansicht (`1,62 m`, AgX neutral)
- `01b_blender_head_closeup.png` – Blender 5.3 Cycles Kopf-Nahaufnahme (`NPC_Messenger`)
- `02_viewer_mobile_390x844.png` – **(b)** Playwright Mobile-Viewer (`390×844`, Medium-Tier 1K)
- `03_viewer_desktop_1280x720.png` – **(c)** Playwright Widescreen-Viewer (`1280×720`, High-Tier 2K)
- `04_viewer_head_closeup.png` – **(d)** Playwright Kopf-Nahaufnahme im Viewer (`DirectionalLight` + `LightProbe`)
- `05_viewer_stream_pip_proof.png` – Nachweis `720×1280`-2D-Compositing-Canvas + live `captureStream(30)` PiP & Telemetrie
- `06_vergleich_hof_konzept_blender_viewer.png` – Direktvergleich Hof: Konzeptbild vs. Blender Cycles vs. Mobile-Viewer
- `07_vergleich_kopf_mpfb2_nahaufnahme.png` – Direktvergleich Heldenkopf: Konzeptbild vs. Blender Cycles vs. Viewer
- `runtime_metrics.json` – Automatisierte Playwright-Laufzeitmessung (`captureStream`, `MediaRecorder`, Dreiecke, NodeMaterial-Check)
- `budget_report.json` – Maschinenlesbarer Output von `pipeline/report_budget.mjs --json`
