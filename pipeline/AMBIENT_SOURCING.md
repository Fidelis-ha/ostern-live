# Ambient & Foley Sourcing – Szene „Hof am Brunnen“ (`hof-am-brunnen`)

> **Ziel:** Authentische, historisch plausible Alltagsklänge für einen Jerusalemer Wohnhof (1. Jh.) – **frei von moderner Sprache, Motoren, Sirenen, Metallgeschirr-Klirren oder Musik** (`docs/PROJEKT_BIBEL.md` §1 & §9).  
> **Lizenz-Regel:** Ausschließlich **CC0 (Public Domain)** (z. B. Freesound CC0) oder **Sonniss GDC Game Audio Bundle** (lebenslange kommerzielle Royalty-Free-Lizenz, keine Namensnennung nötig, kein KI-Training). Keine NC-/Non-Commercial-Dateien.

---

## Arbeitsablauf (Manueller Download durch Projektleiter → Automatische Loop-Verarbeitung)

1. **Wichtig (Login-Schutz):** Auf **Freesound.org** erfordert der Original-Download (WAV/FLAC/AIFF) einen kostenlosen Account-Login. Logins werden von Agenten **nicht umgangen** – bitte die gewünschten Dateien manuell herunterladen und in `pipeline/in/ambient/` ablegen.
2. **Sonniss GDC Bundle:** Unter [sonniss.com/gameaudiogdc](https://sonniss.com/gameaudiogdc) bzw. [gdc.sonniss.com](https://gdc.sonniss.com/) stehen die kostenfreien Jahres-Archive direkt (ohne Paywall, via Direkt-Download oder Torrent) zur Verfügung.
3. **Ablage-Dateinamen:** Jede heruntergeladene Rohdatei (`.wav`, `.flac`, `.aiff`, `.mp3` oder `.ogg`) mit dem unten angegebenen **Zieldateinamen** in `pipeline/in/ambient/` speichern (z. B. `pipeline/in/ambient/water_spill.wav`).
4. **Automatische Loop-Erzeugung starten:**
   ```powershell
   npm run ambient:build
   # oder direkt:
   node pipeline/process_ambient.mjs hof-am-brunnen
   ```
   Das Skript schneidet nahtlose Crossfade-Loops, normalisiert per Zwei-Pass-EBU-R128 auf **-24 LUFS** (Mono für räumliche `AUDIO_*`-Quellen, Stereo für globales Hofgemurmel), exportiert **OGG + MP3** nach `public/scenes/hof-am-brunnen/audio/ambient/` und erzeugt `ambient_manifest.json` passend zu den `AUDIO_*`-Nodes in `env_med.glb`.
5. **Lizenz-Nachweis:** Jede tatsächlich verwendete Quelle danach mit exaktem Urheber & URL in `docs/CREDITS.md` eintragen.

---

## Liste der 9 benötigten Ambient- & Foley-Sounds

| # | Sound / Zweck | Rohdateiname in `pipeline/in/ambient/` | Ziel-Loop & GLB-Node (`env_med.glb`) | Quelle 1 (Freesound CC0) | Quelle 2 (Freesound CC0 / Sonniss GDC) | Login-Hinweis |
|---|---|---|---|---|---|---|
| **1** | **Hofgemurmel** (ferne Stimmen ohne verständliche moderne Sprache, offener Platz/Markt) | `courtyard_murmur.*` | `courtyard_murmur` (Global `ambient`-Bus, `AUDIO_CourtyardAmbience`) | **kayaker25** – *urbanmarket2* (CC0, unverständliches Markt-Gemurmel im Freien): [freesound.org/people/kayaker25/sounds/831518/](https://freesound.org/people/kayaker25/sounds/831518/) | **Breviceps** – *Busy Room Ambience / Small crowd* (CC0): [freesound.org/people/Breviceps/sounds/460980/](https://freesound.org/people/Breviceps/sounds/460980/) *(Alternativ: **trezz77** – Crowd talking / murmur CC0: [freesound.org/people/trezz77/sounds/546676/](https://freesound.org/people/trezz77/sounds/546676/))* | Freesound: kostenloser Login für Download nötig |
| **2** | **Wasserstrahl in Steintrog** (stetiges Auslaufen des umgekippten Tonkrugs in Stein/Wasser – bleibt bei Trog-Fokus ungeduckt!) | `water_spill.*` | `water_spill_loop` (`AUDIO_WaterSpill`, Zone `WaterTrough`, `preserveInZoneFocus: true`) | **E_A** – *Water Fountain* (CC0, stetiges Plätschern im Steinbecken): [freesound.org/people/E_A/sounds/188887/](https://freesound.org/people/E_A/sounds/188887/) | **Breviceps** – *Water Pouring Out of Bucket* (CC0): [freesound.org/people/Breviceps/sounds/512537/](https://freesound.org/people/Breviceps/sounds/512537/) *(Alternativ Sonniss GDC Water/Fountain-Ordner: [sonniss.com/gameaudiogdc](https://sonniss.com/gameaudiogdc))* | Freesound: Login nötig · Sonniss: ohne Login |
| **3** | **Brunnenseil / Eimer** (Hanfseil-Knarzen + Wassereimer am Hofbrunnen) | `well_rope_bucket.*` | `well_rope_bucket_loop` (`AUDIO_Well`, Zone `CourtyardWell`) | **indirect** – *Bucket drop into the well with water spilling (Far)* (CC0, Profil-Suche „Bucket drop into the well“): [freesound.org/people/indirect/sounds/](https://freesound.org/people/indirect/sounds/) | **6polnic** – *hamp rope creaks* (CC0, Profil-Suche „rope“): [freesound.org/people/6polnic/sounds/](https://freesound.org/people/6polnic/sounds/) *(sowie **wormer2** – Water splash, emptying a bucket 7 CC0: [freesound.org/people/wormer2/sounds/417786/](https://freesound.org/people/wormer2/sounds/417786/))* | Freesound: Login nötig |
| **4** | **Hühner** (ruhiges Picken, leises Gackern am Hofboden) | `chickens.*` | `chickens_loop` (`AUDIO_ChickensGoat`, Zone `CourtyardWell`) | **Breviceps** – *Chicken clucking* (CC0): [freesound.org/people/Breviceps/sounds/456531/](https://freesound.org/people/Breviceps/sounds/456531/) | **chanyatenn** – *chicken sound - clucking.wav* (CC0): [freesound.org/people/chanyatenn/sounds/424076/](https://freesound.org/people/chanyatenn/sounds/424076/) *(Alternativ: **AGFX** CC0 [freesound.org/people/AGFX/sounds/46886/](https://freesound.org/people/AGFX/sounds/46886/))* | Freesound: Login nötig |
| **5** | **Ziege** (dezentes Meckern / Bewegung im Hof, nicht dominant) | `goat.*` | `goat_loop` (`AUDIO_ChickensGoat`, Zone `CourtyardWell`) | **beskhu** – *goat.aif* (CC0, Profil-Suche „goat“): [freesound.org/people/beskhu/sounds/](https://freesound.org/people/beskhu/sounds/) | **Sonniss GDC Game Audio Bundle** (Kategorie *Farm Animals / Livestock / Goat*): [gdc.sonniss.com](https://gdc.sonniss.com/) *(Alternativ Freesound CC0-Filter: [freesound.org/search/?q=goat+bleat&f=license:%22Creative+Commons+0%22](https://freesound.org/search/?q=goat+bleat&f=license:%22Creative+Commons+0%22))* | Freesound: Login nötig · Sonniss: ohne Login |
| **6** | **Hobeln** (Handhobel über trockenes Holz an der Schreiner-Werkbank) | `carpenter_plane.*` | `carpenter_plane_loop` (`AUDIO_Carpenter`, Zone `CarpenterBench`) | **DeqstersLab** – Pack *„A Close Shave – The Sounds of Hand Tool Woodworking“* (CC0, Hand-/Blockhobel-Aufnahmen): [freesound.org/people/DeqstersLab/](https://freesound.org/people/DeqstersLab/) | **Sonniss GDC Game Audio Bundle** (Kategorie *Woodworking / Workshop / Hand Tools*): [sonniss.com/gameaudiogdc](https://sonniss.com/gameaudiogdc) *(Alternativ Freesound CC0-Filter: [freesound.org/search/?q=wood+plane+hand&f=license:%22Creative+Commons+0%22](https://freesound.org/search/?q=wood+plane+hand&f=license:%22Creative+Commons+0%22))* | Freesound: Login nötig · Sonniss: ohne Login |
| **7** | **Klopfen** (Holzhammer / Klopfen auf Holzbrett & Türzapfen) | `carpenter_knock.*` | `carpenter_knock_loop` (`AUDIO_Carpenter`, Zone `CarpenterBench`) | **Flem0527** – *Knocking on Wood Door (1)* (CC0): [freesound.org/people/Flem0527/sounds/629987/](https://freesound.org/people/Flem0527/sounds/629987/) | **deraj** – *hammering or knocking sound* (CC0): [freesound.org/people/deraj/sounds/202231/](https://freesound.org/people/deraj/sounds/202231/) *(Alternativ: **Breviceps** – Wooden Thud Mono CC0 über [freesound.org/people/Breviceps/](https://freesound.org/people/Breviceps/))* | Freesound: Login nötig |
| **8** | **Schritte auf Erde** (trockene gestampfte Erde & kleine Steinchen, Sandalen/Foley) | `footstep_earth.*` | `footstep_earth` (`ui`-Bus, Einzelschritt / One-Shot, `loop: false`) | **PotatokingXII** – *Footsteps Dirt Gravel* (CC0, Profil-Suche „Footsteps Dirt Gravel“): [freesound.org/people/PotatokingXII/sounds/](https://freesound.org/people/PotatokingXII/sounds/) | **jedg** – *Footsteps outdoors gravel.wav* (CC0, Profil-Suche „Footsteps outdoors gravel“): [freesound.org/people/jedg/sounds/](https://freesound.org/people/jedg/sounds/) *(Alternativ Sonniss GDC *Footsteps Dirt/Gravel*: [gdc.sonniss.com](https://gdc.sonniss.com/))* | Freesound: Login nötig · Sonniss: ohne Login |
| **9** | **Stoff im Wind** (sanftes Rascheln der Wäscheleinen & Sonnensegel im Morgenwind) | `cloth_wind.*` | `cloth_wind_loop` (`AUDIO_CourtyardAmbience`, subtiles Leinen-Flattern) | **bmacphail** – *Tent Fabric Flapping in Wind Ambient.wav* / *Light Wind* (CC0, Profil-Suche „Tent Fabric“): [freesound.org/people/bmacphail/sounds/](https://freesound.org/people/bmacphail/sounds/) | **RichieMcMullen** – *flag_flap_4.wav* (CC0, Profil-Suche „flag_flap“): [freesound.org/people/RichieMcMullen/sounds/](https://freesound.org/people/RichieMcMullen/sounds/) *(Alternativ Sonniss GDC *Cloth / Wind / Fabric*: [sonniss.com/gameaudiogdc](https://sonniss.com/gameaudiogdc))* | Freesound: Login nötig · Sonniss: ohne Login |

---

## Offene Downloads für den Projektleiter (Checkliste)

Stand der Prüfung in `pipeline/in/ambient/`: **0 von 9 Rohdateien vorhanden.**

- [ ] `pipeline/in/ambient/courtyard_murmur.wav` (Hofgemurmel ohne verständliche moderne Sprache – Freesound Login oder Sonniss GDC)
- [ ] `pipeline/in/ambient/water_spill.wav` (Wasserstrahl / Auslaufen in Steintrog)
- [ ] `pipeline/in/ambient/well_rope_bucket.wav` (Brunnenseil & Wassereimer)
- [ ] `pipeline/in/ambient/chickens.wav` (Hühner-Picken / Gackern)
- [ ] `pipeline/in/ambient/goat.wav` (Ziege, dezent)
- [ ] `pipeline/in/ambient/carpenter_plane.wav` (Handhobel auf Holz)
- [ ] `pipeline/in/ambient/carpenter_knock.wav` (Klopfen / Holzhammer)
- [ ] `pipeline/in/ambient/footstep_earth.wav` (Einzelschritt auf trockener Erde/Steinchen)
- [ ] `pipeline/in/ambient/cloth_wind.wav` (Stoff / Leinen im leichten Morgenwind)

> **Prüfhinweis vor dem Download:** Auf jeder Freesound-Seite kurz rechts auf das Lizenz-Badge (**Creative Commons 0**) achten und bei Gemurmel-Aufnahmen kurz probehören, dass keine modernen Wörter (Englisch/Deutsch/Handy/Verkehr) verständlich hervortreten. Falls nötig, dämpft `pipeline/process_ambient.mjs` das Hofgemurmel optional sanft in den Höhen (natürlicher Fernabstand).
