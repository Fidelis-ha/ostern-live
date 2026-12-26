# Gate M2-vor-dem-fest — Historischer Umbau „Vor dem 10. Nisan / Vorbereitung vor dem Fest“

- **Meilenstein:** M2-vor-dem-fest (baut verlustfrei auf `DEC-016`, `DEC-017` & `DEC-018` auf)
- **Zeitliche Verortung:** Kurz **vor** Jesu Einzug in Jerusalem (vor dem 10. Nisan / vor Beginn der Pessach-Woche, `08:14` Uhr Frühlingsmorgen)
- **Krug-Variante (Punkt 4):** **Variante A** (minimaler Umbau — `PROP_SpilledPitcher`, `PROP_Water_Stream` & `PROP_WaterSplash` unverändert erhalten; volle Kompatibilität mit Wasser-Reflection-Probe, Audio & Drehbuch-Motivation *„vor freudigem Aufhorchen kurz vergessen“*)
- **Lizenznachweis:** [`docs/CREDITS.md` §2g](../../CREDITS.md) (100 % Eigenwerk MIT / bestehende Poly-Haven-CC0-Basis)
- **Hardware-WebGPU-Nachweis:** Echter GPU-Adapter (`nvidia` Pascal / GTX 1070, `isFallbackAdapter: false`, `chrome-headless-new`), `consoleErrors: 0`, `nodeMaterialsOnly: true`, `assertionsPassed: true`, zusätzlicher `?backend=webgl2`-Fallback-Lauf grün ([`runtime_metrics.json`](runtime_metrics.json))

---

## 1. Vorher / Nachher (Blender Cycles Detail-Vergleich)

![Gate M2-vor-dem-fest Vorher vs. Nachher](00_vergleich_vorher_nachher.png)

## 2. Hardware-WebGPU Echtzeit-Übersicht (`isFallbackAdapter: false`)

![Gate M2-vor-dem-fest Hardware-WebGPU Übersicht](01_vergleich_webgpu_gate_vor_dem_fest.png)

### Einzel-Screenshots (Vorher / Nachher & Hardware-WebGPU)

| Bereich | Vorher (Cycles) | Nachher (Cycles) | Hardware-WebGPU (`isFallbackAdapter: false`) |
|---|---|---|---|
| **Esstisch (Matzot → gesäuertes Alltagsbrot)** | [before_01_table_matzot.png](before_01_table_matzot.png) | [after_01_table_leavened_bread.png](after_01_table_leavened_bread.png) | [webgpu_07_closeup_table_bread.png](webgpu_07_closeup_table_bread.png) · [webgpu_05_interior_table_bread.png](webgpu_05_interior_table_bread.png) |
| **Gäste-Schlafmatten (*Mahatzalot*) & Decken** | — | [after_02_guest_bedding.png](after_02_guest_bedding.png) | [webgpu_06_interior_guest_mats.png](webgpu_06_interior_guest_mats.png) |
| **Hof-Ostwand (Pessach-Lamm → Kalkkübel & Pinsel)** | [before_02_courtyard_lamb_eastwall.png](before_02_courtyard_lamb_eastwall.png) | [after_03_courtyard_limewash_nolamb.png](after_03_courtyard_limewash_nolamb.png) | [webgpu_08_closeup_limewash_nolamb.png](webgpu_08_closeup_limewash_nolamb.png) |
| **Tabun & West-Vorratsecke (Amphoren & Reisigbündel)** | [before_03_tabun_storage.png](before_03_tabun_storage.png) | [after_04_tabun_supplies.png](after_04_tabun_supplies.png) | [webgpu_04_window_west_tabun_9x16.png](webgpu_04_window_west_tabun_9x16.png) |
| **Gassen-Esel mit Packkörben & Reisesäcken** | [before_04_donkey_alley.png](before_04_donkey_alley.png) | [after_05_donkey_pack.png](after_05_donkey_pack.png) | — |
| **Obergemach Start & Fensterblicke (9:16 + 16:9 High)** | — | — | [webgpu_01_aliyah_start_9x16.png](webgpu_01_aliyah_start_9x16.png) · [webgpu_02_window_main_9x16.png](webgpu_02_window_main_9x16.png) · [webgpu_03_window_wide_9x16.png](webgpu_03_window_wide_9x16.png) · [webgpu_desktop_1280x720_high.png](webgpu_desktop_1280x720_high.png) · [webgl2_fallback_window_390x844.png](webgl2_fallback_window_390x844.png) |

---

## 3. Zusammenfassung der historischen Umbauten

