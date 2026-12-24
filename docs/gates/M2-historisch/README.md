# Gate M2-Historisch — Historischer Jerusalem-Umbau (1. Jh. n. Chr., Pessach / Nisan)

- **Meilenstein:** M2-Hist (Archäologische & städtebauliche Authentizität des Wohn-Innenhofs *Chatzer* / Insula in Jerusalem um 30 n. Chr., unmittelbar zur Pessach-Woche im April)
- **Entscheidungslog:** [`DEC-016`](../../DECISIONS.md#dec-016-historische-jerusalem-authentizität-1-jh-n-chr-pessach-woche--april-bewusste-präzisierung-gegenüber-konzeptbildjpg--bibel-1) · **Lizenznachweis:** [`docs/CREDITS.md` §2e](../../CREDITS.md)
- **Hardware-WebGPU-Nachweis:** Echter GPU-Adapter (`nvidia` Pascal / GTX 1070, `isFallbackAdapter: false`, `chrome-headless-new`), `consoleErrors: 0`, `nodeMaterialsOnly: true`, `assertionsPassed: true`, zusätzlicher `?backend=webgl2`-Fallback-Lauf grün ([`runtime_metrics.json`](runtime_metrics.json))
- **Budgets:** Alle 3 GLB-Tiers strikt `< 25.000.000` Bytes dezimal, Medium `112.094` Tris (mit Instancing `134.876` im Viewer `<= 150.000`), `108` Draw-Calls (`<= 150`), `28,24 MB` VRAM (`<= 180 MB`), `60/60` KTX2-Texturen ([`budget_report.json`](budget_report.json))

---

## 1. Vorher / Nachher (M2 Konzept-Klischees → M2-Historisch Jerusalem 1. Jh.)

![Vorher vs. Nachher M2-Historisch](00_vergleich_vorher_nachher.png)

## 2. 6 Kern-Blickpunkte: Blender Cycles vs. Hardware-WebGPU Echtzeit

![6 Kern-Blickpunkte Cycles vs. Hardware-WebGPU](01_vergleich_m2_hist_6_blickpunkte_cycles_vs_webgpu.png)

## 3. 12-Winkel-Diagnose-Audit (Blender Cycles)

![12-Winkel-Diagnose-Audit](02_audit_12_winkel_uebersicht.png)

### Einzel-Screenshots (Blender Cycles & Hardware-WebGPU)

| Blickpunkt | Blender Cycles (9:16) | Hardware-WebGPU (`isFallbackAdapter: false`) |
|---|---|---|
| **1. Startblick 9:16** (`CAM_Gate_1` / `SPAWN_Player`) | [cycles_01_start_9x16.png](cycles_01_start_9x16.png) | [webgpu_01_start_9x16.png](webgpu_01_start_9x16.png) · [webgl2_fallback_start_390x844.png](webgl2_fallback_start_390x844.png) |
| **2. Unterirdische Zisterne (*Bor* / *Chulia* & *Deli*)** | [cycles_02_cistern_chulia.png](cycles_02_cistern_chulia.png) | [webgpu_02_cistern_chulia.png](webgpu_02_cistern_chulia.png) |
| **3. Handbefülltes Kalkstein-Schöpfbecken & *Keli Even*** | [cycles_03_trough_keli_even.png](cycles_03_trough_keli_even.png) | [webgpu_03_trough_keli_even.png](webgpu_03_trough_keli_even.png) |
| **4. *Ritzpah*-Hofpflaster & Regenwasser-Rinne** | [cycles_04_paving_drain.png](cycles_04_paving_drain.png) | [webgpu_04_paving_drain.png](webgpu_04_paving_drain.png) |
| **5. *Tekton*-Arbeitsplatz & Naturholz-Pergola** | [cycles_05_tekton_pergola.png](cycles_05_tekton_pergola.png) | [webgpu_05_tekton_pergola.png](webgpu_05_tekton_pergola.png) |
| **6. *Tabun*-Backofen, Basalt-Handmühle & Horizont** | [cycles_06_tabun_quern_horizon.png](cycles_06_tabun_quern_horizon.png) | [webgpu_06_tabun_quern_horizon.png](webgpu_06_tabun_quern_horizon.png) |
| **7. Keilstein-Treppenbogen & gestufter *Mikwe*-Abgang** | [cycles_07_mikveh_arch.png](cycles_07_mikveh_arch.png) | [webgpu_07_mikveh_arch.png](webgpu_07_mikveh_arch.png) |
| **8. Desktop 16:9 High-Tier (`env_high.glb`, 2K-Lightmaps)** | — | [webgpu_desktop_1280x720_high.png](webgpu_desktop_1280x720_high.png) |

---

## 4. Checkliste aller 9 historischen Umbauten (`DEC-016`)

- [x] **1. Unterirdische Regenwasser-Zisterne (*Bor*) statt europäischem Ziehbrunnen:** Hoher Brunnenturm, Holzgalgen und Umlenkrolle (`ENV_WellTimber`) entfernt; monolithisch behauener niedriger Kalkstein-Zisternenhals (*Chulia*, ~46 cm, abgerundeter Rand mit Seil-Schleifrillen) über dunklem unterirdischen Zisternenschacht (`ENV_CourtyardWell` / `PROP_CourtyardWell_Water` erhalten), seitliche steinerne Abdeckplatte, eingelassene Zulauf-Absetzmulde, genähter dunkler Lederschöpfsack (*Deli* als `PROP_WellBucket`) an Hanfseil (`PROP_WellRope`) sowie gerippte judäische Tonkrüge.
- [x] **2. Handbefülltes Kalkstein-Schöpfbecken & weiße Kalksteingefäße (*Keli Even*) statt Druckwasser-Metallrohr:** Metall-Zulaufrohr (`PROP_TroughSpout`) vollständig entfernt; `ENV_WaterTrough` als massives, handbehauenes Kalkstein-Schöpfbecken gestaltet; `PROP_SpilledPitcher` als fein gerillter judäischer Tonkrug erhalten (Story-Motiv `NPC_Listener`, auslaufendes Wasser direkt aus dem gekippten Krug); weiße, gedrechselte *Keli Even*-Steingefäße (Joh 2,6: große *Qalal*-Krüge, Messbecher, weiße Steinschale) direkt am Becken und an den Hauswänden ergänzt.
- [x] **3. Gepflasterter Kalkstein-Hofboden (*Ritzpah*) & Regenwasser-Rinne statt losem Sand:** Sandfläche durch unregelmäßige, flache, abgelaufene Jerusalemer Kalksteinplatten mit staubig-erdigen Fugen und Kalkestrich-Rändern (*Gir*) ersetzt; 3D-Entwässerungsrinne im Pflaster leitet Regenwasser sichtbar von den Dachabläufen zur Zisternen-Absetzmulde.
- [x] **4. Gepflegtes herodianisches Jerusalem zur Pessach-Woche:** Verfallene Ruinen-Optik durch frisch gekalkte, neutral-cremeweiße Kalktünche (*Tich*) und sauber behauenes herodianisches Kalkstein-Quadermauerwerk abgelöst; echte gemauerte Keilstein-Rundbögen (Süddurchgang, Nordwest-Durchgang, Gewölbe unter West-Außentreppe); Bohlen-Türen mit Stein-Gewänden, erhöhten Schwellen & Türangel-Pfannen; **Mesusa** am rechten Haupttürpfosten; gestufter Abgang zu einer rituellen **Mikwe** (mit Trennsteg) unter dem West-Treppenbogen; durchgehende *Ma'akeh*-Dachbrüstungen, Wasserspeier und sparsame unregelmäßige Dachbalken.
- [x] **5. Historische Wäschetrocknung statt 5-m-Hochseil-Wäscheleine:** Quer durch den Himmel gespannte Leine (`PROP_Clothesline_Rope_1`) entfernt; die 6 gewaschenen Leinen-/Wolltücher (`PROP_Clothesline_Cloth_1..6` mit unveränderten Node-Namen & Top-Edge-Pivots für Engine-Wind) trocknen über besonnten *Ma'akeh*-Dachbrüstungen sowie an einer niedrigen Holzstange an der Westwand (erhält Dialog-Bezug zur Ziege in `dialog.ink`).
- [x] **6. Sparsame Naturholz-Überdachung & authentischer *Tekton*-Arbeitsplatz:** Gerade Sägewerks-Kanthölzer der Ost-Pergola durch unregelmäßige, leicht krumme Naturholz-Stangen (Olive/Zypresse/Sykomore) mit Schilfmatten, Palmzweigen und dunklem Ziegenhaartuch ersetzt; Renaissance-Hobelbank durch rohe Naturholz-Doppelbock-Konstruktion (`Z ≈ 0,80 m` als dokumentierter Mocap-Kompromiss für `Carpenter_Plane_Loop`), niedrigen Hauklotz, zwei halb bearbeitete herodianische Kalkstein-Werkstücke sowie 1.-Jh.-Werkzeug (Dechsel *Ma'atzad*, Bogenbohrer, Zugsäge, Eisenmeißel, Holzschlägel, Holzwinkel/Schnurlot) abgelöst.
- [x] **7. Judäische Keramik, Lehmbackofen (*Tabun*) & Basalt-Handmühle:** Glatte Vasen durch fein gerillte (*wheel-ridged*) sackförmige Vorratsamphoren, dünnwandige Kochtöpfe, birnenförmige Krüge und 3 herodianische Öllampen mit spatelförmiger Schnauze in Wandnischen ersetzt; Kartoffelsäcke zugunsten versiegelter Amphoren, Palmfaserkörbe und dunkler Ziegenhaar-Säcke reduziert; schwarze Basalt-Handdrehmühle (*Quern*) mit Holzgriff und Getreide/Fladenbroten in `POI_GrainCorner` sowie kuppelförmiger, oben rußgeschwärzter Lehmbackofen (*Tabun*) mit Tondeckel, Aschebett und Oliven-Reisig errichtet.
- [x] **8. Tiere (Mischna Bava Kamma 7,7), April-Frühling & Jerusalemer Hügel-Horizont:** 3 Hofhühner (`ANIMAL_Chicken_1..3`) aus dem sichtbaren Hof und `scene.json` entfernt zugunsten historisch unstrittiger Pessach-Tiere: 7 Felsentauben auf Dachbrüstungen und an gemauerten Taubenschlag-Nischen (*Columbarium*), realistische Ziege (`ANIMAL_Goat` / `Goat_Idle`), angebundenes Awassi-Pessach-Lamm (`ANIMAL_PassoverLamb` / `Lamb_Idle`) sowie im Süd-Rundbogen angebundener Esel (`ANIMAL_Donkey` / `Donkey_Idle`). Grüne Frühlingskräuter/Wildblumen in Pflasterfugen, Oliven-, Feigen- und blühende Mandel-/Granatapfelzweige über Hofmauern sowie terrassierte Nachbarhäuser der Hanglage und ferne helle Kalkstein-Silhouette (Tempelberg/Oberstadt, keine anachronistischen Kuppeln).
- [x] **9. Export, Budgets, Lightmaps, Probes & Engine-Kompatibilität:** `NAV_Courtyard` (1.498 begehbare Quads, alle 9 POIs erreichbar) und `COL_*` (inkl. `COL_Tabun_Oven`, `COL_PassoverLamb`) an den neuen Grundriss angepasst; `UV1` neu gepackt, alle 4 HDR-Lightmaps (`512`/`1k`/`2k`), L2-SH-Sonde und beide Wasser-Reflection-Probes neu gebacken; alle 3 Tiers (`env_low.glb`, `env_med.glb`, `env_high.glb`) `< 25.000.000` Bytes dezimal exportiert, `scene.json` synchronisiert, `node pipeline/validate_scene.mjs --strict` mit 0 Warnungen bestanden.

---

## 5. Budgets & Hardware-WebGPU-Messwerte

### Asset-Budgets (`budget_report.json`, Bibel §6)

| Tier-Datei | Größe (Bytes dezimal) | Größe (MiB) | `< 25 MB` Git-Limit | Dreiecke (Mesh) | Draw-Calls | VRAM (Texturen) | KTX2 |
|---|---:|---:|:---:|---:|---:|---:|:---:|
| `env_low.glb` | `8.919.704` B | 8,51 MiB | PASS | 112.094 | 108 | 14,75 MB | 60 / 60 |
| `env_med.glb` | `11.854.300` B | 11,31 MiB | PASS | 112.094 | 108 | 28,24 MB | 60 / 60 |
| `env_high.glb` | `24.633.508` B | 23,49 MiB | PASS | 112.094 | 108 | 62,23 MB | 60 / 60 |

### Hardware-WebGPU-Laufzeitprüfung (`runtime_metrics.json`)

| Prüfung / Ansicht | Backend | Tier | `envTriangles` | `drawCalls` | `nodeMaterialsOnly` | `mediaRecorderBytes` | Status |
|---|---|---|---:|---:|:---:|---:|:---:|
| `CAM_Gate_1` (Start 9:16 + `NPC_Messenger`) | WebGPU (NVIDIA Pascal) | medium | 134.876 | 121 | `true` | 97.115 B | PASS |
| `CAM_Hist_Cistern` (Zisterne / Chulia) | WebGPU | medium | 134.876 | 55 | `true` | 87.062 B | PASS |
| `CAM_Hist_Trough` (Schöpfbecken & Keli Even) | WebGPU | medium | 134.876 | 87 | `true` | 39.384 B | PASS |
| `CAM_Hist_Paving` (Pflaster & Rinne) | WebGPU | medium | 134.876 | 58 | `true` | 73.464 B | PASS |
| `CAM_Hist_Tekton` (Tekton & Pergola) | WebGPU | medium | 134.876 | 59 | `true` | 88.473 B | PASS |
| `CAM_Hist_Tabun_Horizon` (Tabun, Mühle & Horizont) | WebGPU | medium | 134.876 | 67 | `true` | 127.661 B | PASS |
| `CAM_Hist_Mikveh` (Treppenbogen & Mikwe) | WebGPU | medium | 134.876 | 32 | `true` | 62.590 B | PASS |
| `desktop_1280x720_high` (16:9 High-Tier) | WebGPU | high | 134.876 | 134 | `true` | 70.660 B | PASS |
| `webgl2_fallback_check` (Fallback 9:16) | WebGL2-Fallback | medium | 134.876 | 121 | `true` | 89.519 B | PASS |
