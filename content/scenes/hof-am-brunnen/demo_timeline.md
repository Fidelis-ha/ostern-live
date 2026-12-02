# Demo-Clip Timeline (22 Sekunden) – `hof-am-brunnen`

**Format:** 9:16 Hochkant-Smartphone-Story (HQ-Export 1080×1920, 30 fps, H.264 High, AAC 48 kHz, -14 LUFS; Live-Vorschau 720×1280)  
**Kamera-Charakter:** 26 mm Smartphone-Äquivalent, Augenhöhe `1,62 m`, dezentes organisches Handheld-Atmen beim Gehen und Stehen – **keine** weichen Kino-Kamerafahrten, **keine** Schnitte (ein durchgängiger 22-Sekunden-One-Take wie eine echte Instagram-Story).  
**Ziel für Prompt 14:** Diese Timeline ist die direkte Vorlage für `public/scenes/hof-am-brunnen/demo_timeline.json` und `pipeline/render_demo.mjs`.  
**Audio-Wiederverwendung:** Alle 5 Sprachzeilen stammen 1:1 aus `dialog.ink` und `regie_tts.json` (keine separaten Demo-Sonderaufnahmen nötig).

---

## Dramaturgische Struktur (3 Akte in 22 Sekunden)

| Abschnitt | Zeitfenster | Fokus | Kontrastwirkung |
|---|---|---|---|
| **Akt 1 · Alltag** | `0,0 – 7,0 s` | Brunnen (`POI_CourtyardWell`) → Werkbank (`POI_CarpenterBench`) | Lauter, heller, völlig normaler Morgen nach der Festwoche: Lachen, Wasser, Hobeln, Hühner. |
| **Akt 2 · Einbruch** | `7,0 – 15,0 s` | Gang/Schwenk zum Wassertrog (`POI_WaterTrough`) → `NPC_Messenger` direkt in die Kamera | Das Umfeld wird leiser (-6 dB Ducking); eine einzige Frau bleibt atemlos vor der Linse stehen. |
| **Akt 3 · Stillstand** | `15,0 – 22,0 s` | Blick auf `PROP_SpilledPitcher` (auslaufender Krug) → `NPC_Listener` → Endtafel | Absolute Ruhe trotz laufendem Wasser und fernem Hofleben; Kernsatz + Einblendung. |

---

## Sekundengenaue Timeline

