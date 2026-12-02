> **Hinweis für Agenten:** Dieses Dokument dient dem Projektleiter als Prompt-Sammlung. Führe **niemals** unaufgefordert mehrere Prompts hieraus aus, sondern immer nur den konkreten Auftrag, der dir im Chat übergeben wurde.

# ostern-live.de – Prompts für die Agenten (in Reihenfolge)

Grundlage: [PROJEKT_BIBEL.md](./PROJEKT_BIBEL.md) · Plan: [ostern-live_Konzept.md](./KONZEPT.md)

> [!IMPORTANT]
> **Vor dem ersten Prompt:** `docs/PROJEKT_BIBEL.md` committen und auf GitHub pushen (`git add docs; git commit -m "docs: Projekt-Bibel"; git push`), damit AI Studio sie sieht. Für Carbon-Prompts muss Blender offen und das MCP-Addon verbunden sein (3D-Viewport → Seitenleiste → *MCP for Blender* → *Connect*).

| # | Prompt | Modell · Ort | Meilenstein | Voraussetzung | parallel möglich mit |
|---|---|---|---|---|---|
| 01 | Fundament & Repo-Umbau | Neon · Antigravity | M0 | – | 03, 04 |
| 02 | Look-Spike | Carbon · Antigravity + Blender-MCP | M0 | 01 | 03, 04 |
| 03 | Drehbuch & Ink-Dialoge | Neon · AI Studio | M1 | Bibel gepusht | 01, 02 |
| 04 | Art-Bible & Referenzbilder | Neon + Nano Banana Pro · AI Studio | M1 | Bibel gepusht | 01–03 |
| 05 | Veo-Mocap-Referenzvideos | Veo · Gemini-App/Flow (du) | M1 | 04 | 06, 07 |
| 06 | Stimmen & Lippensync-Pipeline | Hydrogen · Antigravity | M1 | 03 freigegeben | 07, 11 |
| 07 | Umgebung komplett | Carbon · Antigravity + Blender-MCP | M2 | Gate 02 | 06, 08, 11–13 |
| 08 | Hauptfiguren | Carbon · Antigravity + Blender-MCP | M3 | 04, Gate 02 | 11–13 |
| 09 | Hintergrund-NPCs & Tiere | Carbon · Antigravity + Blender-MCP | M3 | 08 | 11–13 |
| 10 | Mocap-Retargeting & Animationen | Carbon · Antigravity + Blender-MCP | M3 | 05, 08, 09 | 11–13 |
| 11 | Engine-Refactor, Rendering, Steuerung | Neon · AI Studio | M4 | 01 | 07–10 |
| 12 | Dialoge, Audio-Mix, NPC-Verhalten | Neon · AI Studio | M4 | 11, 03 | 07–10 |
| 13 | Aufnahme, HQ-Export, Editor, Archiv | Neon · AI Studio | M4 | 11 | 07–10, 12 |
| 14 | Integration, Demo-Clip & MP4 | Neon · Antigravity | M5 | 06–13 | – |
| 15 | Review & Tests (nach jedem Push) | DeepSeek v4.1 Flash · OpenCode | laufend | – | alles |
| 16 | Deploy, PWA-Präsentationsmodus, Recht | Hydrogen · Antigravity | M6 | 14 | 17 |
| 17 | Abschluss-QA auf Geräten | Neon · Antigravity | M6 | 14, 16 | – |

---

## 01 · Fundament & Repo-Umbau — Neon · Antigravity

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

## 02 · Look-Spike — Carbon · Antigravity + Blender-MCP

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

## 03 · Drehbuch & Ink-Dialoge — Neon · AI Studio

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

## 04 · Art-Bible & Referenzbilder — Neon + Nano Banana Pro · AI Studio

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

## 05 · Veo-Referenzvideos für Mocap — du selbst · Gemini-App / Flow

Für jede Bewegung einen Clip erzeugen (Veo 3.1, 8 s, 16:9, **ohne** Kamerabewegung). Ablage: `G:\0_Claude\261127_Oster-App-Vorstellung\mocap_src\<clipname>.mp4` (nicht in Git). Gemeinsamer Prompt-Rahmen:

```text
Static locked-off tripod camera, no camera movement, no cuts. Full body of a single person always fully in frame from head to feet, 3/4 front view, plain evenly lit light-grey studio background, flat neutral lighting, realistic natural human motion at real-time speed, plain loose ankle-length linen tunic with sleeves above the wrists so arms and legs are clearly readable, barefoot or simple sandals. 8 seconds. ACTION: <AKTION>
```

