# M0 „Look-Spike“ – Visueller Abschlussbericht (`ostern-live.de`)

> [!IMPORTANT]
> **Kernergebnis M0:** Der dokumentarische Alltagsrealismus aus `Konzeptbild.jpg` ist im Mobile-Browser mit **Three.js `WebGPURenderer` + TSL (`NodeMaterial`) + gebackenen Cycles-Lightmaps auf `UV1`** innerhalb der Medium-Budgets erreichbar (**70.426 Tris**, **10,17 MB** `env_med.glb`, **0 Echtzeit-Schattenkosten** auf statischer Architektur). Während Architektur, Boden, Trog und Licht bereits Konzeptbild-Niveau erreichen, stößt **MPFB2 im Helden-Close-up (< 1,2 m)** an strukturelle Grenzen – ein konkreter **Plan B** für die 2 Heldenfiguren ist unten ausgearbeitet.

---

## 1. Direktvergleiche: Konzeptbild ⇄ Blender Cycles ⇄ WebGPU/TSL-Viewer

````carousel
![Direktvergleich Hof-Ecke: Konzeptbild vs. Blender 5.3 Cycles vs. Three.js WebGPU + TSL (390x844)](C:/Users/Hope/.gemini/antigravity/brain/a8af3b1f-363c-4c19-9b82-adc7b4ed0eb8/06_vergleich_hof_konzept_blender_viewer.png)
<!-- slide -->
![Direktvergleich Heldenkopf (NPC_Messenger): Konzeptbild vs. Blender Cycles vs. WebGPU + TSL Viewer](C:/Users/Hope/.gemini/antigravity/brain/a8af3b1f-363c-4c19-9b82-adc7b4ed0eb8/07_vergleich_kopf_mpfb2_nahaufnahme.png)
<!-- slide -->
![Widescreen-Kontrollansicht 1280x720 im WebGPU/TSL-Viewer (High-Tier 2K)](C:/Users/Hope/.gemini/antigravity/brain/a8af3b1f-363c-4c19-9b82-adc7b4ed0eb8/03_viewer_desktop_1280x720.png)
<!-- slide -->
![Nachweis 720x1280 2D-Compositing-Canvas + live captureStream(30) & MediaRecorder](C:/Users/Hope/.gemini/antigravity/brain/a8af3b1f-363c-4c19-9b82-adc7b4ed0eb8/05_viewer_stream_pip_proof.png)
````

