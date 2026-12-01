# ostern-live.de · Story-Cam im Jerusalemer Nachbarschaftshof

Sofort spielbare **First-Person 3D-Story-Cam Vertical-Slice-Demo** (Three.js + TypeScript + Vite + Blender MCP) für Smartphone-Hochkant (`9:16`) und Desktop-Breitbild (unscharfe Echtzeit-3D-Seitenränder + messerscharfes zentrales `9:16`-Smartphone).

## Schnellstart (Desktop & Smartphone im lokalen WLAN)

```bash
# 1. Entwicklungsserver mit lokalem HTTPS starten (für iOS/Android Gyroskop & WhatsApp navigator.share)
npm run dev
```

- Vite gibt im Terminal die lokale Netzwerk-URL aus, z. B. `https://192.168.x.x:5173/`.
- Öffne diese Adresse im gleichen WLAN auf **iPhone (Safari)** oder **Android (Chrome)** und bestätige einmalig das lokale Entwicklungszertifikat.
- Alternativ ohne SSL (reines HTTP auf Port 5173):
  ```bash
  npm run dev:http
  ```

## Fertiger 9:16-Demo-Clip (WhatsApp-Status kompatibel)

- **Fertige Videodatei (H.264 `yuv420p` + AAC Stereo, 720×1280, 30 FPS, 22 Sek.):**
  - `exports/ostern-live-demo-9x16.mp4`
  - Ebenfalls vorinstalliert im In-App-Story-Archiv unter `public/assets/demo/ostern-live-demo-9x16.mp4`.
- **Demo-Clip jederzeit neu aus der 3D-Engine rendern:**
  ```bash
  npm run render:demo
  ```

## Deutsche Charakter-Stimmen 1:1 durch echte Studio-Aufnahmen ersetzen

Alle 22 Sprachclips liegen als normalisierte `.mp3`-Dateien unter:

- `public/assets/audio/voices/*.mp3`
- Zentrale Zuordnung & Transkripte: `public/assets/audio/voices/voices_manifest.json`

**1:1-Austausch ohne Code-Änderung:**
Ersetze einfach beliebige `.mp3`-Dateien in `public/assets/audio/voices/` unter exakt demselben Dateinamen (z. B. `messenger_cam_react.mp3`, `messenger_reply_empathy.mp3`, `listener_reply_pitcher.mp3`, `well_cam_react.mp3`, `carpenter_cam_react.mp3`). Optional kannst du in `voices_manifest.json` das Feld `"duration"` anpassen oder `python scripts/generate_voices.py` erneut ausführen, um KI-Stimmen neu zu generieren.

## 3D-Assets & Blender-Masterdatei

- **Unkomprimierte Master-Szene (inkl. gepackter CC0-PBR-Texturen für Weiterverwendung z. B. in Unreal Engine):**
  - `blender/innenhof_master.blend`
- **Optimierter Web-/Mobile-Export (Draco + WebP, 10 geriggte MakeHuman-Charaktere, 15 Animations-Clips):**
  - `public/assets/innenhof.glb`
