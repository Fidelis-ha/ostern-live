# Gate M5 — Vollständige Integration der Demo-Szene (`hof-am-brunnen`)

> **Status:** ✅ **BESTANDEN** (`2027-01-01`, `DEC-019`)
> **Renderer:** Echtes Hardware-WebGPU (`NVIDIA Pascal`, `isFallbackAdapter: false`) + verifizierter `WebGL2 (Fallback)`-Pfad (`?renderer=webgl`).
> **Ergebnis:** `assertionsPassed: true` · `0` Konsolenfehler · `0` Page-Errors · `0` HTTP-404s · `31/31` Vitest-Suites (`152/152` Tests) grün · `scene:validate --strict` (`0` Warnungen).

---

## 1. Visuelle Gesamtübersicht (Mobile `390×844` & WebGL2-Fallback)

Alle 8 Kernzustände der Story-Cam-App im echten Hardware-WebGPU- bzw. WebGL2-Browser (Start-Overlay im Obergemach, freies Erkunden im Aliyah, automatischer Fenster-Blick-Trigger + Live-Untertitel, 2× Tele-Zoom auf Hof & Wassertrog, Live-Aufnahme im Story-Editor mit Poster-Vorschau, Story-Archiv mit neuem 22-s-Demo-MP4, WebGL2-Fallback, Demo-Ende nach 4×-CPU-Throttling):

![Gate M5 8-Ansichten-Übersicht](00_gate_m5_uebersicht.png)

## 2. Desktop-Widescreen (`1280×720`, High-Tier + Debug-Telemetrie)

Realistischer SVG-Smartphone-Rahmen mit weichgezeichneten 3D-Seitenflügeln, `60 FPS`, Recast-NavMesh und aktivem Charakter-LOD-Streaming:

![Gate M5 Desktop Widescreen 1280x720](m5_08_desktop_widescreen_1280x720.png)

## 3. Neuer 22-Sekunden-Demo-Clip (`9:16`, Hardware-WebGPU High-Tier)

6-Frame-Kontaktbogen aus dem finalen Master-Export (`exports/ostern-live-demo-9x16.mp4`, `1080×1920`, `18,21 MB`) bzw. der Git-/Web-Kopie (`public/scenes/hof-am-brunnen/demo/ostern-live-demo-9x16.mp4`, `720×1280`, `5,12 MB < 25 MB` dezimal):
- **Akt 1 (`0–7 s`):** Alltag am Brunnen (`well1_overhear_01`) & Schreiner unter der Pergola
- **Akt 2 (`7–13,6 s`):** Schwenk zum Wassertrog & dringliche Ansprache der Botin (`messenger_react_01`, Rhubarb-Lippensync, Sticker *„Alle machen einfach weiter…“*)
- **Akt 3 (`13,6–22,0 s`):** Überlaufender Tonkrug (`PROP_SpilledPitcher`), Mann am Trog (`listener_reply_01`) & überlappungsfreie End-Card (`20,15–22,0 s`)

![Demo-Clip 6-Frame-Kontaktbogen](demo_contact_sheet.png)

---

## 4. Gemessene Gate-Metriken (`runtime_metrics.json`, `demo_ffprobe.json`, `budget_report.json`)