| Clipname | `<AKTION>` |
|---|---|
| messenger_talk_urgent_01 | A breathless woman who has just run home tells someone in front of her something overwhelming; she gestures with both open hands, shifts her weight, touches her chest, looks at the listener urgently. |
| messenger_talk_urgent_02 | Same woman, calmer but trembling with emotion, explaining with small hand gestures, briefly covering her mouth, then reaching out with one hand. |
| messenger_turn_to_camera | A woman talking to someone on her left turns her head and upper body toward the camera, as if noticing an onlooker, then speaks directly to the camera with pleading open hands. |
| listener_frozen_breath | A man in work clothes stands completely still, frozen in shock, arms hanging, only breathing visibly, tiny weight shift, blinking. |
| listener_look_down_up | The frozen man slowly looks down to his right at the ground, pauses, then slowly raises his head and looks calmly straight into the camera. |
| carpenter_plane_loop | A carpenter at waist height pushes a wooden hand plane along a board with both hands in repeated strokes, leaning into each stroke. (Imagine the board on an invisible workbench.) |
| carpenter_look_up_skeptical | The carpenter pauses planing, looks up skeptically at the camera, says something gruffly, then nods and resumes. |
| well_draw_water | A woman pulls a rope hand over hand to lift a bucket from a well in front of her, then tips the bucket into a clay jar. |
| well_chat_laugh | Two-sided casual chat: a woman standing with a clay jar on her hip talks animatedly to someone beside her and laughs heartily, head tilting back. |
| grain_sort_loop | A woman kneeling on the ground sorts grain from a basket in front of her with both hands, picking out small stones. |
| passerby_walk | A man walks at a relaxed everyday pace from left to right across the frame and back, carrying nothing. |
| passerby_walk_basket | A woman walks across the frame carrying a basket on her head, steadying it with one hand. |

> [!TIP]
> Pro Clip 2–3 Varianten erzeugen und den mit den saubersten Füßen/Händen behalten. Clips mit Schnitt oder Kamerafahrt verwerfen.

## 06 · Stimmen & Lippensync-Pipeline — Hydrogen · Antigravity

```text
Projekt ostern-live.de (g:\0_Claude\261127_Oster-App-Vorstellung). Lies docs/PROJEKT_BIBEL.md (§5, §9) und pipeline/TOOLS.md. git pull --rebase.
Eingaben: content/scenes/hof-am-brunnen/regie_tts.json (freigegeben) und dialog.ink.
Der Gemini-API-Key liegt in .env als GEMINI_API_KEY (NIE committen, NIE ausgeben).

1. Schreibe pipeline/generate_voices.py (ersetzt das alte scripts/generate_voices.py):
   - Nutzt die Gemini-API (google-genai SDK) mit dem aktuell besten TTS-Modell (prüfe die offizielle Doku/Modellliste, z. B. gemini-2.5-pro-preview-tts oder neuer; fallback auf Flash-TTS bei Quota-Grenze, mit Rate-Limit-Retry).
   - Pro Zeile: Stimme des Sprechers + Regieanweisung + Inline-Tags aus regie_tts.json. Deutsch.
   - Modus --casting: erzeugt für jeden Sprecher mit seiner ersten Zeile alle 3 Kandidatenstimmen nach pipeline/out/casting/ und STOPPT. (Der Projektleiter wählt dann die Stimmen; Ergebnis in content/scenes/hof-am-brunnen/casting.json.)
   - Modus normal: alle Zeilen mit den gewählten Stimmen; 2 Takes pro Zeile in pipeline/out/takes/, automatische Wahl des Takes, dessen Dauer näher an zielDauerSek liegt; Override per casting.json möglich.
2. Nachbearbeitung per ffmpeg: Stille trimmen (max. 120 ms Rand), Loudness-Normalisierung auf -18 LUFS (Dialog), Mono, 48 kHz, KEIN künstlicher Hall (Raumklang entsteht in der Engine), Export MP3 96 kbit/s nach public/scenes/hof-am-brunnen/audio/voices/<id>.mp3.
3. Lippensync: pipeline/lipsync.mjs ruft Rhubarb (-r phonetic, mit Dialogtext als --dialogFile) pro Zeile auf und schreibt <id>.lipsync.json (Mundformen A-H, X mit Zeitstempeln).
4. Erzeuge voices_manifest.json laut Bibel §9 (id, speaker, text, file, duration, emotion, source:"gemini-tts").
5. pipeline/compile_ink.mjs ausführen → public/scenes/hof-am-brunnen/dialog.json; prüfe, dass jede audio-ID im Ink eine Datei hat und umgekehrt (Fehlerliste).
6. Ambient: Lege public/scenes/hof-am-brunnen/audio/ambient/ an und schreibe pipeline/AMBIENT_SOURCING.md mit einer konkreten Liste benötigter Sounds (Hofgemurmel ohne verständliche moderne Sprache, Wasserstrahl in Steintrog, Brunnenseil/Eimer, Hühner, Ziege, Hobeln, Klopfen, Schritte auf Erde, Stoff im Wind) und je 2 konkreten Quellen-Links (Freesound CC0 oder Sonniss GDC-Bundle). Downloads, die einen Login erfordern, NICHT umgehen – liste sie für den Projektleiter auf. Bereits heruntergeladene Rohdateien aus pipeline/in/ambient/ zu nahtlosen Loops (Crossfade) schneiden, -24 LUFS, OGG+MP3, ambient_manifest.json erzeugen.
7. Alles in docs/CREDITS.md eintragen. Commit "audio:" und push.
Bericht: Tabelle aller Zeilen (id, Sprecher, Dauer), Casting-Dateien zum Anhören, offene Ambient-Downloads.
```

