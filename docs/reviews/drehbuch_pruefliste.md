# Theologische & historische Prüfliste – Drehbuch „Hof am Brunnen“

**Zweck:** Grundlage für die Prüfung durch Pastor / Theologe und Projektleiter **vor** der Vertonung (Prompt 06).  
**Geprüfte Dokumente:**
- `content/scenes/hof-am-brunnen/drehbuch.md`
- `content/scenes/hof-am-brunnen/dialog.ink`
- `content/scenes/hof-am-brunnen/demo_timeline.md`

**Biblische Referenztexte:** Mk 16,1–8 · Mt 28,1–10 · Lk 24,1–12 · Lk 23,48–49 · Joh 20,1–18 (Randbezug: Mt 28,11)

---

## 1. Übersicht: Biblisch belegt vs. erzählerisch interpretiert

| Element im Drehbuch | Status | Grundlage / Begründung | Betroffene Audio-IDs |
|---|---|---|---|
| **Zeitpunkt: Erster Tag nach dem Sabbat, früher Morgen** (hier ca. 08:14 Uhr) | **Biblisch belegt** (genaue Uhrzeit erzählerisch gesetzt) | Alle vier Evangelien verorten den Gang zum Grab im Morgengrauen nach dem Sabbat (Mk 16,2; Mt 28,1; Lk 24,1; Joh 20,1). 08:14 Uhr erlaubt helles, neutrales Morgenlicht (vgl. `Konzeptbild.jpg`) und die Rückkehr der Frauen in die Stadt. | alle / Sticker `08:14 Uhr` |
| **Frauen gehen im ersten Licht mit Salbölen zum Grab, Sorge um den schweren Stein** | **Biblisch belegt** | Mk 16,1–3; Lk 24,1. | `messenger_overhear_02`, `messenger_reply_01` |
| **Stein weggerollt, Grab offen, Leinentücher leer** | **Biblisch belegt** | Mk 16,4; Lk 24,2–3.12; Joh 20,5–7. | `messenger_overhear_01`, `messenger_reply_01` |
| **Botschaft am Grab („nicht bei den Toten“) & Begegnung mit dem Auferstandenen auf dem Rückweg** | **Biblisch belegt** (synoptisch zusammengeführt) | Botschaft: Lk 24,5–6 / Mk 16,6. Begegnung der Frauen auf dem Rückweg: **Mt 28,9**. Bewusst **ohne** Maria Magdalenas Einzelszene („beim Namen gerufen“, Joh 20,16), um die Evangelien nicht zu vermischen. | `messenger_overhear_03`, `messenger_reply_01` |
| **Unglaube / Abtun als Gerücht & eingeschlossene Jünger** | **Biblisch belegt** | Lk 24,11 (*„es erschienen ihnen diese Worte wie Geschwätz“*); Joh 20,19 (verschlossene Türen aus Furcht). | `well1_overhear_02`, `messenger_reply_03` |
| **Tuschelnde römische Wachen am Tor / Gerüchte bei den Gräbern** | **Biblischer Randbezug (leicht erweitert)** | Mt 28,11 erwähnt Wachen, die in die Stadt kommen und berichten, was geschehen war. Dass ein Passant tuschelnde Wachen am Tor aufschnappt, ist erzählerische Ausgestaltung dieses Details. | `passerby3_overhear_01` |
| **Identität der Botin (`NPC_Messenger`)** | **Erzählerisch gewählt (Variante A festgelegt)** | **Variante A (gewählt):** Maria, Mutter des Jakobus (Mk 16,1; Mt 28,1; Lk 24,10 – biblisch belegte Augenzeugin, keine Überschneidung mit Joh 20). | alle `messenger_*` |
| **Identität des Mannes am Trog (`NPC_Listener`)** | **Erzählerisch interpretiert auf biblischer Basis (Variante A)** | **Variante A (gewählt):** Ein nicht namentlich genannter Bekannter/Sympathisant aus dem Kreis derer, die am Freitag von ferne zusahen (Lk 23,49) und zu *„allen übrigen“* (Lk 24,9) gehören. | alle `listener_*` |
| **Alltag im Jerusalemer Wohnhof & Kontrast zum auslaufenden Krug** | **Erzählerisch / dramaturgisch erfunden** | Die Evangelien schildern keinen konkreten Wohnhof; der Kontrast zwischen normal weiterlaufendem Alltag nach dem Pessach-Sabbat und dem Erschrecken/Stillstand der Betroffenen ist die zentrale künstlerische Prämisse von `ostern-live.de`. | Brunnen, Werkbank, Getreide, Passanten, `listener_reply_01` |
| **Spieler als fremder Beobachter mit „seltsamem Gerät“** | **Rahmenhandlung / Medium** | Bewusster erzählerischer Kunstgriff (Story-Cam). Figuren nutzen bewusst keine modernen Wörter, sondern bleiben in ihrer Wahrnehmungswelt („schwarzer Spiegel“, „leuchtendes Kästchen“). | alle `*_react_01`, `messenger_reply_02` |

