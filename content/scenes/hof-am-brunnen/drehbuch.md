# Drehbuch – Szene „Hof am Brunnen“ (`hof-am-brunnen`)

**Projekt:** ostern-live.de  
**Szene:** Gewöhnlicher Jerusalemer Wohnhof (Insula-Hofhaus)  
**Zeitpunkt:** Erster Tag nach dem Sabbat (Ostermorgen), ca. **08:14 Uhr**  
**Biblische Grundlage:** Mk 16,1–8 · Mt 28,1–10 · Lk 24,1–12 (sowie Lk 23,48–49; Joh 20,1–18)  
**Umfang:** 42 Sprachzeilen (19 passives Lauschen, 23 interaktive Dialogzeilen)  
**Ton:** Dokumentarischer Alltagsrealismus, heutiges glaubwürdiges Deutsch mit leichtem historischen Kolorit. Keine Predigtsprache, kein Pathos, kein Lutherdeutsch, keine modernen Begriffe in NPC-Mündern. Der Kontrast entsteht allein durch Tempo und Verhalten: **Der Hof macht weiter – am Trog steht die Zeit still.**

---

## 1. Identität der beiden Hauptfiguren (Festlegung: Variante A)

**Entscheidung des Projektleiters:** **Variante A** ist verbindlich gewählt.

### Variante A (GEWÄHLT): Unmittelbare Augenzeugin vom Grab & Bekannter aus dem Umfeld

- **Botin (`NPC_Messenger`):** **Maria, Mutter des Jakobus** (ca. 36 Jahre) – eine der Frauen, die in Mk 16,1, Mt 28,1 und Lk 24,10 namentlich als Zeuginnen des offenen Grabes genannt werden. Sie gehört nicht zu den prominent inszenierten Einzelszenen (wie Maria Magdalena in Joh 20,11–18), trägt einfache Alltagskleidung und kommt direkt vom Grab zurück in die Stadt, um die Nachricht *„den Elf und allen übrigen“* (Lk 24,9) zu bringen.
- **Mann am Trog (`NPC_Listener`):** **Jona** (ca. 35 Jahre, Name nur im Profil) – ein einfacher Arbeiter/Tagelöhner aus dem erweiterten Kreis der *„Bekannten“*, die am Freitag die Kreuzigung aus der Ferne miterlebt haben (Lk 23,49) und zu den *„übrigen“* (Lk 24,9) gehören. Kein Apostel (die Zwölf hielten sich laut Joh 20,19 hinter verschlossenen Türen auf), sondern ein Mann, der am Sonntagmorgen nach dem Sabbat versucht hat, schlicht in den Alltag zurückzufinden – Wasser holen, weitermachen –, bis Maria atemlos in den Hof stürmt.

**Biblische & dramaturgische Begründung:**
1. **Erste Hand statt Hörensagen:** In einer dokumentarischen Smartphone-Story trägt eine unmittelbare Augenzeugin („Ich war dort, im ersten Licht…“) ungleich stärker als eine Nacherzählung aus zweiter Hand.
2. **Kein Konflikt mit den Evangelien:** Maria, Mutter des Jakobus, ist bei allen drei Synoptikern am Grab belegt (Mk 16,1; Mt 28,1; Lk 24,10) und begegnet Jesus laut Mt 28,9 auf dem Rückweg. Gleichzeitig bleibt Maria Magdalenas intime Einzelszene am Grab (Joh 20,11–18, „Maria!“ – „Rabbuni!“) unangetastet und frei für eine mögliche weitere Szene in der Vollversion.
3. **Psychologische Fallhöhe beim Mann:** Weil er am Freitag alles verloren glaubte (Lk 23,49) und sich heute Morgen zurück in die Routine gezwungen hat, trifft ihn die Nachricht genau beim banalsten Handgriff des Tages – und lässt seinen Krug unbeachtet auslaufen.

### Variante B (verworfen): Nachbarin als Sekundärzeugin & skeptischer Hofbewohner

- Ursprüngliche Alternative (fiktive Nachbarin Mirjam als Sekundärzeugin + skeptischer Schwager/Nachbar Schimon) – zugunsten der stärkeren Augenzeugenschaft in Variante A verworfen.

---

## 2. Situation & Prämisse

