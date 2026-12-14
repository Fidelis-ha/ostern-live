// ostern-live.de – Dialogskript Szene "Hof am Brunnen" (hof-am-brunnen)
// Konform zu docs/PROJEKT_BIBEL.md (§5, §9) und content/scenes/hof-am-brunnen/drehbuch.md
// Tags pro gesprochener Zeile: # speaker:<ID> # audio:<id> # anim:<Clip> # look:<Ziel> # emotion:<Stimmung>

VAR met_messenger = false
VAR met_listener = false
VAR heard_pitcher_line = false
VAR heard_tomb_story = false

-> start

=== start ===
// Einstiegspunkt für automatisierte Pfadtests und Inky-Vorschau.
// Die Engine springt zur Laufzeit direkt per ChoosePathString in die jeweiligen Knots.
+ [Wassertrog: Botin ansprechen] -> interact_NPC_Messenger
+ [Wassertrog: Mann am Krug ansprechen] -> interact_NPC_Listener
+ [Brunnen: Nachbarinnen ansprechen] -> interact_NPC_Well_1
+ [Werkbank: Handwerker ansprechen] -> interact_NPC_Carpenter
+ [Getreide-Ecke: Frau ansprechen] -> interact_NPC_Grain
+ [Hofweg: Passanten ansprechen] -> interact_NPC_Passerby_1
+ [Lauschen: Brunnen] -> overhear_CourtyardWell
+ [Lauschen: Werkbank] -> overhear_CarpenterBench
+ [Lauschen: Getreide-Ecke] -> overhear_GrainCorner
+ [Lauschen: Passanten] -> overhear_CourtyardPath
+ [Lauschen: Wassertrog] -> overhear_WaterTrough
+ [Demo-Clip Sequenz (22 Sek.)] -> demo_clip

// ============================================================================
// PASSIVES LAUSCHEN (5 Zonen, 19 Sprachzeilen)
// ============================================================================

=== overhear_CourtyardWell ===
Zwei Münzen mehr für ein Maß Gerste! Die Händler tun so, als wäre immer noch Festwoche. # speaker:NPC_Well_1 # audio:well1_overhear_01 # anim:Well_Chat_Laugh # look:NPC_Well_2 # emotion:entruestet_lebhaft
Ach, lass die reden – reich mir lieber den zweiten Krug, sonst steh ich mittags noch hier. # speaker:NPC_Well_2 # audio:well2_overhear_01 # anim:Well_Draw_Water # look:NPC_Well_1 # emotion:gelassen_heiter
Meine Kinder sind schon wieder über den ganzen Hof gerannt. Einmal ruhig Wasser holen, mehr will ich gar nicht. # speaker:NPC_Well_3 # audio:well3_overhear_01 # anim:Well_Draw_Water # look:NPC_Well_1 # emotion:trocken_humorig
Schau mal rüber zum Trog… die stehen da immer noch wie angewurzelt. Bestimmt wieder irgendein Gerücht vom Tor. # speaker:NPC_Well_1 # audio:well1_overhear_02 # anim:Well_Chat_Laugh # look:POI_WaterTrough # emotion:neugierig_beilaeufig
-> END

=== overhear_CarpenterBench ===
Zwei Fingerbreit runter, dann schließt die Tür endlich. Trockenes Olivenholz verzeiht keinen schiefen Zug. # speaker:NPC_Carpenter # audio:carpenter_overhear_01 # anim:Carpenter_Plane_Loop # look:work # emotion:konzentriert
Schon wieder stumpf, das Eisen… wenn ich heute nicht fertig werde, steht der Nachbar morgen früh wieder vor der Tür. # speaker:NPC_Carpenter # audio:carpenter_overhear_02 # anim:Carpenter_Plane_Loop # look:work # emotion:brummig
Seit Freitag redet die halbe Stadt durcheinander. Aber vom Reden allein hält noch kein Riegel. # speaker:NPC_Carpenter # audio:carpenter_overhear_03 # anim:Carpenter_Plane_Loop # look:work # emotion:nuechtern
-> END

