# ostern-live.de – Asset- & Lizenz-Inventur (CREDITS)

> Stand: 14.12.2026 (Meilenstein M3 – Hero-Charaktere `NPC_Messenger` & `NPC_Listener` per `DEC-014` 100 %-Open-Source-Pipeline, inkl. Mini-Gate, 16-Shapekey-/Extremposen-Audit, Eevee-Sprechtest & Hardware-WebGPU-Gate M3).
> Gemäß `docs/PROJEKT_BIBEL.md` §12 muss jedes neue Fremd-Asset vor Abschluss eines Meilensteins mit Quelle und Lizenz hier eingetragen werden.

---

## 1. 3D-Figuren & MPFB2 / MakeHuman Asset-Packs (`blender/`, `G:\tools\mpfb2_data\`)

| Asset / Paket | Pfad | Quelle / Urheber | Lizenz | Status |
|---|---|---|---|---|
| **MPFB2 Extension** (Build `20261010`) | Blender 5.3 Extension (`bl_ext.blender_org.mpfb`) | MakeHuman Community (`extensions.blender.org`) | AGPL-3.0 (Plugin-Code; erzeugte/CC0-Assets frei nutzbar) | Geprüft |
| **MakeHuman System Assets CC0** (`makehuman_system_assets_cc0.zip`) | `blender/mh_cc0_packs/makehuman_system_assets_cc0/`, `G:\tools\mpfb2_data\` | MakeHuman Community (`makehumancommunity.org`) | **CC0 1.0** (laut `packs/makehuman_system_assets.json`) | Geprüft |
| **Eyebrows 01 CC0** (`eyebrows01_cc0.zip`) | `blender/mh_cc0_packs/eyebrows01_cc0/`, `G:\tools\mpfb2_data\` | Mindfront (`makehumancommunity.org/node/1964` ff.) | **CC0 1.0** (laut `packs/eyebrows01.json`) | Geprüft |
| **Faceunits 01 (ARKit)** (`faceunits01.zip`) | `blender/mh_cc0_packs/faceunits01/`, `G:\tools\mpfb2_data\` | Mika Suominen (MakeHuman Community) | **CC0 1.0** (laut `packs/faceunits01.json`) | Geprüft |
| **Visemes 01** (`visemes01.zip`) | `blender/mh_cc0_packs/visemes01/`, `G:\tools\mpfb2_data\` | Mika Suominen (MakeHuman Community) | **CC0 1.0** (laut `packs/visemes01.json`) | Geprüft |
| **Rohdaten `blender/mpfb_data/`** (`base.obj`, `*.target.gz`, `brown_eye.png`, `mpfb_*.jpg`, `sss.png`) | `blender/mpfb_data/` | MakeHuman / MPFB2 Base Data | **CC0 1.0** (MPFB2/MakeHuman CC0-Daten) | Legacy-Ablage; ab M1 über echte MPFB2-Extension ersetzen |

## 2. M0 Look-Spike – Poly Haven & MPFB2 CC0-Assets (`public/scenes/hof-am-brunnen/spike/`, `blender/hof-am-brunnen_master.blend`)

| Asset | Pfad / Verwendung | Quelle / Urheber | Lizenz | Status |
|---|---|---|---|---|
| **HDRI `qwantani_morning_puresky`** (2K) | `blender/spike_tex/qwantani_morning_puresky_2k.hdr` (Cycles-Weltlicht, Lightmap-Bake & SH-LightProbe) | Jarod Guest – `https://polyhaven.com/a/qwantani_morning_puresky` | **CC0 1.0** | Geprüft (M0) |
| **PBR-Textur `rock_surface`** (2K) | Kalkstein-Quadermauerwerk (`MAT_Limestone`), Wassertrog (`MAT_TroughStone`), Tonkrug-Feinkorn (`MAT_TerracottaClay`) | Amal Kumar – `https://polyhaven.com/a/rock_surface` | **CC0 1.0** | Geprüft (M0) |
| **PBR-Textur `plaster_stone_wall_02`** (2K) | Kalkmörtel-Kern (`MAT_LimeMortar`) & Kalkstein-Mikrostruktur | Charlotte Baglioni – `https://polyhaven.com/a/plaster_stone_wall_02` | **CC0 1.0** | Geprüft (M0) |
| **PBR-Textur `dirt`** (2K) | Gestampfte, staubige Hoferde mit Steinchen (`MAT_DustyEarth`) | Charlotte Baglioni – `https://polyhaven.com/a/dirt` | **CC0 1.0** | Geprüft (M0) |
| **PBR-Textur `plank_flooring_03`** (2K) | Verwittertes Holzvordach, Holzsturz, Tür & Fenstergitter (`MAT_WeatheredTimber`) | Jenelle van Heerden, Matterfield – `https://polyhaven.com/a/plank_flooring_03` | **CC0 1.0** | Geprüft (M0) |
| **PBR-Textur `riet_01`** (2K) | Geflochtene Körbe (`PROP_Basket_1`, `PROP_Basket_2`, `MAT_WovenWicker`) | Rob Tuytel – `https://polyhaven.com/a/riet_01` | **CC0 1.0** | Geprüft (M0) |
| **MPFB2 Sub-Assets `NPC_Messenger` (Büste)** | `messenger_bust_{low,med,high}.glb` (`young_caucasian_female2`, `middleage_caucasian_female`, `eyes/high-poly`, `eyelashes02`, `eyebrow002`, `ponytail01`, `teeth_shape01`, `tongue01`, `faceunits01`, `visemes01`) | MakeHuman Community / Mika Suominen (`makehumancommunity.org`) | **CC0 1.0** | Geprüft (M0) |
| **Eigenmodellierte M0-Geometrie & Prozedur-Leinen** | `ENV_*`, `PROP_SpilledPitcher`, `PROP_Basket_1..2`, `NPC_Messenger_Headscarf`, `NPC_Messenger_Tunic` | Eigenwerk in Blender 5.3 (`hof-am-brunnen_master.blend`) | Projektlizenz (MIT) | Geprüft (M0) |