- **Ort:** Ein enger, sonniger Wohnhof in Jerusalem, umgeben von zwei- bis dreigeschossigen Kalksteinhäusern (Insula-Bauweise). In der Mitte ein steinerner Brunnen mit Holzgestell; rechts hinten eine Werkbank unter einem Holzvordach; links vorn Säcke und Körbe mit Gerste; quer über den Hof gespannte Wäscheleinen; Hühner und eine Ziege; vorn rechts ein langer steinerner Wassertrog mit laufendem Zulauf.
- **Zeit:** Sonntagmorgen nach dem Pessach-Sabbat, ca. **08:14 Uhr**. Die Pilgerwoche klingt ab, das normale Arbeitsleben springt wieder an. Helles, neutrales Frühlingslicht.
- **Rolle des Spielers:** Ein fremder Beobachter mit einem „seltsamen Gerät“ (Smartphone im 9:16-Hochformat), der wie für eine Instagram-Story durch den Hof geht, lauscht und Menschen anspricht.
  - Die Bewohner kennen keine modernen Begriffe wie *Handy, Kamera, Video* oder *filmen*. Sie deuten das Gerät aus ihrer Welt heraus: *„schwarzer Spiegel“*, *„leuchtendes Kästchen“*, *„glänzendes Täfelchen“*, *„seltsames Ding“*.
  - Der Spieler kann jederzeit weggehen; keine Figur weist ihn ab, kein Gespräch endet in einer Sackgasse.

---

## 3. Figurenprofile (10 Figuren)

| ID | Rolle / Name (Profil) | Alter | Sprechweise | Innere Lage & Handlung |
|---|---|---|---|---|
| `NPC_Messenger` | Botin (Maria, Mutter des Jakobus) | ca. 36 | Schnell, atemlos, kurze Sätze, Pausen zum Luft holen; Stimme schwankt zwischen Zittern und klarer Gewissheit | Kommt direkt vom Grab/Rückweg. Überwältigt, verzweifelt darüber, dass die Stadt einfach weitermacht. Gestikuliert offen mit beiden Händen am Trog. |
| `NPC_Listener` | Erstarrter Mann am Trog (Profil: Jona) | ca. 35 | Sehr langsam, tief, leise, lange Pausen, kein Pathos, völlig unaufgeregt | Stand am Freitag von ferne bei der Kreuzigung (Lk 23,49). Wollte heute Morgen in den Alltag zurück. Steht nun reglos am Trog; sein umgekippter Tonkrug läuft unbeachtet aus. |
| `NPC_Well_1` | Wortführerin am Brunnen | ca. 38 | Lebhaft, zügig, klar, leicht amüsiert, alltagsnah | Schöpft Wasser, regt sich über Marktpreise nach der Festwoche auf, hält den Hof im Blick. |
| `NPC_Well_2` | Zweite Nachbarin am Brunnen | ca. 30 | Locker, warm, lacht leicht, schlagfertig | Reicht Krüge weiter, neckt `NPC_Well_1`, nimmt den Morgen leicht. |
| `NPC_Well_3` | Dritte Nachbarin am Brunnen | ca. 44 | Trocken-humorig, etwas gedämpfter, bodenständig | Zieht Wasser für die Familie, redet beiläufig über ihre Kinder. |
| `NPC_Carpenter` | Handwerker an der Werkbank | ca. 48 | Knorrig, tief, knapp, sachlich-brummig, ohne Bosheit | Hobelt an einer Tür aus trockenem Olivenholz. Will fertig werden; misstraut Gerüchten, respektiert ehrliches Handwerk. |
| `NPC_Grain` | Frau beim Getreidesortieren | ca. 56 | Ruhig, warm, bedächtig, weicher Klang | Kniet links vorn bei den Körben, verliest Steinchen aus Gerste. Scheucht beiläufig Hühner weg, beobachtet still den Trog – spürt als Einzige im Hof, dass dort etwas Echtes geschieht. |
| `NPC_Passerby_1` | Passant auf dem Weg zum Markt | ca. 34 | Zügig, offen, pragmatisch | Geht quer durch den Hof Richtung Durchgang, ruft kurz wegen der Wäsche, reagiert unkompliziert auf den Fremden. |
| `NPC_Passerby_2` | Passantin mit Korb | ca. 29 | Freundlich, nebenbei, leichtes Tempo | Geht durch den Hof, spricht im Vorbeigehen über Fladenbrot und Familienbesuch. |
| `NPC_Passerby_3` | Älterer Passant vom Tor | ca. 52 | Etwas gedämpfter, lakonisch | Kommt aus Richtung Stadttor, erwähnt beiläufig tuschelnde römische Wachen und Gerüchte bei den Gräbern. |