| Zeit (s) | Kamera-Marker & Bewegung | Kameraziel (`POI_*` / Node) | Sprachzeile (`audio-id`) & Text | Animation & Look-At | Audio-Mix & Ambient | Sticker / Overlays / Untertitel |
|---|---|---|---|---|---|---|
| **0,0 – 0,5** | Start bei `CAM_Demo_Start` (nahe `SPAWN_Player`, Blick leicht links Richtung Hofmitte); sanftes Handheld-Einpendeln | `POI_CourtyardWell` | *(Stille / nur Hof-Atmo)* | `NPC_Well_1` (`Well_Chat_Laugh`), `NPC_Well_2` (`Well_Draw_Water`), `NPC_Carpenter` (`Carpenter_Plane_Loop`) | Hofgemurmel 0 dB, Hühner, Eimer/Wasser am Brunnen, fernes Hobeln | Einblendung oben links: Sticker **`08:14 Uhr`** + **`📍 Jerusalem · Hof am Brunnen`** (bleiben bis 6,5 s) |
| **0,5 – 4,0** | Leichter Schritt nach vorn Richtung Brunnen (`CAM_Demo_Well`, 1,62 m) | `POI_CourtyardWell` (`NPC_Well_1` & `NPC_Well_2`) | **`well1_overhear_01`** (`NPC_Well_1`, ~3,5 s): *„Zwei Münzen mehr für ein Maß Gerste! Die Händler tun so, als wäre immer noch Festwoche.“* | `NPC_Well_1`: `Well_Chat_Laugh`, Blick zu `NPC_Well_2`; `NPC_Well_2` lacht leicht und schöpft weiter | Brunnen-Zone fokussiert, Hofgemurmel -3 dB, Wasserplätschern am Brunnen klar hörbar | Live-Untertitel (unten, sauber über Safe-Area): Sprecherlabel „Nachbarin am Brunnen“ + Text |
| **4,0 – 4,3** | Organischer Rechtsschwenk (wie beim Filmen aus der Hand) Richtung Holzvordach | Übergang `POI_CourtyardWell` → `POI_CarpenterBench` | *(Kurze Atempause; 1–2 markante Hobelzüge)* | `NPC_Carpenter`: `Carpenter_Plane_Loop` | Hobel- und Klopfgeräusch tritt nach vorn | Sticker `08:14 Uhr` + Orts-Sticker noch sichtbar |
| **4,3 – 7,0** | Kamera hält kurz auf der Werkbank (`CAM_Demo_Carpenter`), beginnt ab 6,5 s Richtung Vordergrund rechts einzuschwenken | `POI_CarpenterBench` (`NPC_Carpenter`) | **`carpenter_overhear_01`** (`NPC_Carpenter`, ~3,6 s – startet bei 4,1 s, endet bei ~7,0 s, oder natürlicher Überlapp ab 6,8 s): *„Zwei Fingerbreit runter, dann schließt die Tür endlich. Trockenes Olivenholz verzeiht keinen schiefen Zug.“* | `NPC_Carpenter`: `Carpenter_Plane_Loop`, Blick `work` (nimmt Kamera nicht wahr – Alltag dreht sich weiter) | Werkbank fokussiert, Hofgemurmel präsent | Ab 6,5 s blenden die Orts-/Zeit-Sticker sanft aus |
| **7,0 – 7,4** | Zügiger, natürlicher Schwenk/2 Schritte nach rechts vorn zum Steintrog (`CAM_Demo_Trough`) | Übergang `POI_CarpenterBench` → `POI_WaterTrough` (`NPC_Messenger`) | *(Schritte auf gestampfter Erde; plötzliches Plätschern des auslaufenden Krugs wird hörbar)* | `NPC_Messenger` bemerkt den Stehenbleibenden, dreht Kopf & Oberkörper (`Messenger_Turn_To_Camera`, `look:camera`) | **Audio-Fokus wechselt auf `WaterTrough`:** Hofgemurmel & Werkbank werden weich um **-6 dB** gedämpft; `water_spill_loop` am Krug tritt deutlich hervor | Kurze Atem-Stille für maximalen Kontrast |
| **7,4 – 11,0** | Kamera steht ruhig auf `1,62 m` in ca. `1,4 m` Abstand vor der Botin (`CAM_Demo_Messenger`) | `POI_Messenger` (Halbnahe / Brustbild `NPC_Messenger`, Hintergrund zeigt noch belebten Hof!) | **`messenger_react_01`** (`NPC_Messenger`, ~3,6 s): *„Warte – du bleibst stehen? Glaubst du mir wenigstens? Alle anderen laufen einfach vorbei…“* | `NPC_Messenger`: `Messenger_Turn_To_Camera` → offene flehende Hände, direkter Blick `camera`, Visemes + leichte Brauenbewegung (`browInnerUp`) | Hof -6 dB, Wasserplätschern konstant leise im Hintergrund, Stimme direkt & trocken-nah | Ab 8,5 s erscheint dezenter Story-Sticker (oberes Drittel, leicht schräg): **`Alle machen einfach weiter…`** (bleibt bis 14,5 s). Live-Untertitel aktiv. |
| **11,0 – 15,0** | Minimales Handheld-Nachrücken / Verharren vor `NPC_Messenger`; sie deutet kurz Richtung Hof und wieder in die Linse | `POI_Messenger` (`NPC_Messenger`) | **`messenger_overhear_01`** (`NPC_Messenger`, ~4,0 s): *„Der schwere Stein war weggerollt! Das Grab war offen – und die Leinentücher lagen einfach leer da!“* | `NPC_Messenger`: `Messenger_Talk_Urgent_01`, `look:camera`, atemlose Gestik; im rechten Randbereich bereits der reglose Rücken/Schulter von `NPC_Listener` sichtbar | Hof -7 dB, `water_spill_loop` bleibt als akustischer Anker hörbar | Live-Untertitel aktiv; Sticker `Alle machen einfach weiter…` blendet bei 14,5 s aus |
| **15,0 – 16,2** | Langsamer, ruhiger Schwenk nach links/unten auf den Steinrand des Trogs (`CAM_Demo_Pitcher`) – und sofort wieder sanft hoch ins Gesicht des Mannes (`CAM_Demo_Listener`) | `PROP_SpilledPitcher` (0,8 s klar im Bild: Wasser läuft unaufhaltsam aus dem Tonkrug) → `POI_Listener` (`NPC_Listener`) | *(1,2 s Stille ohne Sprache – nur das gleichmäßige Plätschern des auslaufenden Wassers + fernes Hofgemurmel)* | `NPC_Listener`: `Listener_Look_Pitcher` – steht komplett still, blickt kurz hinunter auf `PROP_SpilledPitcher`, hebt dann langsam den Kopf zur `camera` | Hof -8 dB (weit weg, aber noch spürbar lebendig), `water_spill_loop` klar im Vordergrund | Keine Sticker – das Bild spricht allein |
| **16,2 – 20,2** | Ruhige, fast unbewegte Handheld-Einstellung auf `NPC_Listener` (Schulter/Gesicht, der auslaufende Krug im unteren Bilddrittel sichtbar) | `POI_Listener` (`NPC_Listener`, `look:camera`) | **`listener_reply_01`** (`NPC_Listener`, ~4,0 s): *„Lass ihn laufen. Heute Morgen war mir das noch wichtig. Jetzt nicht mehr.“* | `NPC_Listener`: endet `Listener_Look_Pitcher` → geht über in `Listener_Frozen_Breath`, ruhiger direkter Augenkontakt `camera`, minimales Blinzeln | Stimme tief, ruhig, nah; Wasser läuft unverändert weiter | Live-Untertitel aktiv |
| **20,2 – 22,0** | Kamera hält still auf Mann, Krug und belebtem Hof im Hintergrund (kein Schwarzbild-Schnitt, lebendiges Bild läuft weiter!) | `POI_WaterTrough` (Totale auf Mann + auslaufenden Krug + Hintergrund-Alltag) | *(Keine Sprache – 1,8 s nur das Wasser aus dem Krug und der ferne, weiterlaufende Hof)* | `NPC_Listener`: `Listener_Frozen_Breath`; im Hintergrund gehen Passanten und Brunnenfrauen unbeirrt weiter | Wasserplätschern + Hofgemurmel klingen weich aus (Fade-out ab 21,6 s für sauberen MP4-Abschluss) | Ruhige, klare Texteinblendung (zentriert, feiner dunkler Kontrastschatten statt schwerer Box):<br>**„Die Welt dreht sich weiter.<br>Für manche steht sie still.“**<br>`ostern-live.de` |