=== overhear_GrainCorner ===
Immer diese kleinen Steinchen zwischen der Gerste… wenn man nicht jede Handvoll verliest, knirscht heut Abend das Brot. # speaker:NPC_Grain # audio:grain_overhear_01 # anim:Grain_Sort_Loop # look:work # emotion:ruhig
Raus da, ihr Hühner – der Korb ist nicht für euch. Sucht euch eure Körner auf dem Boden. # speaker:NPC_Grain # audio:grain_overhear_02 # anim:Grain_Sort_Loop # look:ground # emotion:sanft_schmunzelnd
Komischer Morgen… die Sonne steht hoch wie immer, und trotzdem liegt irgendwas in der Luft. # speaker:NPC_Grain # audio:grain_overhear_03 # anim:Grain_Sort_Loop # look:POI_WaterTrough # emotion:nachdenklich
-> END

=== overhear_CourtyardPath ===
Komm, wir müssen zum Markt am Oberen Tor, bevor die Pilger wieder alles aufgekauft haben. # speaker:NPC_Passerby_1 # audio:passerby1_overhear_01 # anim:Passerby_Walk # look:forward # emotion:eifrig
Hast du das frische Fladenbrot schon geholt? Meine Schwester kommt noch vor Mittag mit den Kindern vorbei. # speaker:NPC_Passerby_2 # audio:passerby2_overhear_01 # anim:Passerby_Walk_Basket # look:forward # emotion:alltaeglich_warm
Am Tor standen vorhin wieder römische Wachen und tuschelten. Irgendwas soll draußen bei den Gräbern gewesen sein. # speaker:NPC_Passerby_3 # audio:passerby3_overhear_01 # anim:Passerby_Walk # look:forward # emotion:gedaempft_beilaeufig
Häng die Tücher lieber höher auf die Leine, sonst streift die Ziege wieder dran vorbei. # speaker:NPC_Passerby_1 # audio:passerby1_overhear_02 # anim:Passerby_Walk # look:POI_CourtyardWell # emotion:rufend_pragmatisch
-> END

=== overhear_WaterTrough ===
Der schwere Stein war weggerollt! Das Grab war offen – und die Leinentücher lagen einfach leer da! # speaker:NPC_Messenger # audio:messenger_overhear_01 # anim:Messenger_Talk_Urgent_01 # look:NPC_Listener # emotion:atemlos_dringlich
Warte… langsam. Du zitterst ja am ganzen Leib. Wir haben doch am Freitag gesehen, wie sie ihn hineingelegt haben… # speaker:NPC_Listener # audio:listener_overhear_01 # anim:Listener_Frozen_Breath # look:NPC_Messenger # emotion:erschuettert_leise
Ich weiß! Ich war selbst mit den anderen Frauen dort, im ersten Licht, mit den Salbölen. Wir wussten nicht mal, wer uns den Stein wegrollen sollte. # speaker:NPC_Messenger # audio:messenger_overhear_02 # anim:Messenger_Talk_Urgent_02 # look:NPC_Listener # emotion:gehetzt_aufgewuehlt
Und… und dann? Hat ihn jemand fortgebracht? # speaker:NPC_Listener # audio:listener_overhear_02 # anim:Listener_Frozen_Breath # look:NPC_Messenger # emotion:fluesternd_stockend
Nein! Da standen zwei Engel in glänzenden Gewändern – sie sagten, er ist nicht bei den Toten. Und auf dem Rückweg stand er plötzlich selbst vor uns. Er lebt! # speaker:NPC_Messenger # audio:messenger_overhear_03 # anim:Messenger_Talk_Urgent_01 # look:NPC_Listener # emotion:ueberwaeltigt_zitternd
-> END

// ============================================================================
// INTERAKTIVE DIALOGE (Kamera-Reaktion + Charisma-Optionen, 23 Sprachzeilen)
// ============================================================================

=== interact_NPC_Well_1 ===
Nanu – was hältst du da in der Hand? Ein schwarzer Spiegel? Willst du uns etwa beim Wasserschleppen abmalen? # speaker:NPC_Well_1 # audio:well1_react_01 # anim:Well_Chat_Laugh # look:camera # emotion:ueberrascht_amuesiert

* [Humorvoll: „Ihr habt hier als Einzige den Überblick – das muss man einfach festhalten.“]
    Ha, da hast du recht! Ohne uns wüsste der halbe Hof nicht mal, wo oben und unten ist. # speaker:NPC_Well_1 # audio:well1_reply_01 # anim:Well_Chat_Laugh # look:camera # emotion:lachend_stolz
    Hör nicht auf sie – sie redet nur gern, damit jemand anders ihren Krug trägt! # speaker:NPC_Well_2 # audio:well2_reply_01 # anim:Well_Chat_Laugh # look:camera # emotion:neckend_herzlich
    -> END