---

## 4. Raumplan der Gespräche (bezogen auf `Konzeptbild.jpg` & POIs)

```text
                [Hintere Häuser & Durchgänge · POI_Passerby]
        (NPC_Passerby_1..3 queren den Hof, Wäscheleinen darüber)
                                  │
    [Amphoren]     [Brunnen · POI_CourtyardWell]      [Werkbank · POI_CarpenterBench]
                   (NPC_Well_1..3, Wasser/Lachen)     (NPC_Carpenter hobelt Tür)
                                  │
    [Getreide · POI_GrainCorner]  │   (Hühner, Ziege)
    (NPC_Grain kniet bei Körben)  │
                                  │
                          [SPAWN_Player] ──► Blickrichtung Konzeptbild
                                  │
                                  └──► [Wassertrog · POI_WaterTrough] (vorn rechts)
                                       NPC_Messenger (rechts) ◄──► NPC_Listener (links)
                                       PROP_SpilledPitcher (läuft beständig aus)
```

- **Akustische Dramaturgie:** Im offenen Hof dominiert alltägliche Lebendigkeit (Lachen am Brunnen, Hobeln an der Werkbank, Hühner, Schritte). Nähert sich der Spieler dem Wassertrog (`< 3,5 m`, Blick auf `POI_WaterTrough`), dämpft der Audio-Mixer den Hof um ~6 dB; nur die Stimmen der beiden und das feine, gleichmäßige Plätschern des auslaufenden Krugs (`PROP_SpilledPitcher`) stehen im Vordergrund.

---

## 5. Alle Sprachzeilen (42 Zeilen)

### A. Passives Lauschen (19 Zeilen in 5 Zonen)

#### Zone 1 · Brunnen (`CourtyardWell`, 4 Loops)
1. **`well1_overhear_01`** (`NPC_Well_1`, ~3,5 s) *[auch Demo 0–7 s]*  
   > „Zwei Münzen mehr für ein Maß Gerste! Die Händler tun so, als wäre immer noch Festwoche.“
2. **`well2_overhear_01`** (`NPC_Well_2`, ~3,8 s)  
   > „Ach, lass die reden – reich mir lieber den zweiten Krug, sonst steh ich mittags noch hier.“
3. **`well3_overhear_01`** (`NPC_Well_3`, ~4,2 s)  
   > „Meine Kinder sind schon wieder über den ganzen Hof gerannt. Einmal ruhig Wasser holen, mehr will ich gar nicht.“
4. **`well1_overhear_02`** (`NPC_Well_1`, ~4,5 s)  
   > „Schau mal rüber zum Trog… die stehen da immer noch wie angewurzelt. Bestimmt wieder irgendein Gerücht vom Tor.“

#### Zone 2 · Werkbank (`CarpenterBench`, 3 Loops)
5. **`carpenter_overhear_01`** (`NPC_Carpenter`, ~3,6 s) *[auch Demo 0–7 s]*  
   > „Zwei Fingerbreit runter, dann schließt die Tür endlich. Trockenes Olivenholz verzeiht keinen schiefen Zug.“
6. **`carpenter_overhear_02`** (`NPC_Carpenter`, ~4,6 s)  
   > „Schon wieder stumpf, das Eisen… wenn ich heute nicht fertig werde, steht der Nachbar morgen früh wieder vor der Tür.“
7. **`carpenter_overhear_03`** (`NPC_Carpenter`, ~4,0 s)  
   > „Seit Freitag redet die halbe Stadt durcheinander. Aber vom Reden allein hält noch kein Riegel.“

#### Zone 3 · Getreide-Ecke (`GrainCorner`, 3 Loops)
8. **`grain_overhear_01`** (`NPC_Grain`, ~4,5 s)  
   > „Immer diese kleinen Steinchen zwischen der Gerste… wenn man nicht jede Handvoll verliest, knirscht heut Abend das Brot.“
9. **`grain_overhear_02`** (`NPC_Grain`, ~4,0 s)  
   > „Raus da, ihr Hühner – der Korb ist nicht für euch. Sucht euch eure Körner auf dem Boden.“
10. **`grain_overhear_03`** (`NPC_Grain`, ~4,5 s)  
    > „Komischer Morgen… die Sonne steht hoch wie immer, und trotzdem liegt irgendwas in der Luft.“