## 07 · Umgebung komplett — Carbon · Antigravity + Blender-MCP

```text
Du bist 3D-Environment-Artist für ostern-live.de. Lies docs/PROJEKT_BIBEL.md, docs/ART_BIBLE.md und docs/gates/M0-lookspike/ (freigegebener Look). Sieh dir Konzeptbild.jpg genau an. git pull --rebase.
Arbeite in blender/hof-am-brunnen_master.blend weiter (der Spike-Ausschnitt ist der Qualitätsmaßstab). Nutze das Blender-MCP aktiv und prüfe nach jedem Schritt mit look gegen das Konzeptbild.

1. Blockout in realen Maßen (Hof ca. 18 x 24 m, Häuser 2-3 Geschosse), Layout exakt wie Konzeptbild: Trog vorne rechts, Brunnen Mitte, Werkbank rechts hinten, Getreide-Ecke links, Amphoren links vorne, Wäscheleinen quer, Durchgänge hinten. Exportiere den Blockout sofort als Greybox (public/scenes/hof-am-brunnen/env_greybox.glb) inkl. NAV_*, COL_*, POI_*, SPAWN_Player, CAM_* und AUDIO_* Empties, damit die App-Entwicklung (Prompt 11) damit testen kann. Commit + push.
2. Modulares Architektur-Kit (Wandsegmente, Ecken, Türen, Fenster mit Holzgittern, Stürze, Treppen, Dachbalken, Vordächer), daraus den Hof bauen. Variation: kein Haus gleicht dem anderen.
3. Materialien laut Art-Bible, keine sichtbare Kachelung, Schmutz/Staub/Abnutzung, Wasserflecken unter dem Trog und unter dem auslaufenden Krug.
4. Props laut Konzeptbild und Bibel (Amphoren, Krüge, Körbe, Säcke, Getreide, Werkbank mit Brettern/Spänen/Werkzeug, Brunnen mit Eimer, Seil, Holzgestell, Hocker, Steine, Pflanzen). Wiederholungen als Instanzen. Wäsche und Vordachplanen per Cloth-Sim, gebacken.
5. Tiere: realistische geriggte Ziege + Hühner über search_assets (Sketchfab, Lizenz CC0/CC-BY prüfen, in CREDITS eintragen) oder generate_3d nur nach Rückfrage (kann Credits kosten). Einfache Idle-Loops (Goat_Idle, Chicken_Peck).
6. Licht wie im Spike, Lightmaps auf UV1 für alle ENV_*-Objekte, Bakes in 2K/1K/512 (Atlas, über Nacht ok).
7. Drei Exportstufen (env_low/med/high.glb) über pipeline/optimize_assets.mjs, Budgets aus Bibel §6 mit pipeline/report_budget.mjs einhalten. scene.json aktualisieren, pipeline/validate_scene.mjs muss grün sein.
8. Gate M2: 5 feste Blickpunkte (CAM_Gate_1..5, darunter exakt der Blick des Konzeptbilds) als look-Screenshots UND als Browser-Screenshots über tools/spike-viewer (390x844) neben dem Konzeptbild in docs/gates/M2/. Budget-Protokoll dazu.
9. Nur GLBs, Lightmaps, scene.json, Gate-Dateien committen (keine .blend). Präfix "assets:".
Bericht mit Vergleichsbildern, Budgets, Liste aller Fremd-Assets.
```

## 08 · Hauptfiguren — Carbon · Antigravity + Blender-MCP