* [Herzlich: „Ich sammle Eindrücke aus der Stadt. Euer Hof wirkt heute erstaunlich lebendig.“]
    Nach dem Sabbat und dem ganzen Festtrubel ist man froh, wenn wieder Ordnung einkehrt. Wasser holen, Brot backen, Wäsche raus – ganz normal eben. # speaker:NPC_Well_1 # audio:well1_reply_02 # anim:Well_Draw_Water # look:camera # emotion:warm_bodenstaendig
    -> END

* [Neugierig: „Wisst ihr, was drüben am Wassertrog los ist? Die beiden wirken ganz anders.“]
    Keine Ahnung, sie kam vorhin völlig außer Atem durch den Durchgang gerannt. Irgendwas vom Garten draußen vor dem Tor – aber ehrlich gesagt, die Wäsche trocknet sich nicht von allein. # speaker:NPC_Well_1 # audio:well1_reply_03 # anim:Well_Chat_Laugh # look:POI_WaterTrough # emotion:pragmatisch_abwinkend
    -> END

=== interact_NPC_Carpenter ===
He, steh mir nicht im Licht – ich brauch den Schatten nicht auf dem Brett. Was ist das überhaupt für ein leuchtendes Kästchen? # speaker:NPC_Carpenter # audio:carpenter_react_01 # anim:Carpenter_Look_Up_Skeptical # look:camera # emotion:brummig_skeptisch

* [Respektvoll: „Entschuldige, ich geh einen Schritt zurück. Saubere Arbeit – ich schau dir nur kurz zu.“]
    Na gut, solange du mir nicht auf die Späne trittst. Schau her: saubere Zapfen, ehrliches Holz. In Jerusalem wird jeden Tag viel geredet – aber eine Tür muss schließen. # speaker:NPC_Carpenter # audio:carpenter_reply_01 # anim:Carpenter_Look_Up_Skeptical # look:camera # emotion:stolz_knorrig
    -> END

* [Pragmatisch: „Ich halte dich nicht auf. Merkst du heute etwas Besonderes in der Stadt?“]
    Unruhe, ja – seit dem Festtag rennt ständig jemand mit großen Augen durch die Gassen. Aber ich kenn das. Morgen braucht trotzdem jeder wieder Brot und ein dichtes Dach. # speaker:NPC_Carpenter # audio:carpenter_reply_02 # anim:Carpenter_Plane_Loop # look:camera # emotion:nuechtern_geerdet
    -> END

* [Nachfragen: „Kennst du den Mann drüben am Trog? Er bewegt sich gar nicht mehr.“]
    Den kenn ich, ja – eigentlich ein ruhiger, fleißiger Kerl. Keine Ahnung, was die Frau ihm da erzählt hat, dass er einfach seinen Krug vergisst. Aber das müssen die unter sich klären. # speaker:NPC_Carpenter # audio:carpenter_reply_03 # anim:Carpenter_Look_Up_Skeptical # look:POI_WaterTrough # emotion:kurz_nachdenklich
    -> END

=== interact_NPC_Grain ===
Nanu – was hältst du mir denn da für ein glänzendes Täfelchen hin? Willst du mir etwa beim Körnerzählen helfen? # speaker:NPC_Grain # audio:grain_react_01 # anim:Grain_Sort_Loop # look:camera # emotion:sanft_neugierig

* [Freundlich: „Ich schaue nur still zu. Man sieht selten, wie viel Ruhe im täglichen Brot steckt.“]
    Bleib ruhig einen Moment stehen, Gesellschaft beim Verlesen tut gut. Wenn die Hände beschäftigt sind, wird der Kopf ein bisschen klarer – nach dieser schweren Woche. # speaker:NPC_Grain # audio:grain_reply_01 # anim:Grain_Sort_Loop # look:camera # emotion:warm_ruhig
    -> END