---

## Checkliste für Prompt 14 (Umsetzung & Abnahme)

1. **Gesamtdauer:** Exakt `22,0 s` (± `0,3 s` Toleranz laut Prompt 14). Falls TTS-Takes bei `carpenter_overhear_01` oder `messenger_overhear_01` ±0,3 s variieren, die Pausen bei `4,0 s`, `7,0 s` und `15,0 s` fein nachjustieren, sodass die drei Akt-Grenzen (ca. 7 s / 15 s / 22 s) erhalten bleiben.
2. **Benötigte Marker in `env_*.glb` (Bibel §5):**
   - Kameramarker: `CAM_Demo_Start`, `CAM_Demo_Well`, `CAM_Demo_Carpenter`, `CAM_Demo_Trough`, `CAM_Demo_Messenger`, `CAM_Demo_Pitcher`, `CAM_Demo_Listener`
   - Ziele/POIs: `POI_CourtyardWell`, `POI_CarpenterBench`, `POI_WaterTrough`, `POI_Messenger`, `POI_Listener`, `PROP_SpilledPitcher`
3. **In-App-Endbildschirm (nach Sekunde 22):**
   - Das Live-Bild der Szene läuft dahinter ruhig weiter (kein harter Abbruch), darüber erscheinen die drei Aktionen laut Prompt 14:
     - **„Nochmal ansehen“**
     - **„Als WhatsApp-Status herunterladen“**
     - **„Jetzt selbst spielen“**
4. **Verbotene Effekte beachten (Bibel §1):** Kein Slow-Motion, keine dramatische Musik, keine Vignette, kein Color Grading – die Gänsehaut entsteht ausschließlich durch den Kontrast aus Alltagsgeräuschen, direktem Blickkontakt und dem still auslaufenden Krug.