## 2b. M0.5 Korrektur-Spike – Neue CC0-Assets (`DEC-012` Option A, 0 € & GitHub-kompatibel)

| Asset | Pfad / Verwendung | Quelle / Urheber | Lizenz | Status |
|---|---|---|---|---|
| **Blender Studio Human Base Meshes Bundle v1.0.0** (`GEO-head_animation_realistic`, `GEO-body_female_realistic`, `Jaw - Realistic`) | `G:\tools\blender_human_base_meshes\human_base_meshes_bundle.blend` → `NPC_Messenger` Master-Figur (`messenger_master_{low,med,high}.glb`, eigene 1:1 2K-Kopf-UV, 58-Bone-Master-Skelett, 16 Rhubarb/ARKit-Shapekeys) | Blender Studio – `https://download.blender.org/demo/bundles/bundles-3.6/human-base-meshes-bundle-v1.0.0.zip` | **CC0 1.0 Public Domain** (laut Paket-README) | Geprüft (M0.5) |
| **PBR-Textur `plaster_stone_wall_01`** (2K) | Verwitterte Lehmputz-Inseln (`#AE9E8B`, `ENV_WallClayPlaster`) & Innenraum-Putz (`ENV_RoomInterior`) | Charlotte Baglioni – `https://polyhaven.com/a/plaster_stone_wall_01` | **CC0 1.0** | Geprüft (M0.5) |
| **PBR-Textur `reed_roof_04`** (2K) | Warm geflochtene Strohkörbe mit ausgefransten Rändern (`PROP_Basket_1`, `PROP_Basket_2`) & loses Stroh (`PROP_StrawDebris`) | Rob Tuytel – `https://polyhaven.com/a/reed_roof_04` | **CC0 1.0** | Geprüft (M0.5) |
| **PBR-Textur `rough_linen`** (2K) | Handgewebtes Leinen für Kopftuch, Innenhaube & Tunika (`NPC_Messenger_Headscarf`, `NPC_Messenger_InnerCap`, `NPC_Messenger_Tunic`) | Rico Cilliers (colormass) – `https://polyhaven.com/a/rough_linen` | **CC0 1.0** | Geprüft (M0.5) |
| **PBR-Textur `hessian_380`** (2K) | Grobe Woll-/Sackleinen-Webstruktur für Überwurf (`NPC_Messenger_Coat`) & gewebten Gürtel (`NPC_Messenger_Belt`) | Rico Cilliers (colormass) – `https://polyhaven.com/a/hessian_380` | **CC0 1.0** | Geprüft (M0.5) |
| **PBR-Textur `brown_leather`** (2K) | Ledersandalen (`NPC_Messenger_Sandals`) | Rob Tuytel – `https://polyhaven.com/a/brown_leather` | **CC0 1.0** | Geprüft (M0.5) |
| **Gebackene M0.5-Maps & Eigen-Geometrie** | Lokale Trog-Reflection-Probe (`trough_reflection_probe.ktx2`), Objekt-AO-Maps (`PROP_SpilledPitcher`, `PROP_Basket_1..2`, `NPC_Messenger_*`), 2K-1:1-Haut-/Iris-/Haarkarten-Maps, Türinnenraum, Wasserstrahl/Spritzwasser, Kleidung & 58-Bone-Rig | Eigenwerk in Blender 5.3 + Cycles (`hof-am-brunnen_master.blend`) | Projektlizenz (MIT) | Geprüft (M0.5) |

## 2c. M2 Hof am Brunnen – Vollständige Umgebung, Props, Cloth-Sim, Probes, Lightmaps & Tiere (`public/scenes/hof-am-brunnen/`)

> Alle PBR-Quelltexturen stammen ausschließlich aus den bereits in Abschnitt 2 & 2b geprüften **Poly Haven CC0 1.0**-Paketen (`qwantani_morning_puresky`, `rock_surface`, `plaster_stone_wall_01`, `plaster_stone_wall_02`, `dirt`, `plank_flooring_03`, `reed_roof_04`, `riet_01`, `hessian_380`, `rough_linen`). Es wurden **keine** Non-Commercial-Assets (NC), **keine** Sketchfab-Fremdmodelle und **keine** kostenpflichtigen KI-3D-Generatoren (`generate_3d`) eingesetzt.