| Prüfung | Soll (`PROJEKT_BIBEL.md` / `DEC-019`) | Gemessen | Status |
|---|---|---|---|
| **Hardware-WebGPU-Adapter** | `ok === true`, `isFallbackAdapter === false` | `NVIDIA Pascal` (`WebGPU`), `isFallbackAdapter: false` | ✅ |
| **WebGL2-Fallback (`?renderer=webgl`)** | Rendert fehlerfrei | `WebGL2 (Fallback)`, `0` Fehler | ✅ |
| **Konsolen- / Seitenfehler / 404s** | `0` / `0` / `0` | `0` / `0` / `0` | ✅ |
| **Kein virtueller Joystick (`DEC-008`)** | `0` DOM-Knoten | `0` | ✅ |
| **Mobile Fenster-View (`390×844`, WebGPU)** | `<= 300.000` Tris, flüssig, Auto-Trigger | `175` Draw Calls, `189.202` Tris, Auto-Trigger + Untertitel aktiv | ✅ |
| **Desktop High (`1280×720`, WebGPU)** | `<= 200` High Draw Calls, `<= 300.000` Tris, SVG-Bezel | `179` Draw Calls, `190.860` Tris, `60 FPS`, SVG-Bezel sichtbar, `12/12` LOD-Rollen | ✅ |
| **Live-Aufnahme → Editor → Archiv** | `poster` vorhanden, Archiv spielt Demo-MP4 ohne Fallback | `editorHasPoster: true`, `archiveFallbackVisible: false`, `src: /scenes/hof-am-brunnen/demo/ostern-live-demo-9x16.mp4` | ✅ |
| **4×-CPU-Throttling Live-Demo-Sync** | `22,0 s ± 0,8 s` reale Wanduhrzeit | **`21,53 s`** (`withinTolerance22s: true`) | ✅ |
| **Demo-MP4 Web (`720×1280`)** | `< 25.000.000` Bytes dezimal, `30 fps`, AAC `48 kHz`, `-14 LUFS` | **`5.120.000` B** (`5,12 MB`), `22,00 s`, `30 fps`, `h264 High`, `aac 48 kHz` | ✅ |
| **Umgebungs-GLBs (`env_{low,med,high}.glb`)** | `<= 150.000` Env-Tris, `< 25.000.000` B dezimal | `126.651` Tris, `136` Env-Draw-Calls; `low` `10,51 MB`, `med` `13,81 MB`, `high` `22,29 MB` | ✅ |
| **Master-Animationen (`master_clips.glb`)** | 13 volle 56-Bone-Clips, `< 25 MB` | `553.976` B (`0,55 MB`), `13/13` Clips mit Bind-Pose-Retargeting | ✅ |
| **Scene-Validierung (`--strict`)** | `0` Fehler, `0` Warnungen | `Validation PASSED (0 warning(s))` | ✅ |
| **Vitest Unit- & Integrations-Tests** | 100 % grün | `31/31` Dateien, `152/152` Tests bestanden | ✅ |

---

## 5. Artefakte in diesem Ordner (relative Pfade)

- Übersichtstafel (8 Ansichten): [00_gate_m5_uebersicht.png](00_gate_m5_uebersicht.png)
- Desktop-Widescreen High-Tier: [m5_08_desktop_widescreen_1280x720.png](m5_08_desktop_widescreen_1280x720.png)
- Demo-Clip 6-Frame-Kontaktbogen: [demo_contact_sheet.png](demo_contact_sheet.png)
- Maschinenlesbare Laufzeit-Metriken: [runtime_metrics.json](runtime_metrics.json)
- Demo-MP4 `ffprobe`-Bericht: [demo_ffprobe.json](demo_ffprobe.json)
- GLB-Budget-Report: [budget_report.json](budget_report.json)

### Verbleibende optionale Feinschliff-/Vor-Launch-Punkte
1. **Prompt `06b` (CC0-/Sonniss-Ambient-WAVs):** Manuelle Downloads in `pipeline/in/ambient/` + `npm run ambient:build`, um die verbleibenden 5 Legacy-Ambient-Loops vor dem öffentlichen Launch abzulösen (derzeit fehlerfreier Fallback ohne 404s).
2. **Prompt `10` (Optionales Mocap-Upgrade):** `public/shared/animations/master_clips.glb` kann bei Bedarf später 1:1 mit Rokoko-Vision-FBX-Retargetings aus `mocap_src/*.mp4` angereichert werden.
3. **Prompts `15`–`17`:** Finale Code-Review-Runde, Cloudflare-Pages-Deployment & echtes Smartphone-Geräte-QA (iOS Safari / Android Chrome).