---

## 2. Konkrete Prüffragen für die theologische Freigabe

Bitte bei der Durchsicht jeweils ankreuzen oder kommentieren:

### Frage 1 · Identität der Hauptfiguren (Vorentscheidung: Variante A)
- [x] **Variante A (Gewählt):** Botin = *Maria, Mutter des Jakobus* (unmittelbare Augenzeugin nach Mk 16,1; Mt 28,1.9; Lk 24,10); Mann = *Bekannter aus dem weiteren Umfeld* (Lk 23,49 / Lk 24,9).
- [ ] **Variante A2:** Botin = *Johanna* (Lk 24,10; Lk 8,3) statt Maria, Mutter des Jakobus.
- [ ] **Variante B (verworfen):** Botin = fiktive Nachbarin (hat es gerade von den Frauen/Jüngern gehört); Mann = ihr skeptischer Nachbar/Schwager.
- **Prüffrage:** Soll die Botin ihren Namen im Dialog weiterhin **nicht** ausdrücklich nennen (dokumentarische Direktheit) oder sich namentlich vorstellen?

### Frage 2 · Zusammenführung der synoptischen Osterberichte
- In `messenger_overhear_03` heißt es: *„Da waren Stimmen, hell wie der Morgen – sie sagten, er ist nicht bei den Toten. Und auf dem Rückweg stand er plötzlich selbst vor uns. Er lebt!“*
- **Prüffrage:** Ist die poetisch-zurückhaltende Umschreibung *„Stimmen, hell wie der Morgen“* (statt explizit „zwei Engel in glänzenden Gewändern“, Lk 24,4) theologisch sauber, oder sollte die Engelserscheinung klarer benannt werden?
- **Prüffrage:** Ist die Kombination aus Lk 24,1–10 (Salböle, leeres Grab, Botschaft) und Mt 28,9 (Begegnung auf dem Rückweg) stimmig – und ist es sinnvoll, Maria Magdalenas *„beim Namen gerufen“* (Joh 20,16) bewusst **auszulassen**, damit eine spätere Gartenszene eigenständig bleibt?
#### Antwort
Es soll von Engelerscheinungen gesprochen werden. Die Evangelien berichten ja auch.direkt 

### Frage 3 · Kernaussage des Mannes zur Bedeutung der Auferstehung
- In `listener_reply_03` sagt der Mann: *„Weil man nicht einfach wieder in seinen alten Tag zurückgeht, wenn das stimmt. Wenn er lebt… dann stimmt nichts mehr von dem, womit ich mich gestern abgefunden habe.“*
- **Prüffrage:** Trifft dieser Satz den existenziellen Kern von Ostern (Bruch mit der Endgültigkeit des Todes / Resignation) glaubwürdig und ohne dogmatische Überfrachtung? Gibt es Formulierungen, die missverständlich sein könnten?