#### Zone 4 · Passanten (`CourtyardPath`, 4 Fetzen im Vorbeigehen)
11. **`passerby1_overhear_01`** (`NPC_Passerby_1`, ~3,8 s)  
    > „Komm, wir müssen zum Markt am Oberen Tor, bevor die Pilger wieder alles aufgekauft haben.“
12. **`passerby2_overhear_01`** (`NPC_Passerby_2`, ~4,2 s)  
    > „Hast du das frische Fladenbrot schon geholt? Meine Schwester kommt noch vor Mittag mit den Kindern vorbei.“
13. **`passerby3_overhear_01`** (`NPC_Passerby_3`, ~4,5 s)  
    > „Am Tor standen vorhin wieder römische Wachen und tuschelten. Irgendwas soll draußen bei den Gräbern gewesen sein.“
14. **`passerby1_overhear_02`** (`NPC_Passerby_1`, ~3,6 s)  
    > „Häng die Tücher lieber höher auf die Leine, sonst streift die Ziege wieder dran vorbei.“

#### Zone 5 · Wassertrog (`WaterTrough`, 5 Loops – das Zwiegespräch)
15. **`messenger_overhear_01`** (`NPC_Messenger`, ~4,0 s) *[auch Demo 7–15 s]*  
    > „Der schwere Stein war weggerollt! Das Grab war offen – und die Leinentücher lagen einfach leer da!“
16. **`listener_overhear_01`** (`NPC_Listener`, ~5,0 s)  
    > „Warte… langsam. Du zitterst ja am ganzen Leib. Wir haben doch am Freitag gesehen, wie sie ihn hineingelegt haben…“
17. **`messenger_overhear_02`** (`NPC_Messenger`, ~5,8 s)  
    > „Ich weiß! Ich war selbst mit den anderen Frauen dort, im ersten Licht, mit den Salbölen. Wir wussten nicht mal, wer uns den Stein wegrollen sollte.“
18. **`listener_overhear_02`** (`NPC_Listener`, ~3,4 s)  
    > „Und… und dann? Hat ihn jemand fortgebracht?“
19. **`messenger_overhear_03`** (`NPC_Messenger`, ~6,4 s)  
    > „Nein! Da standen zwei Engel in glänzenden Gewändern – sie sagten, er ist nicht bei den Toten. Und auf dem Rückweg stand er plötzlich selbst vor uns. Er lebt!“

---

### B. Interaktive Gespräche: Kamera-Reaktionen & Charisma-Antworten (23 Zeilen)

#### 1. Nachbarinnen am Brunnen (`NPC_Well_1` & `NPC_Well_2`)
- **Kamera-Reaktion · `well1_react_01`** (`NPC_Well_1`, ~4,2 s):  
  > „Nanu – was hältst du da in der Hand? Ein schwarzer Spiegel? Willst du uns etwa beim Wasserschleppen abmalen?“
- **Spieler-Option A (Humorvoll):** *„Ihr habt hier als Einzige den Überblick – das muss man einfach festhalten.“*  
  - **`well1_reply_01`** (`NPC_Well_1`, ~4,2 s):  
    > „Ha, da hast du recht! Ohne uns wüsste der halbe Hof nicht mal, wo oben und unten ist.“
  - **`well2_reply_01`** (`NPC_Well_2`, ~3,5 s):  
    > „Hör nicht auf sie – sie redet nur gern, damit jemand anders ihren Krug trägt!“
- **Spieler-Option B (Herzlich):** *„Ich sammle Eindrücke aus der Stadt. Euer Hof wirkt heute erstaunlich lebendig.“*  
  - **`well1_reply_02`** (`NPC_Well_1`, ~5,8 s):  
    > „Nach dem Sabbat und dem ganzen Festtrubel ist man froh, wenn wieder Ordnung einkehrt. Wasser holen, Brot backen, Wäsche raus – ganz normal eben.“
- **Spieler-Option C (Neugierig zum Trog):** *„Wisst ihr, was drüben am Wassertrog los ist? Die beiden wirken ganz anders.“*  
  - **`well1_reply_03`** (`NPC_Well_1`, ~6,8 s):  
    > „Keine Ahnung, sie kam vorhin völlig außer Atem durch den Durchgang gerannt. Irgendwas vom Garten draußen vor dem Tor – aber ehrlich gesagt, die Wäsche trocknet sich nicht von allein.“