| Asset / Paket | Pfad / Verwendung | Quelle / Urheber | Lizenz | Status |
|---|---|---|---|---|
| **Modulares 18×24 m Hof-Architektur-Kit (M2)** | `env_{low,med,high}.glb`, `env_greybox.glb` (10 individuelle 2–3-geschossige Häuser, unregelmäßige Kalksteinquader, Lehmputz-Inseln `#AE9E8B`, abgedunkelte Türinnenräume, glaslose Holzgitter-Fenster, Bögen, Außentreppe, Vordächer, offener Hofbrunnen mit Holzgalgen, M0.5-Wassertrog) | Eigenwerk in Blender 5.3 (`hof-am-brunnen_master.blend`), texturiert mit Poly Haven CC0 (`rock_surface`, `plaster_stone_wall_01/02`, `dirt`, `plank_flooring_03`) | Projektlizenz (MIT) / Texturen **CC0 1.0** | Geprüft (M2) |
| **Hof-Props & GPU-Instanzen (72 `PROP_*`, 39 Basis-Meshes)** | Amphoren, Vorratskrüge, Kochtöpfe, Wasserkrüge, Tonschalen, geflochtene Strohkörbe mit ausgefransten Rändern, Getreidesäcke & Weizenkörner (`wheat_grain_*_512`), Schreiner-Werkbank mit Brettern, Spänen & 1.-Jh.-Werkzeugen, Brunneneimer & Hanfseil, Hocker, Beistelltisch, Steine, Oliven-/Feigen-Laub, loses Stroh | Eigenwerk in Blender 5.3 (`hof-am-brunnen_master.blend`), texturiert mit Poly Haven CC0 (`rock_surface`, `plank_flooring_03`, `reed_roof_04`, `riet_01`, `hessian_380`), prozeduralen Eigenwerk-PBR-Maps (`wheat_grain_{albedo,normal,rough}_512.png`) & Cycles-Objekt-AO-Maps (`UV0`) | Projektlizenz (MIT) / Texturen **CC0 1.0** | Geprüft (M2) |
| **Cloth-Sim-Wäscheleinen & Sonnensegel** | `PROP_Clothesline_Cloth_1..6`, `PROP_RoofCanopy_Cloth_1`, `PROP_Clothesline_Rope_1` (physikalisch simuliert & gebacken; 6 Naturtöne via `linen_weave_neutral_512.png` + glTF-`baseColorFactor`) | Eigenwerk in Blender 5.3 Cloth-Sim (`hof-am-brunnen_master.blend`), Gewebe-Basis Poly Haven CC0 (`hessian_380`, `rough_linen`) + prozedurale neutrale Leinen-Map (`linen_weave_neutral_512.png`) | Projektlizenz (MIT) / Texturen **CC0 1.0** | Geprüft (M2) |
| **Gebackene 4-Atlas-HDR-Lightmaps, L2-SH-Sonde & Lokale Wasser-Reflection-Probes** | `lightmaps/{512,1k,2k}/lm_{ground_hero,west,east,north_south}.ktx2`, `probes/{trough,well}_reflection_probe.{ktx2,hdr}`, `lighting.json` | Eigenwerk in Blender 5.3 + Cycles (`qwantani_morning_puresky` CC0 als Himmelslicht), KTX2 via Khronos `toktx` (Apache-2.0) | Projektlizenz (MIT) / HDRI **CC0 1.0** | Geprüft (M2) |
| **Geriggte & animierte Hoftiere (`ANIMAL_Goat`, `ANIMAL_Chicken_1..3`)** | Anatomisch aufgebaute Ziege (12-Bone-Rig, `Goat_Idle`-Loop) und 3 Hühner (je 7-Bone-Rig, phasenversetzte `Chicken_Peck`-Loops) inkl. prozeduraler Fell-/Gefieder-PBR-Maps (`goat_coat_*_1k.png`, `animal_chicken_*_feather_*_512.png`) | Eigenwerk in Blender 5.3 (`hof-am-brunnen_master.blend`) | Projektlizenz (MIT) | Geprüft (M2) |

## 2d. M3 Hero-Charaktere (`NPC_Messenger` & `NPC_Listener`, `public/scenes/hof-am-brunnen/chars/`, `DEC-014`)

> Strikt 100 % Open-Source, EU- & GitHub-kompatibel gemäß `DEC-012` / `DEC-014`: Kein Hunyuan3D (EU-gesperrt), kein FLAME/SMPL-X/LAM/LHM++ (NC), kein 3DScanStore (NC), kein Meshy/Tripo Free (NC), kein CC4/MetaHuman.

| Asset / Tool | Pfad / Verwendung | Quelle / Urheber | Lizenz | Status |
|---|---|---|---|---|
| **Microsoft TRELLIS (Image-to-3D)** | Lokale Roh-Formvorlagen (`blender/trellis2_raw/`, nicht in Git) für Kopf- & Gewand-Proportionen beider Hero-Figuren (`trellis-community/TRELLIS`) | Microsoft Research (`https://github.com/microsoft/TRELLIS`) | **MIT** | Geprüft (M3) |
| **Marigold V2 (IID Albedo & Normals)** | Lokales Delighting & Oberflächen-Normalen-Extraktion (`blender/trellis2_raw/`, nicht in Git) über `toshas/Marigold-V2` | ETH Zürich / PRS-ETH (`https://github.com/prs-eth/Marigold`) | **Apache-2.0** | Geprüft (M3) |
| **Blender Studio Human Base Meshes Bundle v1.0.0** | Topologie-identisches CC0-Master-Kopf-Mesh (`GEO-head_animation_realistic`, 3.242 Verts, 1:1-2K-Kopf-UV, 16 Rhubarb/ARKit-Shapekeys), `GEO-body_female_realistic`, `GEO-body_male_realistic`, `Jaw - Realistic` in `blender/characters_master.blend` | Blender Studio (`https://download.blender.org/demo/bundles/bundles-3.6/human-base-meshes-bundle-v1.0.0.zip`) | **CC0 1.0 Public Domain** | Geprüft (M3) |
| **Poly Haven CC0 Stoff- & Leder-PBR** (`rough_linen`, `hessian_380`, `brown_leather`) | Grobe Leinen-/Woll-PBR für Kopftuch, Innenhaube, Tuniken (inkl. nasse Krug-Ärmelflecken & Saumstaub), Woll-Überwurf, Schärpe, Hanfseil-Gürtel & Sandalen mit glTF-`baseColorFactor`-Multiply-Tinting & Cycles-Falten-AO | Rico Cilliers / Rob Tuytel (`https://polyhaven.com/`) | **CC0 1.0** | Geprüft (M3) |
| **M3 Hero-GLBs (`LOD0` & `LOD1`) & Eigen-Geometrie** | `public/scenes/hof-am-brunnen/chars/{messenger,messenger_lod1,listener,listener_lod1}.glb` (56-Bone-Master-Rig, 16/16 Bibel-§5-Shapekeys, 2K-Kopf-/1K-Kleidungs-PBR, KTX2 UASTC/ETC1S + Meshopt) | Eigenwerk in Blender 5.3 + Cycles (`blender/characters_master.blend`), optimiert mit `pipeline/optimize_assets.mjs` | Projektlizenz (MIT) / Texturen **CC0 1.0** | Geprüft (M3) |
| **M3 Sprechtest-Video (`07_sprechtest_eevee_messenger_listener.mp4`)** | `docs/gates/M3/07_sprechtest_eevee_messenger_listener.mp4` (Eevee-Render, 8,4 s, 720×1280 9:16) mit Rhubarb-Lip-Sync (`1.14.0` MIT) & lizenzsauberen Gemini-TTS-Casting-Hörproben (`1_Sulafat`, `2_Charon` — kein Edge-TTS!) | Eigenoutput + Rhubarb Lip Sync (MIT) + Google Gemini TTS (AI Studio ToS) | Projektlizenz (MIT) / MIT / Gemini ToS | Geprüft (M3) |

