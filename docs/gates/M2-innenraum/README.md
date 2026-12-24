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

## 2. Kernfunktionen & archäologische Umsetzung (`DEC-017`)

- **Strikter Innenraum (kein Zugang zum Hof):** `SPAWN_Player`, `NAV_Courtyard` (253 begehbare Quads auf `Z = 3,05 m`), `navigation.bounds` in `scene.json` und 7 geschlossene `COL_Interior_*`-Kollider begrenzen die Bewegung vollständig auf das Obergemach (`X ∈ [-3,72, +2,04]`, `Z ∈ [7,76, 10,78]`); die Westtür ist sichtbar mit einem schweren Holzriegel (*Beriach*) verschlossen.
- **Unverstellter Hofblick durch echte 1.-Jh.-Fenster (keine Notlösung Dachterrasse nötig):** Weites, unvergittertes Rundbogen-Hauptfenster (`2,60 m` breit, `POI_Window_Main`) + zweites Westfenster (`1,20 m` breit, `POI_Window_West`) mit tiefen Kalkstein-Laibungen, Fensterbank und nach innen geklappten Holzläden geben freien Blick auf Wassertrog, Botin & Mann, Zisterne (*Chulia*), *Tabun*, Basaltmühle, *Tekton*-Pergola, Tiere und Jerusalem-Horizont.
- **Realistische Tageszeit (`08:14` Uhr, April/Nisan) & indirektes Alltagswissen:**
  - Schräger `08:14`-Morgensonnenstrahl durch das Ostfenster quer über den Kalksteinboden Richtung Hoffenster (natürliche Blickführung ohne künstliche Pfeile).
  - Zusammengerollte Schilf-Schlafmatten (*Mahatzalot*, vgl. Mk 2,9) & gefaltete Wollmäntel (Morgenroutine).
  - Weiße Kalksteingefäße (*Keli Even*, Joh 2,6: *Qalal*, Handwaschbecher, Schale) neben der verriegelten Tür mit **Mesusa** am rechten Pfosten.
  - Niedriger herodianischer Steintisch auf einer Schilfmatte mit Bodenkissen, ungesäuertem Pessach-Fladenbrot (*Matzot*), Oliven, Feigen, Kräutern & Tonkrügen.
  - Sichtbare handbehauene Zypressen-Deckenbalken mit gebundener Schilflage (*Kaneh*) & Kalk-Lehm-Dach (*Ma'aziva*).
  - 4 echte eingemauerte Wandnischen (*Gomcha*) mit gelöschten, rußgeschwärzten herodianischen Öllampen (Tageszeit-Realismus am Morgen!), Ölkännchen, hoher Nische mit Schriftrollen-Krug, *Megillah* & *Tzitzit*-Leinentuch sowie Holztruhe, Vorratsamphoren, Palmwedel-Besen und erkalteter Kohleschale.
- **Automatischer Fenster-Blick-Trigger (`src/game/windowObservation.ts`):** Solange der Spieler das Zimmer erkundet, bleiben Hofgeräusche dezent gedämpft am offenen Fenster und `NPC_Messenger` wartet im Nordwest-Bogen (`POI_Messenger_Entrance`). Sobald der Spieler aus dem Fenster blickt, eilt `NPC_Messenger` automatisch zum erstarrten `NPC_Listener` an den Wassertrog und das vollständige Hofgespräch (`overhear_WaterTrough`) startet von selbst mit voller Fenster-Klarheit und Live-Untertiteln.

---

## 3. Budgets & Hardware-WebGPU-Messwerte

| Tier-Datei | Bytes (dezimal) | MiB | `< 25 MB` Limit | Dreiecke (GLB) | Draw-Calls (GLB) | VRAM (Texturen) | KTX2 |
|---|---:|---:|:---:|---:|---:|---:|:---:|
| `env_low.glb` | `9.176.932` B | 8,75 | PASS | 119.080 | 129 | 14,75 MB | 60 / 60 |
| `env_med.glb` | `12.111.584` B | 11,55 | PASS | 119.080 | 129 | 28,24 MB | 60 / 60 |
| `env_high.glb` | `24.890.800` B | 23,74 | PASS | 119.080 | 129 | 62,23 MB | 60 / 60 |

- **Hardware-WebGPU ([`runtime_metrics.json`](runtime_metrics.json)):** `vendor: nvidia`, `architecture: pascal`, `isFallbackAdapter: false`, `consoleErrors: 0`, `nodeMaterialsOnly: true`, `envTriangles: 144.268 <= 150.000`, `drawCalls: 74–150 <= 150`, `mediaRecorderBytes: 64.320–171.310 > 0` in allen 8 Läufen (inkl. `?backend=webgl2`-Fallback).