#### 2. Handwerker an der Werkbank (`NPC_Carpenter`)
- **Kamera-Reaktion · `carpenter_react_01`** (`NPC_Carpenter`, ~5,0 s):  
  > „He, steh mir nicht im Licht – ich brauch den Schatten nicht auf dem Brett. Was ist das überhaupt für ein leuchtendes Kästchen?“
- **Spieler-Option A (Respektvoll):** *„Entschuldige, ich geh einen Schritt zurück. Saubere Arbeit – ich schau dir nur kurz zu.“*  
  - **`carpenter_reply_01`** (`NPC_Carpenter`, ~6,5 s):  
    > „Na gut, solange du mir nicht auf die Späne trittst. Schau her: saubere Zapfen, ehrliches Holz. In Jerusalem wird jeden Tag viel geredet – aber eine Tür muss schließen.“
- **Spieler-Option B (Pragmatisch):** *„Ich halte dich nicht auf. Merkst du heute etwas Besonderes in der Stadt?“*  
  - **`carpenter_reply_02`** (`NPC_Carpenter`, ~6,2 s):  
    > „Unruhe, ja – seit dem Festtag rennt ständig jemand mit großen Augen durch die Gassen. Aber ich kenn das. Morgen braucht trotzdem jeder wieder Brot und ein dichtes Dach.“
- **Spieler-Option C (Zum Trog hinübersehen):** *„Kennst du den Mann drüben am Trog? Er bewegt sich gar nicht mehr.“*  
  - **`carpenter_reply_03`** (`NPC_Carpenter`, ~7,0 s):  
    > „Den kenn ich, ja – eigentlich ein ruhiger, fleißiger Kerl. Keine Ahnung, was die Frau ihm da erzählt hat, dass er einfach seinen Krug vergisst. Aber das müssen die unter sich klären.“

#### 3. Frau beim Getreide (`NPC_Grain`)
- **Kamera-Reaktion · `grain_react_01`** (`NPC_Grain`, ~4,8 s):  
  > „Nanu – was hältst du mir denn da für ein glänzendes Täfelchen hin? Willst du mir etwa beim Körnerzählen helfen?“
- **Spieler-Option A (Freundlich):** *„Ich schaue nur still zu. Man sieht selten, wie viel Ruhe im täglichen Brot steckt.“*  
  - **`grain_reply_01`** (`NPC_Grain`, ~6,0 s):  
    > „Bleib ruhig einen Moment stehen, Gesellschaft beim Verlesen tut gut. Wenn die Hände beschäftigt sind, wird der Kopf ein bisschen klarer – nach dieser schweren Woche.“
- **Spieler-Option B (Aufmerksam zum Trog):** *„Du hast vorhin zum Trog geschaut. Was denkst du, was dort passiert ist?“*  
  - **`grain_reply_02`** (`NPC_Grain`, ~6,8 s):  
    > „Ich hör nur Fetzen, aber schau ihr ins Gesicht. Niemand rennt so durch die Stadt wegen eines bloßen Gerüchts. Sie zittert – und gleichzeitig leuchtet sie von innen.“

#### 4. Passant im Hof (`NPC_Passerby_1`)
- **Kamera-Reaktion · `passerby1_react_01`** (`NPC_Passerby_1`, ~3,8 s):  
  > „Hoppla, fast wär ich in dich reingelaufen! Was ist denn das für ein Ding in deiner Hand?“
- **Spieler-Option A (Charmant):** *„Keine Sorge – ich halte nur fest, wie Jerusalem an diesem Morgen aussieht.“*  
  - **`passerby1_reply_01`** (`NPC_Passerby_1`, ~4,5 s):  
    > „Na, dann lauf aber nicht zu langsam! Nach dem Fest gibt es genug aufzuräumen – die Stadt wartet auf niemanden.“
- **Spieler-Option B (Nachfragen):** *„Man hört am Tor seltsame Dinge heute Morgen – hast du etwas mitbekommen?“*  
  - **`passerby1_reply_02`** (`NPC_Passerby_1`, ~5,4 s):  
    > „Ach, nach Pessach brodelt Jerusalem immer. Manche sagen, eine Frau hätte drüben am Trog gerade was Unerhörtes erzählt – aber ich muss weiter.“