```text
Du bist Character-Artist für ostern-live.de. Lies docs/PROJEKT_BIBEL.md (§5, §6, §8), docs/ART_BIBLE.md (Figurenkarten) und die Referenzen in docs/art/refs/characters/ sowie das Ergebnis des Kopf-Tests in docs/gates/M0-lookspike/. git pull --rebase.
Arbeite in blender/characters_master.blend (eigene Datei; später per Link in die Szene). Nutze MPFB2 und das Blender-MCP aktiv, prüfe mit look in Nahaufnahme (Kamera auf 1,62 m, 1,2 m Abstand, 26 mm) gegen die Referenzblätter.

Figuren: NPC_Messenger und NPC_Listener (Nahaufnahme-Qualität, sie sprechen direkt in die Kamera).
1. MPFB2-Basis mit individuellen Proportionen/Gesichtszügen nach Referenzblatt (levantinisch, Alter laut Figurenkarte). Keine generischen MakeHuman-Gesichter: Nase, Wangen, Kiefer, Augenlider, Asymmetrien gezielt modellieren.
2. Haut: Albedo/Normal/Roughness mit Poren, Fältchen, Sonnenbräune, leichte Rötungen; Augen mit Cornea-Glanz und feuchter Lidkante; Zähne/Zunge; Wimpern, Brauen, Haare, Bart als Haarkarten mit Alpha.
3. Kleidung nach Art-Bible: modellieren, Cloth-Sim in Ruhepose für natürlichen Faltenwurf, auf das MPFB2-Skelett skinnen (Gewichte prüfen in Extremposen: Arme hoch, Hände vor Brust, Drehung). Stoff-PBR aus Leinen/Wolle-Referenzen, Staub am Saum, Abnutzung. Botin: Kopftuch + Mantel; Mann: Arbeitstunika mit Gürtel, nasse Flecken am Ärmel (Krug).
4. Gesichts-Shapekeys exakt nach Bibel §5 (viseme_A..H, viseme_X, eyeBlink_L/R, browInnerUp, browDown, mouthSmile, mouthFrown, jawOpen). Teste jede Mundform mit look.
5. LOD0 (<= 35k Tris inkl. Kleidung/Haar) und LOD1 (<= 12k) mit gebackenen Normals; Texturen 2K (LOD0) / 1K (LOD1).
6. Testpose + kurzer Sprechtest (eine Zeile aus public/scenes/hof-am-brunnen/audio/voices/ + lipsync.json, Shapekeys per Skript animiert) – Eevee-Render als MP4 nach docs/gates/M3/.
7. Export: public/scenes/hof-am-brunnen/chars/messenger.glb, messenger_lod1.glb, listener.glb, listener_lod1.glb über pipeline/optimize_assets.mjs (Shapekeys müssen erhalten bleiben!). Im tools/spike-viewer zusammen mit dem Trog anzeigen und Screenshots 390x844 nach docs/gates/M3/.
Commit "assets:" + push. Bericht mit Nahaufnahmen neben Referenzblättern und ehrlicher Einschätzung der Restmängel.
```

## 09 · Hintergrund-NPCs & Tiere — Carbon · Antigravity + Blender-MCP

```text
Fortsetzung von Prompt 08 (gleiche Regeln, gleiche Datei blender/characters_master.blend). Lies docs/ART_BIBLE.md (Figurenkarten). git pull --rebase.
Figuren: NPC_Well_1..3, NPC_Carpenter, NPC_Grain, NPC_Passerby_1..3.
1. Gleiches MPFB2-Skelett wie die Helden (Animationen teilbar). Unterschiedliche Körper, Gesichter, Alter, Kleidung laut Figurenkarten – erkennbar verschiedene Silhouetten auf 8-15 m Distanz.
2. Kleidung per Baukasten (Tuniken, Mäntel, Kopftücher, Gürtel, Schürze des Handwerkers) mit Farbvarianten aus der Art-Bible-Palette; Cloth-Sim in Ruhepose.
3. Visemes auch für sprechende NPCs (Well_1, Carpenter), Blinzeln für alle.
4. LOD0 <= 12k, LOD1 <= 5k, LOD2 <= 2k; Texturen 1K / 512; Texturatlas wo möglich, um Draw Calls zu sparen.
5. Export je Figur nach public/scenes/hof-am-brunnen/chars/ (bzw. public/shared/characters/, wenn szenenübergreifend nutzbar – Passanten!). Budget-Report, scene.json-Einträge ergänzen, validate_scene grün.
6. Gate: Gruppenbild aller 10 Figuren nebeneinander + Szene aus Konzeptbild-Blick mit allen Figuren an ihren POIs, docs/gates/M3/.
Commit "assets:" + push.
```

