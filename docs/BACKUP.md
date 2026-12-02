# Backup-Anleitung für `blender/` (Google Drive für Desktop)

> Der Ordner `blender/` enthält große Master-Dateien (`innenhof_master.blend`, Texturen, CC0-Packs, später Mocap-Quellen) und ist bewusst in `.gitignore` ausgeschlossen (Git-Limit: keine Dateien > 25 MB).
> Als Offsite-Backup steht das Google-One-AI-Pro-Abo des Projektleiters (2 TB Speicher) zur Verfügung.

---

## Status-Prüfung auf diesem Arbeitsrechner (02.12.2026)

- **Google Drive für Desktop:** **Derzeit NICHT installiert** (weder unter `C:\Program Files\Google\Drive File Stream` noch in der Windows-Programmliste gefunden).
- **Wichtiger Speicherplatz-Hinweis:** Laufwerk `C:` hat aktuell nur **~5,4 GB freien Speicher**, Laufwerk `G:` hat **~98 GB frei**. Der Google-Drive-Cache muss daher unbedingt auf `G:` gelegt werden!

---

## Schritt-für-Schritt-Einrichtung

### 1. Google Drive für Desktop installieren
1. Offiziellen Installer herunterladen: https://www.google.com/drive/download/ (`GoogleDriveSetup.exe`).
2. Installer ausführen und mit dem Google-Konto (2 TB AI-Pro-Abo) anmelden.

### 2. Cache-Verzeichnis auf Laufwerk `G:` umstellen (wichtig wegen `C:`!)
1. Google-Drive-Symbol in der Windows-Taskleiste anklicken → Zahnrad → **Einstellungen**.
2. Links auf **Einstellungen** (Zahnrad) → **Lokales Cache-Verzeichnis**.
3. Auf `G:\tmp\GoogleDriveCache` ändern (Ordner vorher anlegen) und Google Drive neu starten.

### 3. Ordner `blender/` zur Sicherung hinzufügen
1. In den Google-Drive-Einstellungen links **Mein Computer** auswählen.
2. Auf **Ordner hinzufügen** klicken und wählen:
   ```text
   G:\0_Claude\261127_Oster-App-Vorstellung\blender
   ```
3. Option **Mit Google Drive synchronisieren** aktivieren (nicht Google Fotos).
4. **Speichern** klicken. Die erste Synchronisierung lädt `innenhof_master.blend` (~87 MB), `baked_tex/` und `mh_cc0_packs/` automatisch in den Bereich *Computer → [PC-Name] → blender* in Google Drive hoch.

### 4. Optional: `.blend1`-Dateien & Arbeits-Disziplin
- Blender legt automatisch `.blend1`-Sicherungen neben `.blend`-Dateien an. Diese sind als lokales Rollback nützlich und werden mitgesichert; vor großen Meilensteinen zusätzlich eine benannte Kopie anlegen (z. B. `blender/archive/hof-am-brunnen_M1_final.blend`).
- `exports/` (gerenderte Demo-MP4s) kann bei Bedarf nach demselben Muster ergänzt werden.

### 5. Wiederherstellung im Notfall
- Google Drive im Browser öffnen → **Computer** → PC-Name → `blender` → gewünschte Version über Rechtsklick → **Versionen verwalten** herunterladen (Google Drive bewahrt Dateiversionen standardmäßig 30 Tage auf; wichtige Meilenstein-Stände über *Für immer behalten* pinnen).