### Frage 4 · Einordnung des Karfreitags im Rückblick des Mannes
- In `listener_reply_02` sagt er: *„Am Freitag stand ich weit hinten und hab zugesehen, wie alles endete.“*
- **Prüffrage:** Ist die Anknüpfung an Lk 23,49 (*„alle, die ihm bekannt waren, standen von ferne und sahen das alles“*) und die schlichte Bezeichnung „Freitag“ (für heutige Nutzer verständlich; historisch wäre es der *Rüsttag / Erev Schabbat*) so in Ordnung, oder sollte „Rüsttag“ statt „Freitag“ verwendet werden? *(Hinweis: „Freitag“ ist für kirchenferne Nutzer sofort klar, „Rüsttag“ historisch präziser, aber erklärungsbedürftig.)*

### Frage 5 · Römische Wachen am Tor (`passerby3_overhear_01`)
- Zeile: *„Am Tor standen vorhin wieder römische Wachen und tuschelten. Irgendwas soll draußen bei den Gräbern gewesen sein.“*
- **Prüffrage:** Historisch-exegetisch ist umstritten, ob die Grabwache (Mt 27,65; 28,11) aus römischen Soldaten oder jüdischer Tempelwache bestand (das griechische *koustodia* kann beides meinen, traditionell meist römisch gedeutet). Soll es schlicht **„Wachen“** (ohne „römische“) heißen, um diese exegetische Detailfrage offen zu halten? *(Empfehlung bei Unsicherheit: „Am Tor standen vorhin wieder Wachen und tuschelten…“ – klingt genauso stark und ist exegetisch unangreifbar!)*

### Frage 6 · Ton, Alltagssprache & Zielgruppen-Wirkung
- **Prüffrage:** Wirkt der Übergang vom lockeren Brunnen-Alltag (Marktpreise, Kinder, Wäsche, Hobeln) zur Ernsthaftigkeit am Trog respektvoll und nicht banalisierend?
- **Prüffrage:** Wirkt die Darstellung der Nachbarinnen und des Handwerkers fair (kein abwertendes „die dummen Ungläubigen“, sondern nachvollziehbarer Alltag, in dem man selbst stecken könnte)?

### Frage 7 · Historisches Kolorit (Judäa, 1. Jh.)
- Geprüft und bewusst vermieden wurden: moderne Kamera-Begriffe, falsche Währungssummen (statt „drei Schekel für Gerste“ nun neutral „zwei Münzen mehr für ein Maß Gerste“), Glasfenster, Kitsch.
- **Prüffrage:** Sind Begriffe wie *Pessach*, *Sabbat*, *Festwoche*, *Oberes Tor*, *Salböle*, *Olivenholz*, *Gerste*, *Fladenbrot* stimmig und verständlich?

---

## 3. Freigabe-Vermerk (vor Prompt 06 ausfüllen)

- **Gewählte Variante (Botin / Mann):** `[x] A` · `[ ] A2 (Johanna)` · `[ ] B`
- **Änderungswünsche an einzelnen Zeilen (Audio-ID + Änderung):**
  - `messenger_overhear_03`: gemäß Antwort zu Frage 2 angepasst auf direkte Benennung der Engelserscheinung (*„Nein! Da standen zwei Engel in glänzenden Gewändern – sie sagten, er ist nicht bei den Toten. Und auf dem Rückweg stand er plötzlich selbst vor uns. Er lebt!“*) und synchronisiert in `drehbuch.md`, `dialog.ink` und `regie_tts.json`.
  - Freigegeben inkl. der vom Projektleiter im Dokument eingetragenen Anmerkungen (Stimmen werden über das Google-AI-Pro-Abo / Gemini TTS erzeugt).
- **Theologische Prüfung:** Freigegeben (Variante A, Stand 2026-12-14)
- **Freigabe Projektleiter für Vertonung (Prompt 06):** **2026-12-14 — Freigegeben** (Prompt 06 darf sofort starten)
