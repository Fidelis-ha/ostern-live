# Qualitäts-Gates (Definition of Done)

> Gemäß `docs/PROJEKT_BIBEL.md` §12 gilt jeder Meilenstein (`M0`, `M1`, `M2`, …) erst als abgeschlossen, wenn sein Gate-Ordner vollständig ist und vom Projektleiter freigegeben wurde.

## Ordnerstruktur

```text
docs/gates/
├── README.md          ← diese Anleitung
├── M0/                ← Fundament (Baseline-Screenshots + Budget-Report)
├── M1/                ← Umgebung & Licht
├── M2/                ← Figuren, Animationen & Dialoge
└── ...
```

## Checkliste je Meilenstein-Gate

1. **Visuelle Abnahme (Screenshots):**
   - App-Meilensteine: Playwright-Screenshots in **390×844** (Smartphone 9:16) und **1280×720** (Desktop Breitbild) im Ordner `docs/gates/<Meilenstein>/` ablegen.
   - Blender-Meilensteine: zusätzlich Blender-MCP `look`-Renders direkt neben `Konzeptbild.jpg` prüfen.
   - Look-Check gegen Bibel §1 (kein Bloom, kein Grading, hell-grau-beiger Kalkstein, dokumentarisches Tageslicht).

2. **Budget-Messung (Bibel §6):**
   - `npm run budget:report` ausführen und das Messprotokoll in `docs/gates/<Meilenstein>/budget.txt` (oder `budget.json`) sichern.
   - Zielwerte Medium:
     - Sichtbare Dreiecke ≤ 300.000 (Umgebung Medium ≤ 150.000)
     - Draw Calls ≤ 150
     - GPU-Texturspeicher ≤ 180 MB
     - Download bis spielbar ≤ 15 MB, Medium komplett ≤ 45 MB

3. **Automatisierte Prüfungen:**
   - `npm run lint` → 0 Fehler
   - `npm run test` → alle Tests grün
   - `npm run build` → fehlerfreier Produktions-Build
   - `npm run scene:validate` → `scene.json` valide gegen Schema & GLB-Nodes

4. **Lizenz-Hygiene:**
   - Alle neu hinzugekommenen Fremd-Assets mit Quelle und Lizenz in `docs/CREDITS.md` eingetragen.

5. **Freigabe:**
   - Projektleiter prüft Screenshots und Messwerte im Gate-Ordner und gibt den Meilenstein frei, bevor der nächste Meilenstein startet.