## 10 · Mocap-Retargeting & Animationen — Carbon · Antigravity + Blender-MCP

```text
Du bist Animator für ostern-live.de. Lies docs/PROJEKT_BIBEL.md (§5, §8). git pull --rebase.
Quelle: Veo-Referenzvideos in mocap_src/ (Liste siehe Dateinamen). Ziel: natürliche, NICHT steife Bewegungen auf dem einheitlichen MPFB2-Skelett.

1. Video-Mocap: Bevorzugt Rokoko Vision (Free, Web – der Projektleiter lädt die Videos dort hoch und legt die FBX nach mocap_fbx/; gib ihm eine genaue Schritt-für-Schritt-Anleitung, falls die FBX noch fehlen). Fallback lokal: GVHMR (Installation auf G:, CUDA, GTX 1070 8 GB) – nur nach Rückfrage installieren.
2. Retargeting in Blender auf das MPFB2-Skelett (Rokoko-Blender-Addon oder eigenes Bone-Mapping per Skript). Cleanup: Fußgleiten entfernen (Foot-Locking), Jitter glätten, Finger aus passenden Mixamo-Handposen ergänzen, Root-Motion für Gehzyklen extrahieren.
3. Loops nahtlos machen. Clip-Namen exakt nach Bibel §5. Zusätzlich Mixamo-Ergänzungen (Idle-Varianten, Gehen) – Mixamo-Download erfordert Login: Liste dem Projektleiter die genauen Animationsnamen auf, nichts umgehen.
4. Hauptfiguren: Messenger_Talk_Urgent_01/02, Messenger_Turn_To_Camera, Listener_Frozen_Breath, Listener_Look_Pitcher. Kopf/Augen-Bones NICHT fest animieren, wo zur Laufzeit Look-At greift (in den Clip-Metadaten dokumentieren).
5. Animationen in die Figuren-GLBs exportieren (oder als geteilte Animations-GLB für das gemeinsame Skelett – entscheide nach Dateigröße und dokumentiere in docs/DECISIONS.md).
6. Gate: pro Held ein 10-s-Eevee-Clip (Animation + Lippensync einer Zeile), plus Kontaktbogen aller Loops, docs/gates/M3/.
Commit "assets:" + push.
```

## 11 · Engine-Refactor, Rendering & Steuerung — Neon · AI Studio

```text
Du bist Lead-Engine-Developer für ostern-live.de. Lies im Repo zuerst docs/PROJEKT_BIBEL.md vollständig (verbindlich) und dann den bestehenden Code in src/ (main.ts ist ein 950-Zeilen-Monolith). Arbeite NUR in src/, index.html, package.json, vite.config.ts, tests/. Assets kommen von anderen Agenten; nutze bis dahin public/scenes/hof-am-brunnen/env_greybox.glb bzw. legacy/.

Ziel: produktionsreife, modulare Engine, auf der später weitere Szenen laufen.
1. Architektur: src/engine (Renderer, Qualitätsstufen, AssetLoader mit Fortschritt/Streaming, SceneRuntime die ausschließlich über scene.json arbeitet, Licht/Lightmaps, LOD-Manager), src/game (Player, Interaction, NPC), src/ui (React 19 + Zustand, nur DOM-UI), src/media (später). Keine Funktion darf verloren gehen; alte Module schrittweise migrieren und löschen.
2. ZENTRALE ENGINE-UHR (kritisch für den HQ-Export in Prompt 13): Alles (AnimationMixer, NPC-Logik, Wasser-Shader, Audio-Scheduling, Handheld-Wackeln) läuft über eine austauschbare Clock (realtime | fixed-step offline). Kein Math.random ohne Seed-RNG, kein performance.now/Date.now in Spiellogik.
3. Renderer: three/webgpu WebGPURenderer mit automatischem WebGL2-Fallback (sauber gekapselt in src/engine/renderer.ts, ausschließlich NodeMaterial/TSL – kein klassisches GLSL-ShaderMaterial; mit Fallback-Schalter auf WebGLRenderer, falls iOS Safari bei captureStream hakt). Lightmaps (uv1, Intensität aus scene.json), Sonne mit Schatten nur für Figuren/dynamische Objekte auf Shadowcatcher, Light-Probe für Figuren, neutrales Tonemapping (AgX oder ACES neutral), KEIN Bloom/DOF/Vignette/Grading. GLB-Loader mit Meshopt + KTX2.
4. Qualitätsstufen exakt nach Bibel §6: Start-Erkennung (detect-gpu + navigator.connection/saveData), Laufzeit-FPS-Regler (zuerst Auflösung, dann Schatten/Post), Tier-abhängige Asset-URLs aus scene.json, progressives Nachladen (erst spielbar ≤ 15 MB, dann Upgrade). Debug-Overlay (?debug=1) mit FPS, Draw Calls, Tris, Tier, Backend (WebGPU/WebGL2).
5. Steuerung nach Bibel §11: Tippen/Klicken auf Boden → Navmesh-Pfad (recast-navigation aus NAV_*-Geometrie), sanfte Beschleunigung, dezenter Zielring; Kollision mit three-mesh-bvh; Gyroskop mit iOS-13+-Permission-Dialog (eigener, freundlicher Erklär-Screen), Wischen als Korrektur/Fallback, Desktop Maus-Drag + versteckt WASD. KEIN Joystick (alten entfernen). Augenhöhe 1,62 m, Handheld-Bewegung, Einstellung "Bewegung reduzieren".
6. Layout: Hochkant Vollbild-Sucher (100dvh, safe-area); Breitbild: Szene vollflächig, außerhalb des 9:16-Streifens backdrop-filter blur(12px) + leichte Entsättigung, mittig realistischer Smartphone-Rahmen (SVG) mit der gesamten UI. Lade-Screen mit Fortschritt, Fehler-Screens (kein WebGL/WebGPU, Gyro verweigert).
7. Startoverlay: "Selbst erkunden & filmen" / "Demo-Clip ansehen (22 Sek.)".
8. Tests: Vitest für Clock, RNG, Tier-Auswahl, Manifest-Parsing (npm run lint, npm run test, npm run build müssen direkt in AI Studio grün sein); schreibe außerdem den Playwright-Smoke-Test (390x844, 1280x720) in tests/e2e (Ausführung erfolgt lokal in Antigravity/OpenCode, falls der AI-Studio-Container kein Chromium hat).
Committe in kleinen Schritten mit Präfix "engine:" / "ui:" auf main. Am Ende: kurze Architektur-Doku docs/ARCHITECTURE.md (Module, Datenfluss, wie man eine neue Szene hinzufügt).
```

