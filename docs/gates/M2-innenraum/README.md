# Gate M2-Innenraum — Jerusalemer Obergemach (*Aliyah*, 1. Jh., `08:14` Uhr) & Fenster-Beobachtung

- **Meilenstein:** M2-Innenraum (`DEC-017`: Strikt begehbarer Wohn-Innenraum oberhalb des Südbogens ohne Hofzugang, freier Hofblick durch offene Fenster, `08:14`-Morgenlicht, indirektes Alltagswissen zur Zeit Jesu & automatischer Fenster-Blick-Trigger)
- **Entscheidungslog:** [`DEC-017`](../../DECISIONS.md#dec-017-spieler-innenraum-aliyah--obergemach-mit-hofblick--automatischem-fenster-blick-trigger) · **Lizenznachweis:** [`docs/CREDITS.md` §2f](../../CREDITS.md)
- **Hardware-WebGPU-Nachweis:** Echter GPU-Adapter (`nvidia` Pascal / GTX 1070, `isFallbackAdapter: false`, `chrome-headless-new`), `consoleErrors: 0`, `nodeMaterialsOnly: true`, `assertionsPassed: true`, zusätzlicher `?backend=webgl2`-Fallback-Lauf grün ([`runtime_metrics.json`](runtime_metrics.json))
- **Live-App-E2E-Nachweis:** Spieler startet im Obergemach, Vorwärtsgehen (`W`) stoppt sicher an der Fensterbank (Hof physisch unerreichbar), Blick aus dem offenen Fenster startet vollautomatisch die Ankunft der Botin am Wassertrog samt Live-Untertitel (*„Der schwere Stein war weggerollt! Das Grab war offen – und die Leinentücher lagen einfach leer da!“*)

---

## 1. 6 Kern-Blickpunkte: Blender Cycles (oben) vs. Hardware-WebGPU Echtzeit (unten)

![Gate M2-Innenraum Cycles vs. Hardware-WebGPU](00_vergleich_aliyah_cycles_vs_webgpu.png)

### Live-App-E2E & Einzel-Screenshots

| Ansicht | Blender Cycles | Hardware-WebGPU / Live-App (`isFallbackAdapter: false`) |
|---|---|---|
| **1. Start im Obergemach (9:16)** (`SPAWN_Player`) | [cycles_01_aliyah_start_9x16.png](cycles_01_aliyah_start_9x16.png) | [webgpu_01_aliyah_start_9x16.png](webgpu_01_aliyah_start_9x16.png) · [app_01_live_aliyah_start.png](app_01_live_aliyah_start.png) |
| **2. Hauptfenster → Wassertrog, Botin & Hof** | [cycles_02_window_main_trough_9x16.png](cycles_02_window_main_trough_9x16.png) | [webgpu_02_window_main_trough_9x16.png](webgpu_02_window_main_trough_9x16.png) · [webgl2_fallback_window_390x844.png](webgl2_fallback_window_390x844.png) |
| **3. Hof-Panorama & Jerusalem-Horizont** | [cycles_03_window_wide_courtyard_9x16.png](cycles_03_window_wide_courtyard_9x16.png) | [webgpu_03_window_wide_courtyard_9x16.png](webgpu_03_window_wide_courtyard_9x16.png) |
| **4. Westfenster → *Tabun*, Basaltmühle & Ziege** | [cycles_04_window_west_tabun_9x16.png](cycles_04_window_west_tabun_9x16.png) | [webgpu_04_window_west_tabun_9x16.png](webgpu_04_window_west_tabun_9x16.png) |
| **5. Wohnbereich: Tisch, *Keli Even*, Matten & Tür/*Mesusa*** | [cycles_05_interior_living_keli_door.png](cycles_05_interior_living_keli_door.png) | [webgpu_05_interior_living_keli_door.png](webgpu_05_interior_living_keli_door.png) |
| **6. `08:14`-Morgensonne, Öllampen- & Schriftrollen-Nischen** | [cycles_06_interior_morningsun_niches.png](cycles_06_interior_morningsun_niches.png) | [webgpu_06_interior_morningsun_niches.png](webgpu_06_interior_morningsun_niches.png) |
| **7. Live-App Auto-Trigger am Fenster (Botin am Trog)** | — | [app_02_live_window_autotrigger.png](app_02_live_window_autotrigger.png) |
| **8. Desktop 16:9 High-Tier (`env_high.glb`, 2K-Lightmaps)** | — | [webgpu_desktop_1280x720_high.png](webgpu_desktop_1280x720_high.png) |
| **9. Außenansicht Südfassade (Südbogen + *Aliyah*-Fenster)** | [cycles_07_exterior_south_facade_9x16.png](cycles_07_exterior_south_facade_9x16.png) | — |

---

## 2. Kernfunktionen, archäologische Prüfung & gelebter Alltag (`DEC-017`, Rev. 26.12.2026)

- **Strikter Innenraum (kein Zugang zum Hof):** `SPAWN_Player`, `NAV_Courtyard` (221 begehbare Quads auf `Z = 3,05 m`, um Möbel & Handarbeits-Ecke ausgeschnitten), `navigation.bounds` in `scene.json` und 8 geschlossene `COL_Interior_*`-Kollider begrenzen die Bewegung vollständig auf das Obergemach (`X ∈ [-3,72, +2,04]`, `Z ∈ [7,76, 10,78]`); die Westtür ist sichtbar mit einem schweren Holzriegel (*Beriach*) verschlossen.
- **Historisch korrigierte Bausubstanz (gegen zu sauberen/CG-haften Eindruck):**
  - **Boden:** Authentischer handverstrichener Kalk-Kreide-Estrich (*Gir* / *Ma'aziva*) mit leichter Handwellung und Staubpatina entlang der Wände (statt schwerer Außen-Hofpflasterplatten auf einer Holzdecke).
  - **Wände & Nischen:** Warmer creme-elfenbeinfarbener Innen-Kalkputz (*Tich*) mit abgerundeten Putz-Raumecken, sanft bogenförmigen Wandnischen (*Gomcha*), dezentem Sockel-Abrieb und authentischer leichter Öllampen-Rußpatina direkt über den Lampennischen.
  - **Holz & Decke:** Warmes, trockenes Oliven-/Zypressenholz (krumme handbehauene Deckenbalken mit goldener Schilflage *Kaneh*, Bohlen-Tür, Fensterläden, Holztruhe *Tevah*, Wandregal & Holznägel *Yetedot*).
- **Gelebtes 1.-Jh.-Alltagsleben & Tageszeit `08:14` (April / Pessach-Woche):**
  - **Textilien nach *Masada* & *Cave of Letters*:** Geschichtete große Schilfmatte + krapp-rot/ocker/indigo gestreifter Woll-Kilim mit Fransen, 4 eingesessene Bodenkissen + gemütliche Fensterbank-Kissen & überhängende Wolldecke, weich gefaltete Wolldecken neben 3 verschnürten Schlafmatten (*Mahatzalot*, Mk 2,9) und abgestreiften Ledersandalen.
  - **Häusliche Arbeit & Vorräte:** Schräger `08:14`-Sonnenstrahl durch das Ostfenster auf Olivenholz-Hocker, überquellenden Woll-Spinnkorb mit Handspindel und aufrechten Handwebstuhl (*Nol*) mit Ton-Webgewichten; hängender Vorratskorb an der Decke (Schutz vor Mäusen), Trockenkräuterbund & Lederschlauch (*Nod*) sowie indigogestreifter Mantel an Holznägeln, Wandregal mit Keramik, Truhe mit Basaltmörser & überhängendem Kilim, Vorratsamphoren in Strohringen, Besen & erkaltete Kohleschale.
  - **Jüdischer Morgenalltag:** Weiße *Keli Even*-Handwaschstation (Joh 2,6) mit überhängendem Leinentuch neben Tür & *Mesusa*; Bogennischen mit erloschenen rußigen Öllampen, frühem judäischem geblasenem Glas-*Unguentarium*, Schriftrollen-Krug, *Megillah* & *Tzitzit*; Frühstückstisch mit angebrochenen *Matzot*, Krümeln, Oliven, Feigen, Kräutern & Leinen-Serviette.
  - **Belebtes Ost-Nachbardach & reale Mikrobewegung:** Kalkstein-Dachwalze (*Ma'agilah*), Trockentabletts, Amphoren, Olivenzweige, warme Nachbarfassade und ruhende Felsentaube (`ANIMAL_Dove_Aliyah`); in Echtzeit-WebGPU treiben feine Sonnenstrahl-Staubpartikel (`FX_AliyahSunbeamMotes`), geraffte Leinenvorhänge, Mantel, Hängekorb und Kräuter wiegen sich sanft im Morgenluftzug.
- **Automatischer Fenster-Blick-Trigger (`src/game/windowObservation.ts`):** Solange der Spieler das Zimmer erkundet, bleiben Hofgeräusche dezent gedämpft am offenen Fenster und `NPC_Messenger` wartet im Nordwest-Bogen (`POI_Messenger_Entrance`). Sobald der Spieler aus dem Fenster blickt, eilt `NPC_Messenger` automatisch zum erstarrten `NPC_Listener` an den Wassertrog und das vollständige Hofgespräch (`overhear_WaterTrough`) startet von selbst mit voller Fenster-Klarheit und Live-Untertiteln.

---

## 3. Budgets & Hardware-WebGPU-Messwerte

| Tier-Datei | Bytes (dezimal) | MiB | `< 25 MB` Limit | Dreiecke (GLB) | Draw-Calls (GLB) | VRAM (Texturen) | KTX2 |
|---|---:|---:|:---:|---:|---:|---:|:---:|
| `env_low.glb` | `10.529.592` B | 10,04 | PASS | 124.422 | 137 | 17,41 MB | 68 / 68 |
| `env_med.glb` | `13.807.804` B | 13,17 | PASS | 124.422 | 137 | 32,91 MB | 68 / 68 |
| `env_high.glb` | `24.138.888` B | 23,02 | PASS | 124.422 | 137 | 60,90 MB | 68 / 68 |

- **Hardware-WebGPU ([`runtime_metrics.json`](runtime_metrics.json)):** `vendor: nvidia`, `architecture: pascal`, `isFallbackAdapter: false`, `consoleErrors: 0`, `nodeMaterialsOnly: true`, `envTriangles: 149.662 <= 150.000`, `drawCalls: 112–149 <= 150`, `mediaRecorderBytes: 62.987–217.894 > 0` in allen 8 Läufen (inkl. `?backend=webgl2`-Fallback).