* [Aufmerksam: „Du hast vorhin zum Trog geschaut. Was denkst du, was dort passiert ist?“]
    Ich hör nur Fetzen, aber schau ihr ins Gesicht. Niemand rennt so durch die Stadt wegen eines bloßen Gerüchts. Sie zittert – und gleichzeitig leuchtet sie von innen. # speaker:NPC_Grain # audio:grain_reply_02 # anim:Grain_Sort_Loop # look:POI_WaterTrough # emotion:aufmerksam_beruehrt
    -> END

=== interact_NPC_Passerby_1 ===
Hoppla, fast wär ich in dich reingelaufen! Was ist denn das für ein Ding in deiner Hand? # speaker:NPC_Passerby_1 # audio:passerby1_react_01 # anim:Passerby_Walk # look:camera # emotion:verdutzt_freundlich

* [Charmant: „Keine Sorge – ich halte nur fest, wie Jerusalem an diesem Morgen aussieht.“]
    Na, dann lauf aber nicht zu langsam! Nach dem Fest gibt es genug aufzuräumen – die Stadt wartet auf niemanden. # speaker:NPC_Passerby_1 # audio:passerby1_reply_01 # anim:Passerby_Walk # look:camera # emotion:schmunzelnd_eilig
    -> END

* [Nachfragen: „Man hört am Tor seltsame Dinge heute Morgen – hast du etwas mitbekommen?“]
    Ach, nach Pessach brodelt Jerusalem immer. Manche sagen, eine Frau hätte drüben am Trog gerade was Unerhörtes erzählt – aber ich muss weiter. # speaker:NPC_Passerby_1 # audio:passerby1_reply_02 # anim:Passerby_Walk # look:POI_WaterTrough # emotion:achselzuckend
    -> END

// ============================================================================
// WASSERTROG: BOTIN & ERSTARRTER MANN (Kern der Szene, gegenseitig verknüpft)
// ============================================================================

=== interact_NPC_Messenger ===
~ met_messenger = true
Warte – du bleibst stehen? Glaubst du mir wenigstens? Alle anderen laufen einfach vorbei… # speaker:NPC_Messenger # audio:messenger_react_01 # anim:Messenger_Turn_To_Camera # look:camera # emotion:atemlos_flehend

* [Empathisch: „Ich höre dir zu. Erzähl mir genau, was passiert ist – ich halte es fest.“]
    -> messenger_tell_tomb

* [Auf das Gerät eingehen: „Das hier bewahrt diesen Augenblick. Was sollen andere sehen?“]
    Ich weiß nicht, was für ein seltsames Ding du da hältst – aber zeig nicht nur mich! Schau dir den Hof an: Sie schöpfen Wasser, sie hobeln Holz, als wäre heute ein Tag wie gestern. Nichts ist mehr wie gestern! # speaker:NPC_Messenger # audio:messenger_reply_02 # anim:Messenger_Talk_Urgent_01 # look:camera # emotion:aufgewuehlt_dringlich
    -> messenger_after_device

* [Zum Mann blicken: „Schau mal – sein Krug auf dem Rand läuft aus…“]
    -> interact_NPC_Listener.listener_pitcher_moment

= messenger_tell_tomb
~ heard_tomb_story = true
Danke, dass du nicht weggehst. Wir gingen im Morgengrauen zum Grab – wir wollten ihm nur den letzten Dienst tun. Aber der Stein war fort, das Grab leer… und dann begegnete er uns lebendig auf dem Weg. # speaker:NPC_Messenger # audio:messenger_reply_01 # anim:Messenger_Talk_Urgent_02 # look:camera # emotion:dringlich_ergreifend

* [Nachfragen: „Und was machst du jetzt – wo gehst du hin?“]
    -> messenger_whats_next
* {not heard_pitcher_line} [An den Mann: „Dein Krug auf dem Steinrand – er läuft aus.“]
    -> interact_NPC_Listener.listener_pitcher_moment
* [Ruhig nicken und weiterfilmen]
    -> END

= messenger_after_device
* {not heard_tomb_story} [Empathisch: „Erzähl mir genau, was draußen am Grab passiert ist.“]
    -> messenger_tell_tomb
* {not heard_pitcher_line} [An den Mann: „Dein Krug auf dem Steinrand – er läuft aus.“]
    -> interact_NPC_Listener.listener_pitcher_moment
* [Still bleiben und den Moment halten]
    -> END