## 12 · Dialoge, Audio-Mix & NPC-Verhalten — Neon · AI Studio

```text
Fortsetzung der Engine-Arbeit für ostern-live.de. Lies docs/PROJEKT_BIBEL.md (§9, §11), docs/ARCHITECTURE.md und content/scenes/hof-am-brunnen/drehbuch.md. Arbeite nur in src/ und tests/.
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

## 13 · Aufnahme, HQ-Export, Editor, Archiv, Teilen — Neon · AI Studio

```text
Fortsetzung für ostern-live.de. Lies docs/PROJEKT_BIBEL.md (§10), docs/ARCHITECTURE.md und den bestehenden Code in src/recorder, src/editor, src/archive, src/storage (migrieren nach src/media). Arbeite nur in src/ und tests/.
1. Live-Aufnahme: Auslöser tippen = Start/Stopp, halten = Aufnahme solange gehalten, max. 20 s, Fortschrittsring. Fester 720x1280-Compositing-Canvas (auch im Breitbild), MediaRecorder (video/mp4;codecs=avc1,mp4a bevorzugt, Fallback webm), Audio über MediaStreamDestination aus dem Mixer.
2. Parallel Replay-Protokoll aufzeichnen (Bibel §10): pro Frame Kamera-Pose, Clock-Zeit, alle Dialog-/Audio-Ereignisse, NPC-Zustände/Seeds, Zoomstufe. Kompakt speichern (IndexedDB zusammen mit dem Video).
3. HQ-Export: Szene mit der Offline-Clock deterministisch neu abspielen, Ultra-Preset (1080x1920, 2x Supersampling, Schatten 4096 weich, GTAO hoch, SSR auf Wasser, 8 jitterte Subframes pro Frame akkumuliert, LOD0 + 2K-Texturen nachladen), Frames per WebCodecs VideoEncoder (H.264 High) encodieren, Audio per OfflineAudioContext aus denselben Ereignissen neu mischen (AAC über AudioEncoder, Fallback: Opus/WebM nur wenn AAC nicht verfügbar), Mux mit Mediabunny zu MP4. Fortschrittsbalken + Restzeit, abbrechbar, Hintergrund-fähig, Speicher schonend (Frame-für-Frame, kein Zwischenspeichern aller Frames). Feature-Detection mit sauberem Fallback (dann HQ = Live-Video mit eingebrannten Overlays).
4. Editor (über geloopter Vorschau): Text-Tool "Aa" mit 3 Schriftstilen (OFL-Fonts, lokal gebündelt), frei verschieb-/skalier-/drehbar per Touch; Sticker ("08:14 Uhr", "📍 Jerusalem · Hof am Brunnen", "Alle machen einfach weiter…"); Originalton an/aus; Untertitel-Burn-in an/aus; einfacher Trimmer. Overlays werden in Live- UND HQ-Export identisch eingebrannt (gleicher Overlay-Renderer).
5. Archiv "Deine Storys" (IndexedDB via idb): Vorinstallierte Beispiel-Story (Demo), Story-Player mit Fortschrittsbalken, Tap links/rechts, Halten = Pause; pro Story Buttons "HQ-Version erstellen" und "Für WhatsApp-Status speichern/teilen" (navigator.share({files}) wenn canShare, sonst Download). Speicherverbrauch anzeigen, Löschen.
6. Tests: Vitest für Replay-Serialisierung, Determinismus (zweimal offline gerendert → identische Kamera-/Zustandsfolge), Overlay-Layout (npm run lint, npm run test, npm run build in AI Studio ausführen); Playwright-E2E-Testdatei (aufnehmen → Editor → speichern → Archiv) in tests/e2e anlegen (lokale Ausführung, falls AI Studio kein Chromium hat).
Commits "media:"/"ui:" auf main.
```

## 14 · Integration, Demo-Clip & MP4 — Neon · Antigravity

```text
Projekt ostern-live.de (g:\0_Claude\261127_Oster-App-Vorstellung). Lies docs/PROJEKT_BIBEL.md, docs/ARCHITECTURE.md, content/scenes/hof-am-brunnen/demo_timeline.md. git pull --rebase. Meilenstein M5.
1. Integration: Alle finalen Assets (env_*, chars/*, Animationen, Voices, Lipsync, Ambient, dialog.json) in scene.json verdrahten, validate_scene grün, alle Tiers laden. Fehlende/abweichende Node- oder Clip-Namen als Liste an den zuständigen Bereich melden (docs/reviews/integration_M5.md) statt Assets eigenmächtig umzubauen.
2. Demo-Choreografie: public/scenes/hof-am-brunnen/demo_timeline.json (Kamera-Keyframes über CAM_*/POI_*, Ereignisse: Dialogzeilen, Sticker, Endtafel). Der In-App-Demo-Clip läuft live in der Engine (Startoverlay + Beispiel-Story im Archiv). Endbildschirm: "Nochmal ansehen", "Als WhatsApp-Status herunterladen", "Jetzt selbst spielen". Handheld-Bewegung natürlich, kein Kinoschwenk.
3. MP4-Export über den HQ-Pfad: pipeline/render_demo.mjs startet die App per Playwright (channel "chrome", headed, WebGPU aktiv; Fallback WebGL2), löst den HQ-Export der Demo-Timeline aus und speichert exports/ostern-live-demo-9x16.mp4 (1080x1920, 30 fps, H.264 High yuv420p, AAC 48 kHz, -14 LUFS integriert, faststart). Kopie (720x1280, kleinere Bitrate) nach public/scenes/hof-am-brunnen/demo/ für die Beispiel-Story.
4. Prüfen: ffprobe (Codec, Auflösung, Dauer 22 s ±0,3, fps), Audio-Video-Sync an 3 Stellen (Lippen vs. Ton), 6 Kontaktbilder nach docs/gates/M5/.
5. Playwright-Verifikation 390x844 und 1280x720: Startoverlay, Gehen per Tippen, Dialog mit Botin + Mann + Brunnenfrau + Handwerker (alle Charisma-Antworten), Aufnahme → Editor → Archiv → HQ-Export. Screenshots + Performance-Trace (FPS, Draw Calls) je Tier nach docs/gates/M5/.
Commit "pipeline:"/"content:" + push. Bericht mit Kontaktbildern, Messwerten, offenen Mängeln (priorisiert).
```

## 15 · Review & Tests (nach jedem größeren Push) — DeepSeek v4.1 Flash · OpenCode

```text
Du bist Code-Reviewer und Test-Engineer für ostern-live.de (Repo im aktuellen Ordner). Führe git pull --rebase aus. Lies docs/PROJEKT_BIBEL.md und docs/ARCHITECTURE.md (falls vorhanden).
Prüfe alle Commits seit dem letzten Review (Tag "reviewed/<datum>" bzw. die letzten 20 Commits):
1. Verstöße gegen die Bibel: verbotene Effekte (Bloom, DOF, Vignette, Grading, Nebel), Joystick-Reste, Math.random/performance.now in Spiellogik (bricht HQ-Determinismus), Asset-Pfade außerhalb von scene.json, falsche Node-/Clip-/Audio-Namen, API-Keys oder Secrets im Code, Dateien > 25 MB.
2. Codequalität: TypeScript-Fehler, Memory-Leaks (nicht disposed Geometrien/Texturen/AudioNodes, Event-Listener), unbehandelte Promise-Fehler, iOS-Safari-Fallstricke (Audio-Unlock, DeviceOrientation-Permission, MediaRecorder-MIME), Barrierefreiheit (Untertitel, Bewegung reduzieren).
3. Führe npm run lint, npm run test, npm run build aus.
4. Schreibe fehlende Vitest-Tests für neue Logik (nur in tests/**), keine Änderungen an src/.
5. Ergebnis als docs/reviews/review_<YYYY-MM-DD>.md: Tabelle (Datei:Zeile, Schweregrad hoch/mittel/niedrig, Problem, konkreter Fix-Vorschlag). Hohe Funde zuerst.
Commit nur tests/** und docs/reviews/** mit Präfix "review:", setze den Tag reviewed/<datum>, push.
```

## 16 · Deploy, PWA-Präsentationsmodus & Recht — Hydrogen · Antigravity

```text
Projekt ostern-live.de. Lies docs/PROJEKT_BIBEL.md (§2 Hosting). git pull --rebase. Meilenstein M6.
1. PWA mit vite-plugin-pwa: Manifest (Name, Icons, standalone, portrait), Service-Worker mit Precache für App-Shell; Szenen-Assets per Runtime-Cache. "Präsentationsmodus" (Einstellungsmenü + URL ?praesentation=1): lädt ALLE Assets der High-Stufe vorab mit Fortschrittsanzeige und meldet "Bereit – funktioniert jetzt offline".
2. Cloudflare: Anleitung + Skripte für Cloudflare Pages (App) und R2 (große Assets unter assets.ostern-live.de, CORS, Cache-Header immutable mit Hash-Dateinamen). wrangler-Konfiguration ins Repo; Logins/Tokens führt der Projektleiter selbst aus – Schritt-für-Schritt-Anleitung in docs/DEPLOY.md. Cloudflare Web Analytics (cookielos) einbinden.
3. Recht: Seiten "Impressum", "Datenschutz", "Credits" in der App (Inhalte für Impressum/Datenschutz als Vorlagen mit klar markierten Platzhaltern; Credits automatisch aus docs/CREDITS.md generiert). Hinweis: keine Cookies, Storys bleiben lokal, Gemini-/Veo-Nutzung transparent.
4. Kleine Landingpage (/) mit Teaser-MP4, "Demo starten" und Kontakt für Unterstützer; die App selbst unter /hof-am-brunnen (Routing so, dass weitere Szenen /<sceneId> bekommen).
5. Lighthouse-Lauf (mobile) und Bericht in docs/gates/M6/.
Commit "pipeline:"/"ui:" + push.
```

## 17 · Abschluss-QA auf echten Geräten — Neon · Antigravity

```text
Projekt ostern-live.de, Meilenstein M6. Lies docs/PROJEKT_BIBEL.md (§6, §12) und alle Berichte in docs/reviews/ und docs/gates/. git pull --rebase.
1. Starte den Dev-Server mit lokalem HTTPS (@vitejs/plugin-basic-ssl, host true) und gib dem Projektleiter die WLAN-URL + Anleitung für Chrome Remote Debugging (Android) und Safari Web Inspector (iPhone).
2. Erstelle docs/gates/M6/geraete_checkliste.md: pro Gerät (Mittelklasse-Android, iPhone ≥ 12, Desktop) alle Prüfpunkte: Ladezeit bis spielbar, FPS je Tier, Gyro-Permission, Tippen-zum-Gehen, alle Dialoge, Untertitel, Audio-Fokus, Aufnahme, Editor, Archiv, HQ-Export-Dauer, WhatsApp-Teilen, Breitbild-Rahmen, Präsentationsmodus offline.
3. Werte die vom Projektleiter gemeldeten Ergebnisse/Remote-Traces aus, behebe Fehler in src/ (kleine Fixes direkt; größere als priorisierte Aufgabenliste für AI Studio in docs/reviews/qa_M6.md).
4. Finale Messwerte (Download-Größen je Tier, FPS, Speicher) gegen Bibel §6, Demo-MP4 erneut prüfen.
5. Übergabe-Übersicht in README.md: Startbefehl fürs Handy, Ort der Demo-MP4, wie Stimmen durch echte Aufnahmen ersetzt werden (Datei + pipeline/lipsync), wie eine neue Szene angelegt wird.
Commit + push.
```