1. **Obergemach (*Aliyah*) — Gesäuertes Alltagsbrot & Gäste-Vorbereitung:**
   - Die flachen, ungesäuerten Pessach-Fladenbrote (*Matzot*) auf dem Esstisch (`ENV_Aliyah_Flatbread`) wurden durch authentisches, leicht aufgegangenes gesäuertes 1.-Jh.-Alltags-Rundbrot (zwei runde Laibe auf dem Flechtteller + aufgebrochener halber Laib & Brotstück mit heller, poriger gesäuerter Krume, `MAT_Aliyah_LeavenedBread`) ersetzt. Oliven, Feigen, Kräuter, Leinentuch und Tongeschirr blieben unverändert.
   - Zwei zusätzliche gerollte, verschnürte Gäste-Schlafmatten (*Mahatzalot*, `ENV_Aliyah_Reed`) entlang der Südwand sowie zwei gefaltete judäische Gäste-Wolldecken (`ENV_Aliyah_Textile`) auf der Holztruhe deuten subtil die bevorstehende Ankunft von Pilgern/Verwandten an; der vor dem 13. Nisan verfrühte *Bedikat-Chametz*-Wedel auf dem Wandregal wurde entfernt.
2. **Innenhof — Pessach-Lamm entfernt (vor 10. Nisan verfrüht):**
   - `ANIMAL_PassoverLamb`, `ANIMAL_PassoverLamb_Mesh`, `POI_PassoverLamb`, `COL_PassoverLamb`, `Action: Lamb_Idle`, die Lamm-Leine aus `PROP_Animal_Tethers` sowie die Referenz in `scene.json` wurden restlos entfernt (laut Ex 12,3 wurde das Pessach-Lamm erst am 10. Nisan ins Haus geholt).
   - `ANIMAL_Goat` (`Goat_Idle`), `ANIMAL_Donkey` (`Donkey_Idle`) und alle Tauben (inkl. `ANIMAL_Dove_Aliyah`, `ANIMAL_Dove_Roof`, `PROP_Doves_Courtyard`) blieben unverändert erhalten; der Gassen-Esel erhielt eine gewebte judäische Satteldecke, geflochtene Zwillings-Packkörbe mit Hanf-Gurten sowie Reisesäcke (`PROP_Donkey_Pack`).
3. **Innenhof — Subtile Fest-Vorbereitungen (Adar / Anfang Nisan):**
   - An der frisch gekalkten Ostwand entstand `PROP_Limewash_Station`: ein großer handgedrehter Tonkübel mit cremiger Kalkmilch (`MAT_Limewash_Milk`), ein grob gebundener Faser-/Reisigpinsel mit weiß eingetauchten Borsten auf dem Kübelrand, kleine Schöpfschale, Kalkstücke und dezente Kalkspritzer (`MAT_Limewash_Splash`) auf dem Kalksteinpflaster.
   - Nahe *Tabun* und West-Vorratsecke wurden 3 zusätzliche GPU-instanziierte Vorratsamphoren (`PROP_Amphora_9..11`) sowie 3 mit Hanfschnur gebundene Oliven-Reisigbündel (`PROP_Tabun_Firewood`) ergänzt.
4. **Re-Bake & Unveränderte Bestandteile:**
   - Alle 4 betroffenen HDR-Lightmap-Atlanten (`lm_aliyah` mit 5×5-Bilateral-Filter, `lm_ground_hero`, `lm_east`, `lm_west`) wurden in Cycles als 32-Bit-EXR neu gebacken und in `512`/`1k`/`2k`-KTX2 (`UASTC` + `Zstd 18`) encodiert.
   - Zisterne (*Chulia*), *Keli Even*, *Ritzpah*-Pflaster & Rinne, gekalkte Wände, Mesusa, Mikwe, *Tekton*-Platz, *Tabun*, Basaltmühle, Frühlingspflanzen, `08:14`-Morgenlicht, Aliyah-Architektur, `NAV_Courtyard`, `COL_Interior_*` und `PROP_SpilledPitcher` (Variante A) blieben vollständig erhalten.

---

## 4. Budgets & Hardware-WebGPU-Messwerte

| Tier-Datei | Bytes (dezimal) | MiB | `< 25 MB` Limit | Dreiecke (GLB) | Draw-Calls (GLB) | VRAM (Texturen) | KTX2 |
|---|---:|---:|:---:|---:|---:|---:|:---:|
| `env_low.glb` | `10.448.700` B | 9,96 | PASS | 123.290 | 138 | 17,41 MB | 68 / 68 |
| `env_med.glb` | `13.715.348` B | 13,08 | PASS | 123.290 | 138 | 32,91 MB | 68 / 68 |
| `env_high.glb` | `24.043.324` B | 22,93 | PASS | 123.290 | 138 | 60,90 MB | 68 / 68 |

- **Szene-Validierung:** `node pipeline/validate_scene.mjs --strict` → `Validation PASSED (0 warning(s))`
- **Hardware-WebGPU ([`runtime_metrics.json`](runtime_metrics.json)):** `vendor: nvidia`, `architecture: pascal`, `isFallbackAdapter: false`, `consoleErrors: 0`, `nodeMaterialsOnly: true`, `envTriangles: 146.310 <= 150.000`, `drawCalls: 113–150 <= 150` über alle 8 Gate-Kameras (`desktop_1280x720_high`: `146`, `webgl2_fallback_check`: `138`), `mediaRecorderBytes: 23.008–229.101 > 0` in allen 10 Läufen.