= messenger_whats_next
Zu den anderen, die sich eingeschlossen haben. Manche werden denken, ich rede irre. Aber ich hab ihn gesehen – ich kann doch nicht einfach still bleiben. # speaker:NPC_Messenger # audio:messenger_reply_03 # anim:Messenger_Talk_Urgent_02 # look:camera # emotion:gefasst_zitternd
-> END

=== interact_NPC_Listener ===
~ met_listener = true
Was… was hältst du mir da entgegen? Nein, schon gut… ich glaub, ich hab gerade vergessen, was ich hier eigentlich tun wollte. # speaker:NPC_Listener # audio:listener_react_01 # anim:Listener_Frozen_Breath # look:camera # emotion:benommen_leise

* [Aufmerksam: „Dein Krug auf dem Steinrand – er läuft aus.“]
    -> listener_pitcher_moment

* [Ruhig fragen: „Was hat dich so still gemacht?“]
    Am Freitag stand ich weit hinten und hab zugesehen, wie alles endete. Heute Morgen hab ich meinen Krug genommen und mir gesagt: Mach einfach weiter. Und jetzt steht sie hier und sagt, das Grab ist leer. # speaker:NPC_Listener # audio:listener_reply_02 # anim:Listener_Frozen_Breath # look:camera # emotion:still_ehrlich
    -> listener_after_friday

* [Zur Botin wenden: „Ich höre euch zu. Erzähl mir, was am Grab passiert ist.“]
    -> interact_NPC_Messenger.messenger_tell_tomb

= listener_after_friday
* [Auf den Krug zeigen: „Dein Krug auf dem Rand läuft über…“]
    -> listener_pitcher_moment
* {not heard_tomb_story} [Zur Botin: „Und du hast es selbst gesehen?“]
    -> interact_NPC_Messenger.messenger_tell_tomb
* [Still nicken und weiterfilmen]
    -> END

= listener_pitcher_moment
~ heard_pitcher_line = true
Lass ihn laufen. Heute Morgen war mir das noch wichtig. Jetzt nicht mehr. # speaker:NPC_Listener # audio:listener_reply_01 # anim:Listener_Look_Pitcher # look:PROP_SpilledPitcher # emotion:ruhig_tief

* [Leise nachfragen: „Warum ist es jetzt nicht mehr wichtig?“]
    Weil man nicht einfach wieder in seinen alten Tag zurückgeht, wenn das stimmt. Wenn er lebt… dann stimmt nichts mehr von dem, womit ich mich gestern abgefunden habe. # speaker:NPC_Listener # audio:listener_reply_03 # anim:Listener_Frozen_Breath # look:camera # emotion:klar_still
    -> END
* {not heard_tomb_story} [Zur Botin: „Erzähl mir, was am Grab geschehen ist.“]
    -> interact_NPC_Messenger.messenger_tell_tomb
* [Den Moment still stehen lassen]
    -> END

// ============================================================================
// DEMO-CLIP SEQUENZ (22 Sekunden – referenziert exakt vorhandene Audio-IDs)
// ============================================================================

=== demo_clip ===
Zwei Münzen mehr für ein Maß Gerste! Die Händler tun so, als wäre immer noch Festwoche. # speaker:NPC_Well_1 # audio:well1_overhear_01 # anim:Well_Chat_Laugh # look:NPC_Well_2 # emotion:entruestet_lebhaft
Zwei Fingerbreit runter, dann schließt die Tür endlich. Trockenes Olivenholz verzeiht keinen schiefen Zug. # speaker:NPC_Carpenter # audio:carpenter_overhear_01 # anim:Carpenter_Plane_Loop # look:work # emotion:konzentriert
Warte – du bleibst stehen? Glaubst du mir wenigstens? Alle anderen laufen einfach vorbei… # speaker:NPC_Messenger # audio:messenger_react_01 # anim:Messenger_Turn_To_Camera # look:camera # emotion:atemlos_flehend
Der schwere Stein war weggerollt! Das Grab war offen – und die Leinentücher lagen einfach leer da! # speaker:NPC_Messenger # audio:messenger_overhear_01 # anim:Messenger_Talk_Urgent_01 # look:camera # emotion:atemlos_dringlich
Lass ihn laufen. Heute Morgen war mir das noch wichtig. Jetzt nicht mehr. # speaker:NPC_Listener # audio:listener_reply_01 # anim:Listener_Look_Pitcher # look:PROP_SpilledPitcher # emotion:ruhig_tief
-> END