#### 5. Botin am Wassertrog (`NPC_Messenger`)
- **Kamera-Reaktion · `messenger_react_01`** (`NPC_Messenger`, ~3,6 s) *[KERNZEILE · auch Demo 7–15 s]*:  
  > „Warte – du bleibst stehen? Glaubst du mir wenigstens? Alle anderen laufen einfach vorbei…“
- **Spieler-Option A (Empathisch):** *„Ich höre dir zu. Erzähl mir genau, was passiert ist – ich halte es fest.“*  
  - **`messenger_reply_01`** (`NPC_Messenger`, ~8,2 s):  
    > „Danke, dass du nicht weggehst. Wir gingen im Morgengrauen zum Grab – wir wollten ihm nur den letzten Dienst tun. Aber der Stein war fort, das Grab leer… und dann begegnete er uns lebendig auf dem Weg.“
  - *Anschlussoptionen:* (1) Den Mann auf seinen Krug ansprechen (`listener_reply_01`) · (2) Fragen, wohin sie jetzt geht (`messenger_reply_03`) · (3) Ruhig nicken und weiterfilmen (Ende).
- **Spieler-Option B (Auf das Gerät eingehen):** *„Das hier in meiner Hand bewahrt diesen Augenblick. Was sollen andere sehen?“*  
  - **`messenger_reply_02`** (`NPC_Messenger`, ~8,5 s):  
    > „Ich weiß nicht, was für ein seltsames Ding du da hältst – aber zeig nicht nur mich! Schau dir den Hof an: Sie schöpfen Wasser, sie hobeln Holz, als wäre heute ein Tag wie gestern. Nichts ist mehr wie gestern!“
  - *Anschlussoptionen:* (1) Nachfragen, was am Grab geschah (`messenger_reply_01`) · (2) Den Mann auf seinen Krug ansprechen (`listener_reply_01`) · (3) Still bleiben (Ende).
- **Spieler-Option C (Zum Mann blicken):** *„Schau mal – sein Krug auf dem Rand läuft aus…“*  
  - Übergang direkt zu **`listener_reply_01`** (siehe unten).
- **Anschluss-Antwort · `messenger_reply_03`** (`NPC_Messenger`, ~6,2 s) *(auf „Und was machst du jetzt – wo gehst du hin?“)*:  
  > „Zu den anderen, die sich eingeschlossen haben. Manche werden denken, ich rede irre. Aber ich hab ihn gesehen – ich kann doch nicht einfach still bleiben.“

#### 6. Erstarrter Mann am Wassertrog (`NPC_Listener`)
- **Kamera-Reaktion · `listener_react_01`** (`NPC_Listener`, ~5,4 s) *(wenn zuerst direkt angesprochen)*:  
  > „Was… was hältst du mir da entgegen? Nein, schon gut… ich glaub, ich hab gerade vergessen, was ich hier eigentlich tun wollte.“
- **Spieler-Option A (Aufmerksam auf den Krug):** *„Dein Krug auf dem Steinrand – er läuft aus.“*  
  - **`listener_reply_01`** (`NPC_Listener`, ~4,0 s) *[KERNZEILE · auch Demo 15–22 s]*:  
    > „Lass ihn laufen. Heute Morgen war mir das noch wichtig. Jetzt nicht mehr.“
  - *Anschlussoptionen:* (1) „Warum ist es jetzt nicht mehr wichtig?“ (`listener_reply_03`) · (2) Zur Botin wenden (`messenger_reply_01`) · (3) Still weiterfilmen (Ende).
- **Spieler-Option B (Ruhig nachfragen):** *„Was hat dich so still gemacht?“*  
  - **`listener_reply_02`** (`NPC_Listener`, ~8,2 s):  
    > „Am Freitag stand ich weit hinten und hab zugesehen, wie alles endete. Heute Morgen hab ich meinen Krug genommen und mir gesagt: Mach einfach weiter. Und jetzt steht sie hier und sagt, das Grab ist leer.“
  - *Anschlussoptionen:* (1) „Dein Krug läuft über den Rand aus…“ (`listener_reply_01`) · (2) Zur Botin wenden (`messenger_reply_01`) · (3) Ruhig nicken (Ende).
- **Anschluss-Antwort · `listener_reply_03`** (`NPC_Listener`, ~6,5 s) *(auf „Warum ist es jetzt nicht mehr wichtig?“)*:  
  > „Weil man nicht einfach wieder in seinen alten Tag zurückgeht, wenn das stimmt. Wenn er lebt… dann stimmt nichts mehr von dem, womit ich mich gestern abgefunden habe.“