## 2e. M2-Hist Historischer Jerusalem-Umbau 1. Jh. n. Chr. (`DEC-016`, `public/scenes/hof-am-brunnen/`, `docs/gates/M2-historisch/`)

> 100 % Eigenwerk (MIT) auf Basis der bereits in §2 / §2b geprüften **Poly Haven CC0 1.0**-Quelltexturen (`qwantani_morning_puresky`, `rock_surface`, `plaster_stone_wall_01`, `plaster_stone_wall_02`, `dirt`, `plank_flooring_03`, `reed_roof_04`, `hessian_380`, `rough_linen`, `brown_leather`). **Keine** neuen Fremdmodelle, **keine** Non-Commercial-Assets (NC), **kein** `generate_3d`.

| Asset / Paket | Pfad / Verwendung | Quelle / Urheber | Lizenz | Status |
|---|---|---|---|---|
| **Kalibrierte historische Jerusalem-PBR-Maps (`blender/m2_tex/hist_*.png`, als KTX2 eingebettet)** | `hist_paving_ritzpah_*` (Kalkstein-Plattenpflaster), `hist_limewash_tich_*` (frische Pessach-Kalktünche), `hist_herodian_limestone_*` (herodianisches Quadermauerwerk), `hist_keli_even_*` (weiße gedrechselte Kalksteingefäße), `hist_judean_terracotta_*` (fein gerillte judäische Keramik), `hist_basalt_*` (poröser Basalt), `hist_tabun_clay_*` (Lehmbackofen + Ruß), `hist_goathair_*` (grobes Ziegenhaartuch), `hist_{lamb_wool,donkey_coat,dove_plumage}_*` | Eigenwerk-Synthese (NumPy/PIL) abgeleitet aus Poly Haven CC0 (`rock_surface`, `plaster_stone_wall_01`, `dirt`, `hessian_380`, `clay_pitcher`) | Projektlizenz (MIT) / Basis **CC0 1.0** | Geprüft (M2-Hist) |
| **Historische Hof-Architektur & -Ausstattung (`env_{low,med,high}.glb`)** | Unterirdische Zisterne (*Bor*) mit monolithischem Kalkstein-Zisternenhals (*Chulia* + Seilrillen), Abdeckplatte, Absetzmulde, Lederschöpfsack (*Deli* mit Poly Haven CC0 `brown_leather`), handbefülltes Kalkstein-Schöpfbecken, 6 weiße *Keli Even*-Steingefäße (*Qalal*, Messbecher, Schalen), *Ritzpah*-Pflaster + 3D-Entwässerungsrinne, frisch getünchte herodianische Fassaden, Keilstein-Treppenbogen + gestufter **Mikwe**-Abgang, **Mesusot**, *Ma'akeh*-Brüstungen + Wasserspeier, historische Wäschetrocknung, Naturholz-Pergola mit Schilfmatten & Ziegenhaartuch, *Tekton*-Arbeitsböcke + 1.-Jh.-Werkzeug & halb bearbeitete Kalksteinquader, fein gerillte judäische Keramik + herodianische Öllampen, Basalt-Drehmühle (*Quern*), Lehmbackofen (*Tabun*), Frühlingsflora & terrassierter Jerusalem-Horizont (Tempelberg/Oberstadt) | Eigenwerk in Blender 5.3 (`blender/hof-am-brunnen_master.blend`), optimiert via `pipeline/optimize_assets.mjs` | Projektlizenz (MIT) / Texturen **CC0 1.0** | Geprüft (M2-Hist) |
| **Geriggte & animierte Pessach-Tiere (`ANIMAL_Goat`, `ANIMAL_PassoverLamb`, `ANIMAL_Donkey`, `PROP_Doves_Courtyard`)** | Anatomische Ziege (`Goat_Idle`), angebundenes Awassi-Pessach-Lamm (`Lamb_Idle`), angebundener Gassen-Esel (`Donkey_Idle`) sowie 7 Tauben an gemauerten Taubenschlag-Nischen (*Columbarium*) & Dachbrüstungen (löst `ANIMAL_Chicken_1..3` gemäß Mischna Bava Kamma 7,7 ab) | Eigenwerk in Blender 5.3 (`blender/hof-am-brunnen_master.blend`) | Projektlizenz (MIT) | Geprüft (M2-Hist) |
| **Aktualisierte 4-Atlas-HDR-Lightmaps, L2-SH-Sonde & Lokale Wasser-Reflection-Probes** | `lightmaps/{512,1k,2k}/lm_{ground_hero,west,east,north_south}.ktx2`, `probes/{trough,well}_reflection_probe.{ktx2,hdr}`, `lighting.json` | Eigenwerk in Blender 5.3 + Cycles (`qwantani_morning_puresky` CC0), KTX2 via Khronos `toktx` (Apache-2.0) | Projektlizenz (MIT) / HDRI **CC0 1.0** | Geprüft (M2-Hist) |

## 2f. M2-Innenraum Jerusalemer Obergemach (*Aliyah*), 30-n.-Chr.-Tempel-Panorama & Fenster-Beobachtung (`DEC-017` & `DEC-018`, `public/scenes/hof-am-brunnen/`, `docs/gates/M2-innenraum/`)

