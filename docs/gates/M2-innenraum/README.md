# Gate M2-Innenraum — Jerusalemer Obergemach (*Aliyah*, 1. Jh., `08:14` Uhr), 30-n.-Chr.-Tempel-Panorama & Fenster-Beobachtung

- **Meilenstein:** M2-Innenraum (`DEC-017` & `DEC-018`: Strikt begehbarer Wohn-Innenraum oberhalb des Südbogens ohne Hofzugang, herodianisches Zwillings-Rundbogenfenster mit freiem Hof- & 30-n.-Chr.-Tempelberg-Blick, `08:14`-Morgenlicht, 13-Punkte-Historien-Audit `Q1–Q13` & automatischer Fenster-Blick-Trigger)
- **Entscheidungslog:** [`DEC-017`](../../DECISIONS.md#dec-017-spieler-innenraum-aliyah--obergemach-mit-hofblick--automatischem-fenster-blick-trigger) · [`DEC-018`](../../DECISIONS.md#dec-018-umfassendes-historisches-13-punkte-audit-q1q13--haushöhen-fenster-bögen-alltag-30-n-chr-tempel-panorama--jerusalemer-tierwelt) · **Lizenznachweis:** [`docs/CREDITS.md` §2f](../../CREDITS.md)
- **Hardware-WebGPU-Nachweis:** Echter GPU-Adapter (`nvidia` Pascal / GTX 1070, `isFallbackAdapter: false`, `chrome-headless-new`), `consoleErrors: 0`, `nodeMaterialsOnly: true`, `assertionsPassed: true`, zusätzlicher `?backend=webgl2`-Fallback-Lauf grün ([`runtime_metrics.json`](runtime_metrics.json))
- **Live-App-E2E-Nachweis:** Spieler startet im Obergemach, Vorwärtsgehen (`W`) stoppt sicher an der Fensterbank (Hof physisch unerreichbar), Blick aus dem offenen Zwillingsbogen startet vollautomatisch die Ankunft der Botin am Wassertrog samt Live-Untertitel (*„Der schwere Stein war weggerollt! Das Grab war offen – und die Leinentücher lagen einfach leer da!“*) mit kreisenden April-Mauerseglern über dem Tempelberg

---

## 1. 6 Kern-Blickpunkte: Blender Cycles (oben) vs. Hardware-WebGPU Echtzeit (unten)

![Gate M2-Innenraum Cycles vs. Hardware-WebGPU](00_vergleich_aliyah_cycles_vs_webgpu.png)

### Live-App-E2E & Einzel-Screenshots

| Ansicht | Blender Cycles | Hardware-WebGPU / Live-App (`isFallbackAdapter: false`) |
|---|---|---|
| **1. Start im Obergemach (9:16)** (`SPAWN_Player`) | [cycles_01_aliyah_start_9x16.png](cycles_01_aliyah_start_9x16.png) | [webgpu_01_aliyah_start_9x16.png](webgpu_01_aliyah_start_9x16.png) · [app_01_live_aliyah_start.png](app_01_live_aliyah_start.png) |
| **2. Hauptfenster → Wassertrog, Botin & Hof** | [cycles_02_window_main_trough_9x16.png](cycles_02_window_main_trough_9x16.png) | [webgpu_02_window_main_trough_9x16.png](webgpu_02_window_main_trough_9x16.png) · [webgl2_fallback_window_390x844.png](webgl2_fallback_window_390x844.png) |
| **3. Hof-Panorama & 30-n.-Chr.-Tempelberg-Horizont** | [cycles_03_window_wide_courtyard_9x16.png](cycles_03_window_wide_courtyard_9x16.png) | [webgpu_03_window_wide_courtyard_9x16.png](webgpu_03_window_wide_courtyard_9x16.png) |
| **4. Westfenster → *Tabun*, *Kirah*, Basaltmühle & Ziege** | [cycles_04_window_west_tabun_9x16.png](cycles_04_window_west_tabun_9x16.png) | [webgpu_04_window_west_tabun_9x16.png](webgpu_04_window_west_tabun_9x16.png) |
| **5. Wohnbereich: Dachleiter, Lampenständer, *Keli Even* & Tür** | [cycles_05_interior_living_keli_door.png](cycles_05_interior_living_keli_door.png) | [webgpu_05_interior_living_keli_door.png](webgpu_05_interior_living_keli_door.png) |
| **6. `08:14`-Morgensonne, 3-Bein-Hocker, *Tris* & Ölberg-Blick** | [cycles_06_interior_morningsun_niches.png](cycles_06_interior_morningsun_niches.png) | [webgpu_06_interior_morningsun_niches.png](webgpu_06_interior_morningsun_niches.png) |
| **7. Live-App Auto-Trigger am Fenster (Botin, Tempel & Segler)** | — | [app_02_live_window_autotrigger.png](app_02_live_window_autotrigger.png) |
| **8. Desktop 16:9 High-Tier (`env_high.glb`, 2K-Lightmaps)** | — | [webgpu_desktop_1280x720_high.png](webgpu_desktop_1280x720_high.png) |
| **9. Außenansicht Südfassade (Südbogen + Zwillingsbogen)** | [cycles_07_exterior_south_facade_9x16.png](cycles_07_exterior_south_facade_9x16.png) | — |

---

## 2. Archäologische Umsetzung des 13-Punkte-Audits (`DEC-017` & `DEC-018`)

- **Strikter Innenraum (kein Hofzugang):** `SPAWN_Player` (`0,28 / 3,05 / 10,18`), `NAV_Courtyard` (202 Quads auf `Z = 3,05 m`), `navigation.bounds` in `scene.json` und 8 geschlossene `COL_Interior_*`-Kollider begrenzen die Bewegung vollständig auf das Obergemach; Westtür mit hölzernem *Beriach*-Riegel, Holzdübeln, Hanfschnur (Hld 5,4) & *Mesusa* verschlossen.
- **Architektur & Fenster (`Q1–Q4`, `Q8`, `Q10`):**
  - Nord-Hofhäuser authentisch auf 2 Stockwerke abgesenkt (`6,15–6,85 m`) mit sauber gekalkten *Ma'akeh*-Brüstungen;
  - Herodianisches **Zwillings-Halbkreisbogenfenster** (`R = 0,61 m`, je 9 Keilsteine, `16 cm` behauener Mittelpfeiler) statt 2,60-m-Korbbogen;
  - Alle 4 europäischen Scharnier-Fensterläden entfernt → abnehmbares Holz-Gitterwerk (*Soreg* / *Pekak ha-Chalon*, Mischna *Schabbat* 17,7) neben dem Westfenster und abnehmbares *Tris*-Brett unter der Ost-Fensterbank;
  - Moderne geraffte Gardinen entfernt → aufgerolltes *Vilon*-Sonnenschutztuch unter Zedernstange über dem Hauptfenster + gerade gesäumtes Leinen-*Vilon* am Ostfenster;
  - Handverstrichener *Gir*-Estrich, warmer *Tich*-Kalkputz mit anikonischem rotem Ocker-Sockelband, Öllampen-Rußpatina, steile Olivenholz-Dachleiter (*Sullam*) zur spaltbreit geöffneten Decken-Dachluke (*Arubbah*).
- **Pessach-Alltag im Zimmer & im Hof (`Q5`, `Q9`, `Q11`, `Q12`):**
  - **Zimmer:** `1,12 m` stehender Öllampen-Ständer (*Menorah*/*Ner*-Leuchter, Mt 5,15), 3-beiniger Olivenholz-Hocker (*Kise*), holzgedübelte Truhe (*Tevah*) mit Lederlasche, gemauerte *Megurah*-Vorratsecke, *Keli Even* + Tragekrug (*Kad*) & Stoff-Kopfring (*Kuvah*), poröser Verdunstungs-Kühlkrug (*Kuz*) auf der Haupt-Fensterbank, ausgescheuerte umgedrehte Backmulde (*Arevah*), *Bedikat-Chametz*-Lampe + Palm-/Federwedel & Ölfläschchen (*Pach*), Pilger-Wanderstab (*Mateh*) + Tasche & 3. Becher (Tosefta *Ma'aser Scheni* 1,12), *Masada*/*Cave-of-Letters*-Textilien, Spinnkorb, Handwebstuhl (*Nol*), Hängekorb & dichtes Trockenkräuterbund.
  - **Hof:** Zweiflammiger Lehm-Kochherd (*Kirah*, Mischna *Schabbat* 3) mit Kochtopf + Reisig/Dung-Brennstoff (*Gelel*) neben dem *Tabun*, steinerne Tierkrippe (*Evus*, Lk 2,7), steinerner Waschbottich + Kopfring nahe der Zisterne, verputztes Eck-Tonfallrohr (*Marzev*) mit Kalkmörtel-Schellen und Auffangbecken, rote April-*Kalanit*-Anemonen.
- **30-n.-Chr.-Jerusalem-Panorama & lebendige Tierwelt (`Q6`, `Q7`, `Q13`):**
  - Über den abgesenkten Dächern ragen gestaffelte Terrassenhäuser mit Dachlauben, die **herodianische Tempelberg-Stützmauer**, die **Königliche Stoa**, der weiß-goldene ***Heikhal*** mit tief zurückgesetztem purpur-karmesinrotem babylonischem **Tempelvorhang (*Parochet*)**, die viertürmige **Burg Antonia** sowie der **Ölberg** (im Osten & Norden) mit organischen Oliven-/Zypressen-Kronen und **Pessach-Pilgerzelten** empor.
  - Echtzeit-Mikroleben in WebGPU (deterministisch über `EngineClock` & `SeededRng`): **8 kreisende April-Mauersegler** (`FX_JerusalemSwifts`), aufsteigender weißer **Morgenopfer-Rauch** (`FX_TamidAltarSmoke`), Sonnenstrahl-Staubpartikel (`FX_AliyahSunbeamMotes`), sanft wehendes *Vilon*/Mantel/Hängekorb/Kräuterbund, Dach-Turteltauben (`ANIMAL_Dove_Roof`, `ANIMAL_Dove_Aliyah`), hüpfende/pickende Haussperlinge (`ANIMAL_Sparrow_Sill`, `ANIMAL_Sparrow_Yard`) und sonnende Hardun-Felseneidechse (`ANIMAL_Lizard_Parapet`).

---

## 3. Budgets & Hardware-WebGPU-Messwerte

| Tier-Datei | Bytes (dezimal) | MiB | `< 25 MB` Limit | Dreiecke (GLB) | Draw-Calls (GLB) | VRAM (Texturen) | KTX2 |
|---|---:|---:|:---:|---:|---:|---:|:---:|
| `env_low.glb` | `10.469.196` B | 9,98 | PASS | 119.934 | 132 | 17,41 MB | 68 / 68 |
| `env_med.glb` | `13.747.440` B | 13,11 | PASS | 119.934 | 132 | 32,91 MB | 68 / 68 |
| `env_high.glb` | `24.078.528` B | 22,96 | PASS | 119.934 | 132 | 60,90 MB | 68 / 68 |

- **Hardware-WebGPU ([`runtime_metrics.json`](runtime_metrics.json)):** `vendor: nvidia`, `architecture: pascal`, `isFallbackAdapter: false`, `consoleErrors: 0`, `nodeMaterialsOnly: true`, `envTriangles: 145.212 <= 150.000`, `drawCalls: 113–147 <= 150` across all 6 Gate views (`webgl2_fallback_check`: `138`), `mediaRecorderBytes: 32.866–209.381 > 0` in allen 8 Läufen.