Alle Einzelbilder und Messdateien liegen versioniert unter [docs/gates/M0-lookspike/](file:///g:/0_Claude/261127_Oster-App-Vorstellung/docs/gates/M0-lookspike/README.md).

---

## 2. Was bereits Konzeptbild-Niveau hat – und was noch nicht

### Bereits auf Konzeptbild-Niveau
- **Kalkstein-Quadermauerwerk & Farbkalibrierung:** Numerisch auf neutrales Grau-Beige kalibriert (`p15 = #B8B0A2`, `Median = #C4BCAE`, `p85 = #CFC8BA`) unter neutralem `AgX`-Tonemapping – kein gelb-oranger Stich, glaubwürdige Kantenabnutzung und Schmutzzone am Mauerfuß.
- **Cycles-Lightmap + TSL-Normal-Rekonstruktion:** Die auf `UV1` gebackene Kombination aus direkter Sonne, Himmelslicht, GI-Bounce und AO liefert im Mobile-Browser (`390×844`) praktisch identische Lichtstimmung wie der 96-Sample-Cycles-Render, während feine 2K-Normalmap-Poren und Meißelspuren über TSL richtungsabhängig erhalten bleiben.
- **Gestampfte Hoferde & Vordergrund-Komposition:** Anti-Tiling über 3D-Weltkoordinaten-Noise + Vertex-Colors sowie >150 ausmodellierte Kieselsteine, Trittplatten, steinerner Wassertrog (`ENV_WaterTrough`), umgekippter Tonkrug (`PROP_SpilledPitcher`) und geflochtene Körbe (`PROP_Basket_1..2`).
- **Live-Recording-Pipeline (`720×1280` + `captureStream`):** Synchrones Kopieren des gerenderten Frames auf den `720×1280`-2D-Compositing-Canvas inkl. Overlay-Einbrennung, aktivem `captureStream(30)`-Videotrack und `MediaRecorder` (`video/mp4;codecs=avc1.42E01E`) ist im Viewer automatisiert bewiesen ([runtime_metrics.json](file:///g:/0_Claude/261127_Oster-App-Vorstellung/docs/gates/M0-lookspike/runtime_metrics.json)).

### Noch unter Konzeptbild-Niveau (Gezielte Punkte für M1/M2)
1. **Lokale Wasserspiegelung & transparenter Wasserstrahl am Trog:** Die konzentrischen TSL-Wellenringe sitzen, aber für den echten Spiegelglanz von Himmel vs. Kalksteinwand im dunklen Trogwasser braucht der Trog in M1 eine kleine lokale **Reflection-Probe / gebackene Env-CubeMap** sowie einen refraktiv-glänzenden Alpha-Wasserstrahl.
2. **Putz-Überzüge & organische Unordnung:** Im Konzeptbild gehen Quadermauerwerk und verputzte Wandpartien fließend ineinander über; dazu kommen lose Strohhalme, Holzspäne und ausgefranste Korbränder.
3. **Gebackene Objekt-AO auf beweglichen Props:** `PROP_SpilledPitcher` wird aktuell rein über `DirectionalLight` + `LightProbe` beleuchtet und wirkt auf der Schattenseite noch etwas glatter als im Cycles-Render → eigene gebackene `occlusionTexture` für Props in M2 einplanen.

---

## 3. Budget- & Technik-Bilanz (`report_budget.mjs`)

| Asset (Spike) | Download | Dreiecke | Draw Calls | GPU-Textur-RAM | Status (Bibel §6 Medium) |
|---|---:|---:|---:|---:|---|
| `env_low.glb` + `512` Lightmaps | 4,09 + 0,50 MB | 70.426 | 14 | ~6,3 MB | **PASS** |
| **`env_med.glb` + `1k` Lightmaps** | **10,17 + 1,72 MB** | **70.426** | **14** | **~25,3 MB** | **PASS** (≤ 15 MB Basis, ≤ 150k Env, ≤ 180 MB) |
| `env_high.glb` + `2k` Lightmaps | 23,38 + 5,67 MB | 70.426 | 14 | ~89,3 MB | **PASS** (< 25 MB Git-Limit je Datei) |
| **`messenger_bust_med.glb`** | **3,17 MB** | **28.222** | **10** | **14,0 MB** | **PASS** (≤ 35k Helden-LOD0) |

---

## 4. Ehrliche Einschätzung zu MPFB2 in Nahaufnahmen & Plan B

> [!WARNING]
> **Ehrliches Urteil nach dem M0-Heldentest:**
> - **Ab > 2,5 m Distanz (Hintergrund- & Nebenfiguren am Brunnen/Hobelbank):** **MPFB2 trägt problemlos** – CC0-sauber, leichtgewichtig, einheitliches Rig.
> - **Unter 1,2 m Distanz (Dialog-Nahaufnahme `NPC_Messenger` & `NPC_Listener`):** **MPFB2 allein reicht NICHT für Konzeptbild-Niveau.** Trotz 4K-Mikroporen-Normalmap, Subsurface-Farbzonen, zweischichtiger Cornea (`IOR 1.376`) und Haarkarten-Wimpern/-Brauen bleibt das Gesicht erkennbar künstlich („MakeHuman-Puppen-Look“).

### Warum MPFB2 im Close-up limitiert ist
1. **Nur ~420×420 px Gesichtsauflösung im Standard-UV-Layout:** MPFB2 packt den gesamten Körper auf eine einzige UV-Map – für das Gesicht bleiben effektiv nur ~20 % der Texturbreite übrig.
2. **Grobe Basis-Topologie & Symmetrie:** Zu wenige Edge-Loops an Lidkante, Tränenkarunkel, Nasenflügeln und Lippen; lineare MakeHuman-Targets erzeugen bei geöffnetem Mund (`jawOpen` + Viseme) einen steifen Mundraum.
3. **Fehlende Echtzeit-Selbstverschattung im Gesicht:** Ohne lokalen Gesichts-Shadow-/AO-Pass wirken Augenhöhlen, Kopftuchkante und Zähne im Echtzeit-Viewer flacher als in Cycles.

### Empfohlener Plan B (nur für die 2 Heldenfiguren am Trog, kompatibel mit Bibel §5 & §8)
Hintergrund-NPCs bleiben zu 100 % auf MPFB2. Für **`NPC_Messenger`** und **`NPC_Listener`** stehen zwei saubere Wege offen (beide behalten das MPFB2-Skelett und die 16 Rhubarb-/ARKit-Shapekey-Namen):

- **Option B1 – Hybrid-Kopf-Upgrade in Blender (100 % CC0 / Open-Source, 0 € Lizenzkosten):**
  Abgetrenntes Hero-Kopf-Mesh mit **eigener 1:1-Gesichts-UV-Map** (volle 2K-Auflösung nur für Kopf/Hals, Naht unsichtbar unter Kopftuch/Tunika), ausmodellierter Lidkante/Karunkel, asymmetrischem Blender-Multires-Sculpt + echten CC0-Hautscan-Alphas sowie gebackener Gesichts-/Mundhöhlen-`occlusionTexture` + kleinem 3-m-Echtzeit-Sonnenschatten-Frustum in TSL.
- **Option B2 – Reallusion Character Creator 4 + Headshot 2 (Indie-Lizenz):**
  Schnellster Weg zu fotorealistischen levantinischen Gesichtern inkl. fertiger ARKit-52-Blendshapes, Tearline/Occlusion-Meshes und sauberem Game-LOD-Export (~25k–30k Tris), retargeted auf das gemeinsame Projekt-Skelett.