> 100 % Eigenwerk (MIT) auf Basis der bereits in §2 / §2b / §2e geprüften **Poly Haven CC0 1.0**-Quelltexturen (`qwantani_morning_puresky`, `dirt`, `plank_flooring_03`, `rough_linen`, `hessian_380`, `brown_leather`, `rock_surface`, `reed_roof_04`). **Keine** neuen Fremdmodelle, **keine** NC-Assets.

| Asset / Paket | Pfad / Verwendung | Quelle / Urheber | Lizenz | Status |
|---|---|---|---|---|
| **Kalibrierte Innenraum-PBR-Maps (`blender/m2_tex/aliyah_*.png`, als KTX2 eingebettet)** | `aliyah_gir_floor_{albedo_1k,normal_512}` (gestampfter Kalk-Kreide-Estrich *Gir*/*Ma'aziva*), `aliyah_tich_wall_{albedo_1k,normal_512}` (warmer handverputzter Innen-Kalkputz *Tich*), `aliyah_olivewood_{albedo,normal}_512` (warmes trockenes Innenraum-Oliven-/Zypressenholz), `aliyah_judean_textile_{albedo_1k,normal_512}` (4-Band-Textilatlas nach *Cave of Letters* / *Masada*: Krapp-Streifen-Kilim, Indigo-*Tzitzit*, Naturleinen, Naturwolle) sowie 512px-Kompaktkopie `brown_leather_*_512` | Eigenwerk-Synthese (NumPy/PIL) abgeleitet aus Poly Haven CC0 (`dirt`, `plank_flooring_03`, `rough_linen`, `hessian_380`, `brown_leather`) | Projektlizenz (MIT) / Basis **CC0 1.0** | Geprüft (`DEC-017/018`) |
| **Bewohntes Obergemach (*Aliyah*, `ENV_Aliyah_*`, `PROP_Aliyah_*`)** | Obergeschoss über dem Süd-Rundbogen (`Z = 3,05 m`), **herodianisches Zwillings-Halbkreisbogenfenster** (je 9 Keilsteine, `16 cm` Kalkstein-Mittelpfeiler), abnehmbares Holz-Gitterwerk (*Soreg* / *Pekak ha-Chalon*) + abnehmbares *Tris*-Brett (keine europäischen Scharnierläden), aufgerolltes & gerade gesäumtes *Vilon*-Sonnenschutztuch, anikonisches rotes Ocker-Sockelband, Olivenholz-Dachleiter (*Sullam*) + gerahmte Decken-Dachluke (*Arubbah*), `1,12 m` stehender Öllampen-Ständer (*Menorah*/*Ner*-Leuchter), 3-beiniger *Kise*-Hocker, holzgedübelte Truhe (*Tevah*) & *Beriach*-Tür mit Hanfschnur & *Mesusa*, *Megurah*-Vorratsecke, *Keli Even* + Tragekrug (*Kad*) & Kopfring (*Kuvah*), Verdunstungs-Kühlkrug (*Kuz*), umgedrehte Pessach-Backmulde (*Arevah*), *Bedikat-Chametz*-Lampe + Wedel & *Pach*, Pilger-Wanderstab (*Mateh*) + Tasche, Alabaster-Fläschchen, *Masada*-Textilien, Spinnkorb, Handwebstuhl (*Nol*), Hängekorb, Trockenkräuterbund & belebtes Ost-Nachbardach (*Ma'agilah*) | Eigenwerk in Blender 5.3 (`blender/hof-am-brunnen_master.blend`), optimiert via `pipeline/optimize_assets.mjs` | Projektlizenz (MIT) / Texturen **CC0 1.0** | Geprüft (`DEC-017/018`) |
| **Abgesenkte 2-geschossige Hofhäuser, Hof-Ergänzungen & 30-n.-Chr.-Jerusalem-Tempel-Panorama (`ENV_NorthSouth_*`)** | Abgesenkte Nord-Hofhäuser (`6,15–6,85 m`) mit weiß gekalkten *Ma'akeh*-Brüstungen; Hof-Lehmherd (*Kirah*) + Kochtopf & Dung-Brennstoff (*Gelel*), steinerne Tierkrippe (*Evus*), Waschbottich, verputztes Eck-Tonfallrohr (*Marzev*), April-*Kalanit*-Anemonen; gestaffelte Jerusalemer Terrassenhäuser, **herodianischer Tempelberg (*Har HaBayit*)**, **Königliche Stoa**, weiß-goldener ***Heikhal*** mit tief zurückgesetztem purpur-karmesinrotem babylonischem **Tempelvorhang (*Parochet*, `MAT_Temple_Parochet`, `MAT_Herodian_TempleGold`)**, viertürmige **Burg Antonia** sowie begrünter **Ölberg** (`MAT_Mediterranean_Cypress`) mit Pessach-Pilgerzelten | Eigenwerk in Blender 5.3 (`blender/hof-am-brunnen_master.blend`), prozedurale Shader-Materialien (`MAT_Herodian_TempleGold`, `MAT_Mediterranean_Cypress`, `MAT_Temple_Parochet`) | Projektlizenz (MIT) / Texturen **CC0 1.0** | Geprüft (`DEC-018`) |
| **Jerusalemer Kleintier- & Vogelwelt + WebGPU-Mikroleben (`ANIMAL_*`, `FX_*`)** | Dach- & Brüstungs-Tauben (`PROP_Doves_Courtyard`, `ANIMAL_Dove_Aliyah`, `ANIMAL_Dove_Roof`), Haussperlinge (`ANIMAL_Sparrow_Sill`, `ANIMAL_Sparrow_Yard`), Hardun-Felseneidechse (`ANIMAL_Lizard_Parapet`) sowie prozedurale Echtzeit-WebGPU-Effekte in `src/engine/sceneRuntime.ts` (8 kreisende April-Mauersegler `FX_JerusalemSwifts`, aufsteigender weißer Morgenopfer-Rauch `FX_TamidAltarSmoke`, Sonnenstrahl-Staubpartikel `FX_AliyahSunbeamMotes`) | Eigenwerk in Blender 5.3 & Three.js WebGPU / TypeScript | Projektlizenz (MIT) | Geprüft (`DEC-018`) |
| **5. HDR-Lightmap-Atlas (`lm_aliyah`) & kalibrierte `08:14`-Morgen-Lightmaps** | `lightmaps/{512,1k,2k}/lm_{aliyah,ground_hero,west,east,north_south}.ktx2`, `probes/{trough,well}_reflection_probe.{ktx2,hdr}`, `lighting.json` | Eigenwerk in Blender 5.3 + Cycles (`qwantani_morning_puresky` CC0), edge-preserving bilateral denoise, KTX2 via Khronos `toktx` (Apache-2.0) | Projektlizenz (MIT) / HDRI **CC0 1.0** | Geprüft (`DEC-017/018`) |

## 2g. M2-vor-dem-fest — Historischer Umbau „Vor dem 10. Nisan / Vorbereitung vor dem Fest“ (`public/scenes/hof-am-brunnen/`, `docs/gates/M2-vor-dem-fest/`)

> 100 % Eigenwerk (MIT) auf Basis der bereits in §2 / §2b / §2e / §2f geprüften **Poly Haven CC0 1.0**-Quelltexturen. **Keine** neuen Fremdmodelle, **keine** NC-Assets.

| Asset / Paket | Pfad / Verwendung | Quelle / Urheber | Lizenz | Status |
|---|---|---|---|---|
| **Prozedurale Alltagsbrot-PBR-Maps (`blender/m2_tex/aliyah_leavened_bread_{albedo,normal}_512.png`, als KTX2 eingebettet)** | Goldbraune, bemehlte Kruste & luftig-porige gesäuerte Brotkrume (`MAT_Aliyah_LeavenedBread`) auf `ENV_Aliyah_Flatbread` (löst verfrühte Pessach-Matzot vor dem 10. Nisan ab) | Eigenwerk-Synthese (NumPy/PIL) | Projektlizenz (MIT) | Geprüft (`M2-vor-dem-fest`) |
| **Vor-dem-Fest-Ausstattung Aliyah & Hof (`env_{low,med,high}.glb`)** | Gesäuerte Alltags-Rundbrote inkl. aufgebrochenem Brotlaib (`ENV_Aliyah_Flatbread`), 2 zusätzliche gerollte Gäste-Schlafmatten (*Mahatzalot*, `ENV_Aliyah_Reed`) + 2 gefaltete Wolldecken (`ENV_Aliyah_Textile`), Entfernung *Bedikat-Chametz*-Wedel & `ANIMAL_PassoverLamb` (samt Leine/Collider/POI), Kalkmilch-Tonkübel + Faser-/Reisigpinsel + Kalkspritzer an gekalkter Ostwand (`PROP_Limewash_Station`, `MAT_Limewash_Milk`, `MAT_Limewash_Splash`), gestapelte Vorratsamphoren (`PROP_Amphora_9..11`) & gebundene Oliven-Reisigbündel nahe *Tabun* (`PROP_Tabun_Firewood`), geflochtene Packkörbe/Reisesäcke am Gassen-Esel (`PROP_Donkey_Pack`), Schöpfbecken-Krug in Variante A erhalten | Eigenwerk in Blender 5.3 (`blender/hof-am-brunnen_master.blend`), optimiert via `pipeline/optimize_assets.mjs` | Projektlizenz (MIT) / Texturen **CC0 1.0** | Geprüft (`M2-vor-dem-fest`) |
| **Neu gebackene HDR-Lightmaps (`lm_aliyah`, `lm_ground_hero`, `lm_east`, `lm_west`)** | `lightmaps/{512,1k,2k}/lm_{aliyah,ground_hero,east,west}.ktx2` (Cycles 32-Bit EXR, Bilateral-Denoise auf `lm_aliyah`, UASTC Zstd KTX2) | Eigenwerk in Blender 5.3 + Cycles (`qwantani_morning_puresky` CC0), KTX2 via Khronos `toktx` (Apache-2.0) | Projektlizenz (MIT) / HDRI **CC0 1.0** | Geprüft (`M2-vor-dem-fest`) |

## 3. Legacy-3D-Umgebung, Props & Texturen (`public/scenes/hof-am-brunnen/legacy/`, `blender/innenhof_master.blend`)

| Asset | Pfad | Quelle / Urheber | Lizenz | Status |
|---|---|---|---|---|
| **Legacy-Szene `innenhof.glb`** (inkl. `ceramic_pot`, `ceramic_vase_04`, `handsaw_wood`, Architektur, Figuren) | `public/scenes/hof-am-brunnen/legacy/innenhof.glb`, `blender/innenhof_master.blend` | Eigenbau in Blender + eingebettete Poly-Haven-Props (`ceramic_vase_04`, `handsaw_wood`, `ceramic_pot`?) | **Poly Haven = CC0** (sofern von Poly Haven) | **OFFEN:** Exakte Poly-Haven-Asset-Slugs und ggf. weitere Fremd-Texturen aus `innenhof_master.blend` beim Neuaufbau in M1/M2 eindeutig dokumentieren |
| **HDRI `morning_sky.hdr`** (1024×512 RGBE) | `public/shared/hdri/morning_sky.hdr` | Vermutlich Poly Haven (Header enthält keine Quell-Metadaten) | Vermutlich **CC0** | **OFFEN:** Exakte Quelle/Slug verifizieren; wird in M1/M2 ohnehin durch `neutral_spring_1k.ktx2` (mit dokumentierter Poly-Haven-URL) ersetzt |
| **Gebackene Texturen (`blender/baked_tex/`)** | `blender/baked_tex/*.jpg`, `*.png` | Prozedural / in Blender gebacken aus Szene & CC0-Materialien | Eigenwerk / CC0-Basis | **OFFEN:** Prüfen, ob Fremd-Quelltexturen (z. B. AmbientCG / Poly Haven) als Basis genutzt wurden |
| **Ground AO `courtyard_ao.jpg`** | `public/scenes/hof-am-brunnen/legacy/courtyard_ao.jpg` | In Blender aus `innenhof_master.blend` gebacken | Eigenwerk (MIT) | Geprüft |

## 4. Audio, Stimmen & Lippensync (`public/scenes/hof-am-brunnen/audio/`, `legacy/audio/`)

| Asset | Pfad | Quelle / Urheber | Lizenz | Status |
|---|---|---|---|---|
| **Gemini TTS Sprach-Pipeline (42 Zeilen, Variante A)** | `pipeline/generate_voices.py` → `public/scenes/hof-am-brunnen/audio/voices/*.mp3`, `voices_manifest.json` | Google Gemini TTS (`gemini-3.8-flash-tts`, `gemini-3.8-flash-lite-tts`, `gemini-3.1-flash-tts-preview`, `gemini-2.5-flash-preview-tts`, Stimmenwahl gemäß `content/scenes/hof-am-brunnen/casting.json`) via offiziellem `google-genai` SDK + FFmpeg (`-18 LUFS`, trocken, Mono 48 kHz, 96 kbit/s) | Gemini API / Google AI Studio Nutzungsbedingungen (0 € Free Tier; öffentliche Auslieferung zulässig; 1:1 durch Studio-Sprecher ersetzbar per Bibel §9) | **Fertig (42/42 MP3s + `voices_manifest.json`, in `scene.json` verdrahtet)** |
| **Lippensync-Viseme (`*.lipsync.json`)** | `pipeline/lipsync.mjs` → `public/scenes/hof-am-brunnen/audio/voices/*.lipsync.json` | Generiert lokal mit **Rhubarb Lip Sync 1.14.0** (`-r phonetic --extendedShapes GHX --dialogFile`) | Eigenoutput / Rhubarb MIT (PocketSphinx BSD-2-Clause) | **Fertig (42/42 `<id>.lipsync.json`, 100 % synchron zu `dialog.ink`)** |
| **Kompilierter Ink-Dialog (`dialog.json`)** | `public/scenes/hof-am-brunnen/dialog.json` | Kompiliert aus `content/scenes/hof-am-brunnen/dialog.ink` via `inklecate 1.2.1` (`pipeline/compile_ink.mjs`) | Projektlizenz (MIT) | Erzeugt & in `scene.json` verdrahtet |
| **Neue Ambient- & Foley-Loops (9 Sounds)** | `pipeline/AMBIENT_SOURCING.md`, `pipeline/process_ambient.mjs` → `public/scenes/hof-am-brunnen/audio/ambient/*.{ogg,mp3}`, `ambient_manifest.json` | Kuratierte Quellenliste: **Freesound.org (CC0 1.0)** (`kayaker25`, `Breviceps`, `trezz77`, `E_A`, `indirect`, `6polnic`, `wormer2`, `chanyatenn`, `AGFX`, `beskhu`, `DeqstersLab`, `Flem0527`, `deraj`, `PotatokingXII`, `jedg`, `bmacphail`, `RichieMcMullen`) & **Sonniss GDC Game Audio Bundle** (`sonniss.com/gameaudiogdc`) | **CC0 1.0 Public Domain** (Freesound) bzw. **Sonniss GDC Royalty-Free** (lebenslang kommerziell, keine Namensnennung nötig, kein KI-Training) | **OFFEN:** Manuelle Downloads in `pipeline/in/ambient/` durch Projektleiter; anschließend exakte Dateiquellen hier bestätigen |
| **Legacy-Sprachclips (`voices/*.mp3`, 22 Dateien)** | `public/scenes/hof-am-brunnen/legacy/audio/voices/` | Alt-Prototyp via entferntem `scripts/generate_voices.py` (`edge-tts` + FFmpeg) | **Nur Prototyp / intern!** Microsoft Edge TTS ist nicht für öffentliche/kommerzielle Distribution lizenziert | **OFFEN (Pflicht vor Release):** Wird durch neue Gemini-TTS-Dateien abgelöst und vor Launch entfernt |
| **Legacy-Ambient-Loops (`ambient/*.mp3`, 5 Dateien)** | `public/scenes/hof-am-brunnen/legacy/audio/ambient/` | Prozedural synthetisiert (teilweise gemischt mit Edge-TTS-Stimmen in `courtyard_murmur.mp3`) | Eigenwerk, **aber `courtyard_murmur.mp3` enthält Edge-TTS-Stimmen!** | **OFFEN (Pflicht vor Release):** Wird durch `audio/ambient/` (CC0 / Sonniss) abgelöst |
| **Legacy-Demo-Video** | `public/scenes/hof-am-brunnen/legacy/demo/ostern-live-demo-9x16.mp4` | Gerendert aus App + Legacy-Audio (`scripts/render_demo_clip.mjs`) | Enthält Legacy-Edge-TTS-Audio | Wird mit neuen M2/M3-Assets & Gemini-TTS neu gerendert |

## 5. Decoder, Bibliotheken & Pipeline-Tools

| Komponente | Pfad / Paket | Quelle | Lizenz | Status |
|---|---|---|---|---|
| **Google Draco Decoder/Encoder** | `public/draco/*` | Google (`google/draco`) | Apache-2.0 | Geprüft (wird nach Migration auf Meshopt entfernt) |
| **Three.js** | `npm: three` | Three.js Authors | MIT | Geprüft |
| **idb** | `npm: idb` | Jake Archibald | ISC | Geprüft |
| **glTF-Transform (`@gltf-transform/*`)** | `devDependencies` | Don McCurdy | MIT | Geprüft (Build-Tool) |
| **meshoptimizer** | `devDependencies` | Arseny Kapoulkine | MIT | Geprüft (Build-Tool) |
| **inkjs / inklecate** | `devDependencies` / `G:\tools\inklecate\` | inkle Ltd. | MIT | Geprüft |
| **KTX-Software (`toktx`)** | `G:\tools\KTX-Software\` | Khronos Group | Apache-2.0 | Geprüft (Build-Tool) |
| **Rhubarb Lip Sync** | `G:\tools\rhubarb\` | Daniel S. Wolf | MIT (inkl. PocketSphinx BSD-2-Clause) | Geprüft (Build-Tool) |
| **Google GenAI Python SDK (`google-genai`)** | Python-Umgebung (`pipeline/generate_voices.py`) | Google (`googleapis/python-genai`) | Apache-2.0 | Geprüft (Build-Tool) |
| **Vitest, Vite, TypeScript, Playwright, Ajv** | `devDependencies` | Open-Source-Projekte | MIT / Apache-2.0 | Geprüft (Dev/Test-Tools) |

## 6. KI-generierte Art-Referenzen (`docs/art/refs/`)

| Asset-Gruppe | Pfad | Quelle / Modell | Nutzung & Hinweis | Status |
|---|---|---|---|---|
| **Character-Sheets, Gesichts-Nahaufnahmen, Stoffmuster & Prop-Referenzen (38/38 vollständig im Repo)** | `docs/art/refs/characters/*`, `docs/art/refs/fabrics/*`, `docs/art/refs/props/*` (Prompt-Dokumentation in `docs/art/image_prompts.md`) | **Nano Banana Pro** (Google Gemini, inkl. **SynthID**-Wasserzeichen) | **Nur als interne 3D-/Look-Vorlage!** Alle 38 Referenzen liegen fertig im Repo vor (keine API-Generierung nötig). Dienen ausschließlich als Referenz für Charakter-Topologie, Blender-Modellierung und PBR-Texturen — **keine** Auslieferung im öffentlichen `public/`-Web-Bundle und **keine** direkte Verwendung roher KI-Bildpixel als Spiel-Textur. | Geprüft (internes Referenzmaterial) |

## 7. KI-generierte Video-Mocap-Referenzen (`mocap_src/`)

| Asset-Gruppe | Pfad | Quelle / Modell | Nutzung & Hinweis | Status |
|---|---|---|---|---|
| **Veo-Mocap-Referenzvideos (12/12 Clips vollständig im Repo unter `mocap_src/*.mp4`)** | `mocap_src/*.mp4` (Prompt-Dokumentation in `docs/AGENTEN_PROMPTS.md` §05, Regelung in `DEC-015`) | **Google Veo 3.1** (inkl. **SynthID**-Wasserzeichen) | **Nur interne Bewegungsvorlage für Video-Mocap (Rokoko Vision / GVHMR)!** Liegt außerhalb von `public/`, wird **nicht** im öffentlichen Web-Bundle ausgeliefert; nur die abgeleiteten Skelett-Animationen landen nach Retargeting & Cleanup in den 3D-Figuren-GLBs. | Geprüft (12/12 vollständig) |

---

## Offene Lizenzfragen & Leitplanken (ab M0.5 / `DEC-012`)

1. **Edge-TTS in Legacy-Audio (`voices/*.mp3` und `courtyard_murmur.mp3`):** Darf **nicht** in die öffentliche Version auf `ostern-live.de` gelangen. Ist im Plan bereits durch Gemini TTS bzw. echte Sprecher abgedeckt; vor dem öffentlichen Launch muss der Ordner `legacy/` vollständig entfernt werden.
2. **Herkunft von `morning_sky.hdr`:** Im Radiance-Header fehlt die Quellenangabe. Empfehlung: In M1/M2 durch die dokumentierte Poly-Haven-CC0-HDRI (`qwantani_morning_puresky`) als `public/shared/hdri/neutral_spring_1k.ktx2` ersetzen.
3. **Poly-Haven-Props in `innenhof_master.blend`:** Beim Neuaufbau der Szene in M0.5/M2 alle verwendeten Poly-Haven- / AmbientCG- / Sketchfab-Assets mit exakter URL & CC0-/CC-BY-Nachweis hier nachtragen.
4. **Konzeptbild (`Konzeptbild.jpg`) & KI-Referenzen (`docs/art/refs/`):** Interne Referenzbilder im Repo (nicht im `public/`-Web-Bundle). Die Referenzen in `docs/art/refs/` wurden mit **Nano Banana Pro (SynthID)** erzeugt und dienen ausschließlich als Vorlage für 3D-Modellierung und Look-Entwicklung.
5. **Lizenz-Leitplanken für Figuren-Assets (`DEC-012` & `DEC-014` — 100 % Open-Source & EU-konform):**
   - **Erlaubt (inkl. öffentlichem GitHub):** *Blender Studio Human Base Meshes* (CC0), geprüfte *Sketchfab CC0 / CC-BY*-Modelle (mit Urheber-Nennung hier in `CREDITS.md`), *Poly Haven / AmbientCG* (CC0), **`Microsoft TRELLIS.2-4B`** (MIT), **`Hi3DGen` / `Direct3D-S2`** (MIT), **`UniRig`** (MIT), **`Meta MHR` (Momentum Human Rig)** (Apache 2.0) sowie **`Marigold V2` / `Lotus`** (Apache 2.0) für Delighting/Normal-Extraktion.
   - **Verboten (Non-Commercial- & EU-Lizenz-Falle):** *3DScanStore Free Heads* (Personal/NC only), *FLAME 2017–2020 / SMPL-X / MICA / HRN* (NC), **Alibaba `LAM` / `LHM++`** (hängen an FLAME/SMPL-X NC), **Tencent `Hunyuan3D 2.x/3.x`** (Tencent Community License schließt EU, UK & Südkorea ausdrücklich aus!), *Meshy / Tripo Free Tier* (NC).
   - **Gestrichen / verboten (EULA):** *MetaHuman* und *Reallusion CC4/5* (Option B per `DEC-014` zugunsten einer 100 % Open-Source-Pipeline gestrichen).

