# ostern-live.de – Nano Banana Pro Image Prompts (`docs/art/image_prompts.md`)

> **Status:** **38/38 Referenzen vollständig erzeugt & im Repo vorhanden** — es ist **keine API-Generierung** und kein `GEMINI_API_KEY` erforderlich.
> **Modell:** Nano Banana Pro (inkl. SynthID) · **Format:** Komprimiertes JPG, längste Kante max. 1600 px, Dateigröße < 800 KB unter `docs/art/refs/<kategorie>/`.
> **Nutzung:** Ausschließlich interne 3D-/Textur-/MPFB2-Vorlagen (siehe `docs/CREDITS.md`). **Niemals** direkt nach `public/` kopieren.

### Vollständiges Referenz-Inventar (38/38 im Repo)

Alle 38 Referenzbilder liegen bereits fertig komprimiert und geprüft unter `docs/art/refs/` vor. Die nachfolgenden Prompts dienen als reproduzierbare Dokumentation (und bei Bedarf als Vorlage für manuelle Varianten, z. B. direkt über Gemini). Nach dem Casting-Abgleich wurden `NPC_Well_1`, `NPC_Well_2`, `NPC_Carpenter`, `NPC_Grain` und `NPC_Passerby_2` gezielt mit deutlich unterschiedlichen Gesichtern, Altersstufen und Körperbauten erstellt:

- `docs/art/refs/characters/npc_messenger_sheet.jpg`
- `docs/art/refs/characters/npc_messenger_face_front.jpg`
- `docs/art/refs/characters/npc_messenger_face_3quarter.jpg`
- `docs/art/refs/characters/npc_listener_sheet.jpg`
- `docs/art/refs/characters/npc_listener_face_front.jpg`
- `docs/art/refs/characters/npc_listener_face_3quarter.jpg`
- `docs/art/refs/characters/npc_well_1_sheet.jpg`
- `docs/art/refs/characters/npc_well_1_face_front.jpg`
- `docs/art/refs/characters/npc_well_1_face_3quarter.jpg`
- `docs/art/refs/characters/npc_well_2_sheet.jpg`
- `docs/art/refs/characters/npc_well_2_face_front.jpg`
- `docs/art/refs/characters/npc_well_2_face_3quarter.jpg`
- `docs/art/refs/characters/npc_well_3_sheet.jpg`
- `docs/art/refs/characters/npc_well_3_face_front.jpg`
- `docs/art/refs/characters/npc_well_3_face_3quarter.jpg`
- `docs/art/refs/characters/npc_carpenter_sheet.jpg`
- `docs/art/refs/characters/npc_carpenter_face_front.jpg`
- `docs/art/refs/characters/npc_carpenter_face_3quarter.jpg`
- `docs/art/refs/characters/npc_grain_sheet.jpg`
- `docs/art/refs/characters/npc_grain_face_front.jpg`
- `docs/art/refs/characters/npc_grain_face_3quarter.jpg`
- `docs/art/refs/characters/npc_passerby_1_sheet.jpg`
- `docs/art/refs/characters/npc_passerby_1_face_front.jpg`
- `docs/art/refs/characters/npc_passerby_1_face_3quarter.jpg`
- `docs/art/refs/characters/npc_passerby_2_sheet.jpg`
- `docs/art/refs/characters/npc_passerby_2_face_front.jpg`
- `docs/art/refs/characters/npc_passerby_2_face_3quarter.jpg`
- `docs/art/refs/characters/npc_passerby_3_sheet.jpg`
- `docs/art/refs/characters/npc_passerby_3_face_front.jpg`
- `docs/art/refs/characters/npc_passerby_3_face_3quarter.jpg`
- `docs/art/refs/fabrics/fabric_linen_unbleached.jpg`
- `docs/art/refs/fabrics/fabric_wool_grey.jpg`
- `docs/art/refs/fabrics/fabric_linen_indigo_faded.jpg`
- `docs/art/refs/fabrics/fabric_wool_brown.jpg`
- `docs/art/refs/props/prop_courtyard_well.jpg`
- `docs/art/refs/props/prop_clay_vessels_judea_1c.jpg`
- `docs/art/refs/props/prop_grain_baskets.jpg`
- `docs/art/refs/props/prop_carpenter_tools_1c.jpg`

---

## 1. Characters (`docs/art/refs/characters/`)

Alle Prompts nutzen neutrales, schattenfreies 5600K-Studiolicht auf hellgrauem Hintergrund (`#D8D8D8`), dokumentarischen Fotorealismus ohne Kino-Grading und strikt historische Kleidung aus Judäa im 1. Jh. n. Chr. (ohne Knöpfe, Schnallen oder moderne Nähte).

### `npc_messenger_sheet`
- **Output:** `docs/art/refs/characters/npc_messenger_sheet.jpg`
- **Category:** `characters`
- **Priority:** `hero`
- **AspectRatio:** `16:9`
- **Reference:** `Konzeptbild.jpg`

```prompt
Character turnaround reference sheet of the speaking woman in the right foreground of the reference image (1st century CE Judea, Jerusalem): front view, side profile view, and back view arranged neatly side by side, full body head to toe, relaxed neutral A-pose with arms slightly away from body, standing in simple flat brown leather strap sandals. Age 32, Mediterranean Levantine woman, average medium build, warm olive skin (#BA8E70), expressive oval face with dark brown eyes and dark eyebrows, consistent face and proportions across all three views. Historically accurate 1st century Judean clothing matching the reference image: loose pale oatmeal-grey coarse linen headscarf (#CCC1B2) draped naturally over head and neck with a hint of dark brown hair at the forehead, ankle-length unbleached raw linen tunic (#C2B5A3) with subtle natural slub weave, tied at the waist with a narrow muted brown woven cloth sash (#5E4B3E), worn under an open calf-length dusty taupe-brown coarse wool outer mantle (#6E5D4E) with light limestone courtyard dust near the lower hem. No buttons, no metal buckles, no modern stitching, no jewelry except a thin twisted cord. Neutral flat shadowless studio lighting at 5600K daylight white balance, plain uniform light-grey background (#D8D8D8), photorealistic documentary photography, crisp woven fabric texture, no cinematic color grading, no text labels.
```

### `npc_messenger_face_front`
- **Output:** `docs/art/refs/characters/npc_messenger_face_front.jpg`
- **Category:** `characters`
- **Priority:** `hero`
- **AspectRatio:** `3:4`
- **Reference:** `Konzeptbild.jpg`

```prompt
Photorealistic frontal head-and-shoulders portrait close-up reference of the woman speaking in the right foreground of the reference image (1st century CE Judea, Jerusalem), facing directly straight into the camera with a calm, neutral resting expression (closed relaxed lips, natural open eyes) for 3D MPFB2 character sculpting. Age 32, Levantine Mediterranean woman, warm olive skin (#BA8E70) with visible natural skin pores, faint sun lines around the eyes and nose, natural dark brown eyebrows, dark brown eyes with realistic corneal reflection, slightly rounded nose bridge, dark brown hair parted subtly beneath a loosely draped pale oatmeal-grey coarse handwoven linen headscarf (#CCC1B2) wrapped gently around her head and neck, unbleached linen tunic neckline (#C2B5A3) visible at shoulders with taupe-brown coarse wool outer mantle (#6E5D4E). No modern makeup, no jewelry. Neutral flat even studio lighting at 5600K daylight, plain uniform light-grey background (#D8D8D8), sharp documentary photography focus across the entire face, no bokeh, no warm orange filter, no text.
```

### `npc_messenger_face_3quarter`
- **Output:** `docs/art/refs/characters/npc_messenger_face_3quarter.jpg`
- **Category:** `characters`
- **Priority:** `hero`
- **AspectRatio:** `3:4`
- **Reference:** `docs/art/refs/characters/npc_messenger_face_front.jpg`

```prompt
Photorealistic 3/4 angle head-and-shoulders portrait close-up reference of the exact same 32-year-old Levantine Mediterranean woman from the reference image (1st century CE Judea, Jerusalem), head turned 35 degrees to the left while keeping identical facial bone structure, nose profile, brow shape, dark brown eyes, warm olive skin (#BA8E70) with realistic pores and faint sun lines, and calm neutral resting expression for 3D character sculpting. Wearing the exact same loosely draped pale oatmeal-grey coarse handwoven linen headscarf (#CCC1B2) around head and neck with subtle center-parted dark brown hair visible at the temple, unbleached raw linen tunic neckline (#C2B5A3), and dusty taupe-brown coarse wool outer mantle (#6E5D4E) over shoulders. No makeup, no modern stitching. Neutral flat shadowless 5600K studio lighting, plain uniform light-grey background (#D8D8D8), deep documentary focus from nose tip to ear, no bokeh, no warm color grading, no text.
```

### `npc_listener_sheet`
- **Output:** `docs/art/refs/characters/npc_listener_sheet.jpg`
- **Category:** `characters`
- **Priority:** `hero`
- **AspectRatio:** `16:9`
- **Reference:** `Konzeptbild.jpg`

```prompt
Character turnaround reference sheet of the bearded man standing in the left foreground of the reference image (1st century CE Judea, Jerusalem): front view, side profile view, and back view arranged neatly side by side, full body head to toe, relaxed neutral A-pose with arms slightly away from body. Age 35, Mediterranean Levantine man, sturdy muscular everyday laborer build, sun-weathered medium olive skin (#A87C5E), short tousled dark brown hair with subtle natural grey flecks, trimmed full dark beard and mustache, grounded weathered face consistent across all three views. Historically accurate 1st century Judean working man's clothing matching the reference image: knee-length coarse unbleached greyish-olive raw linen tunic (#8F8676) with short sleeves, simple slit neckline, raw hand-hemmed edges and subtle pale courtyard dust near the lower hem, tied at the waist with a twisted natural hemp rope belt (#9E8B70), wearing plain flat brown leather strap sandals (#654B39) with crossed ankle straps. No buttons, no metal buckles, no modern seams. Neutral flat shadowless studio lighting at 5600K daylight white balance, plain uniform light-grey background (#D8D8D8), photorealistic documentary photography, crisp woven linen texture, no cinematic color grading, no text labels.
```

### `npc_listener_face_front`
- **Output:** `docs/art/refs/characters/npc_listener_face_front.jpg`
- **Category:** `characters`
- **Priority:** `hero`
- **AspectRatio:** `3:4`
- **Reference:** `Konzeptbild.jpg`

```prompt
Photorealistic frontal head-and-shoulders portrait close-up reference of the bearded man seen in the left foreground of the reference image (1st century CE Judea, Jerusalem), facing directly straight into the camera with a calm, neutral resting expression for 3D MPFB2 character sculpting. Age 35, Levantine Mediterranean man, sun-weathered medium olive skin (#A87C5E) with visible natural skin pores, fine forehead lines and crow's feet, strong dark eyebrows, deep brown eyes, straight slightly weathered nose, short tousled dark brown hair with a few early grey strands, dense natural trimmed dark brown full beard and mustache. Wearing the simple slit neckline of a coarse greyish-olive unbleached handwoven linen tunic (#8F8676). Neutral flat even studio lighting at 5600K daylight, plain uniform light-grey background (#D8D8D8), sharp documentary photography focus across the entire face, no bokeh, no warm orange grading, no text.
```

### `npc_listener_face_3quarter`
- **Output:** `docs/art/refs/characters/npc_listener_face_3quarter.jpg`
- **Category:** `characters`
- **Priority:** `hero`
- **AspectRatio:** `3:4`
- **Reference:** `docs/art/refs/characters/npc_listener_face_front.jpg`

```prompt
Photorealistic 3/4 angle head-and-shoulders portrait close-up reference of the exact same 35-year-old Levantine Mediterranean man from the reference image (1st century CE Judea, Jerusalem), head turned 35 degrees to the right while preserving identical nose bridge, brow ridge, eye shape, hairline, short tousled dark brown hair with subtle grey flecks at the temples, dense trimmed dark beard, and sun-weathered olive skin (#A87C5E) with realistic pores and forehead lines. Calm neutral resting expression for 3D character sculpting. Wearing the simple slit neckline of the coarse greyish-olive handwoven raw linen tunic (#8F8676). Neutral flat shadowless 5600K studio lighting, plain uniform light-grey background (#D8D8D8), full sharp focus across face and beard, no bokeh, no cinematic color grading, no text.
```

### `npc_well_1_sheet`
- **Output:** `docs/art/refs/characters/npc_well_1_sheet.jpg`
- **Category:** `characters`
- **Priority:** `standard`
- **AspectRatio:** `16:9`
- **Reference:** `none`

```prompt
Character turnaround reference sheet of a young 22-year-old 1st century CE Judean woman (distinct youthful face, clearly younger and different from older women): front view, side profile view, and back view side by side, full body head to toe, relaxed neutral A-pose. Petite slender slight build, shorter stature. Distinct youthful Levantine face consistent across all three views: soft rounded youthful cheeks, small delicate slightly upturned nose, fuller natural lips, large warm dark brown eyes with thick slightly arched eyebrows, warm medium-tan olive skin (#BA8E70), dark wavy brown hair parted slightly off-center and braided back with loose edge visible beneath her headscarf. Historically accurate 1st century Judean clothing: pale unbleached coarse linen headscarf (#D0C6B8) draped further back behind the ears and falling loosely over the back and shoulders (different from a tight wrapped hood), ankle-length coarse blue-grey natural wool tunic (#7B7C7B) with 3/4 sleeves, tied at waist with a dark taupe woven cord (#63564B), subtle water dampness and pale dust near hem, plain flat brown leather strap sandals (#684E3C). No buttons, no buckles, no modern seams. Neutral flat 5600K studio lighting, plain light-grey background (#D8D8D8), photorealistic documentary photography, no color grading, no text labels.
```

### `npc_well_1_face_front`
- **Output:** `docs/art/refs/characters/npc_well_1_face_front.jpg`
- **Category:** `characters`
- **Priority:** `standard`
- **AspectRatio:** `3:4`
- **Reference:** `docs/art/refs/characters/npc_well_1_sheet.jpg`

```prompt
Photorealistic frontal head-and-shoulders portrait close-up reference of the exact young 22-year-old Levantine woman from the reference sheet (1st century CE Judea), facing straight into camera with calm neutral expression for 3D modeling. Youthful soft rounded cheeks, small delicate slightly upturned nose, fuller natural lips, large warm dark brown eyes, thick arched dark eyebrows, warm medium-tan olive skin (#BA8E70) with fine natural pores, dark wavy hair parted near center beneath a pale unbleached coarse linen headscarf (#D0C6B8) draped back behind the ears, coarse blue-grey wool tunic neckline (#7B7C7B). No makeup, no jewelry. Neutral flat 5600K studio lighting, plain light-grey background (#D8D8D8), sharp documentary focus, no bokeh, no text.
```

### `npc_well_1_face_3quarter`
- **Output:** `docs/art/refs/characters/npc_well_1_face_3quarter.jpg`
- **Category:** `characters`
- **Priority:** `standard`
- **AspectRatio:** `3:4`
- **Reference:** `docs/art/refs/characters/npc_well_1_face_front.jpg`

```prompt
Photorealistic 3/4 view head-and-shoulders portrait close-up of the exact same young 22-year-old Levantine woman from the reference image (1st century CE Judea), head turned 35 degrees to the left, preserving identical youthful rounded cheeks, delicate nose profile, fuller lips, warm olive skin (#BA8E70), dark wavy hair edge, pale unbleached linen headscarf (#D0C6B8) draped back behind her ears, and coarse blue-grey wool tunic (#7B7C7B). Calm neutral expression, neutral flat 5600K studio lighting, plain light-grey background (#D8D8D8), sharp focus across full head, no bokeh, no color grading, no text.
```

### `npc_well_2_sheet`
- **Output:** `docs/art/refs/characters/npc_well_2_sheet.jpg`
- **Category:** `characters`
- **Priority:** `standard`
- **AspectRatio:** `16:9`
- **Reference:** `none`

```prompt
Character turnaround reference sheet of a 42-year-old 1st century CE Judean woman (distinct sturdy fuller-figured build and strong unique facial features): front view, side profile view, and back view side by side, full body head to toe, relaxed neutral A-pose. Sturdy fuller-bodied broad-hipped matronly build, strong arms. Distinct unique Levantine face consistent across all three views: broader round-square face, prominent high cheekbones, strong arched aquiline nose, deep-set dark brown eyes, darker sun-tanned olive-brown complexion (#9D7256), slight double chin and strong jawline. Historically accurate 1st century Judean clothing: dark grey-brown coarse linen headcloth (#5D524A) wrapped snugly like a low practical kerchief-cap around the crown with short tails hanging behind the neck, ankle-length muted madder rust-brown coarse wool tunic (#825747) with pale unbleached linen undersleeves (#C0B3A2), plain dark brown woven waist strip (#59463B), faint pale courtyard dust at lower hem, sturdy flat brown leather strap sandals (#604837). No buttons, no metal buckles, no modern seams. Neutral flat 5600K studio lighting, plain light-grey background (#D8D8D8), photorealistic documentary photography, no color grading, no text labels.
```

### `npc_well_2_face_front`
- **Output:** `docs/art/refs/characters/npc_well_2_face_front.jpg`
- **Category:** `characters`
- **Priority:** `standard`
- **AspectRatio:** `3:4`
- **Reference:** `docs/art/refs/characters/npc_well_2_sheet.jpg`

```prompt
Photorealistic frontal head-and-shoulders portrait close-up reference of the exact 42-year-old sturdy Levantine woman from the reference sheet (1st century CE Judea), facing directly straight into camera with calm neutral expression for 3D modeling. Broader round-square face, prominent high cheekbones, strong arched aquiline nose, deep-set dark brown eyes, darker sun-tanned olive-brown complexion (#9D7256) with realistic pores, wearing a snug dark grey-brown coarse linen kerchief-cap headcloth (#5D524A) knotted behind the neck and muted rust-brown coarse wool tunic neckline (#825747). No makeup, no jewelry. Neutral flat 5600K studio lighting, plain light-grey background (#D8D8D8), sharp documentary focus, no bokeh, no text.
```

### `npc_well_2_face_3quarter`
- **Output:** `docs/art/refs/characters/npc_well_2_face_3quarter.jpg`
- **Category:** `characters`
- **Priority:** `standard`
- **AspectRatio:** `3:4`
- **Reference:** `docs/art/refs/characters/npc_well_2_face_front.jpg`

```prompt
Photorealistic 3/4 view head-and-shoulders portrait close-up of the exact same 42-year-old sturdy Levantine woman from the reference image (1st century CE Judea), head turned 35 degrees to the right, preserving identical broad cheekbones, strong arched aquiline nose profile, deep-set eyes, darker olive-brown skin (#9D7256), snug dark grey-brown linen kerchief-cap (#5D524A), and muted rust-brown wool tunic (#825747). Calm neutral expression, neutral flat 5600K studio lighting, plain light-grey background (#D8D8D8), sharp focus, no bokeh, no color grading, no text.
```

### `npc_well_3_sheet`
- **Output:** `docs/art/refs/characters/npc_well_3_sheet.jpg`
- **Category:** `characters`
- **Priority:** `standard`
- **AspectRatio:** `16:9`
- **Reference:** `Konzeptbild.jpg`

```prompt
Character turnaround reference sheet of the older woman standing behind the round stone well in the reference image (1st century CE Judea, Jerusalem): front view, side profile view, and back view side by side, full body head to toe, relaxed neutral A-pose. Age 55, compact sturdy Mediterranean Levantine woman, sun-weathered olive skin (#A57B60) with mature laugh lines, grey-streaked dark hair mostly covered, consistent mature face across all three views. Historically accurate 1st century Judean clothing: simple grey-beige coarse linen headscarf (#B5A99B) draped loosely over head and neck, heavy ankle-length coarse grey-brown wool tunic (#756A61) with a faded muted indigo-grey woven wool shawl (#606D7A) draped over shoulders, plain dark brown cloth waist sash (#5A4B3E), dusty lower hem, worn flat brown leather sandals (#5C4636). No buttons, no metal buckles, no modern stitching. Neutral flat 5600K studio lighting, plain light-grey background (#D8D8D8), photorealistic documentary photography, no color grading, no text labels.
```

### `npc_well_3_face_front`
- **Output:** `docs/art/refs/characters/npc_well_3_face_front.jpg`
- **Category:** `characters`
- **Priority:** `standard`
- **AspectRatio:** `3:4`
- **Reference:** `docs/art/refs/characters/npc_well_3_sheet.jpg`

```prompt
Photorealistic frontal head-and-shoulders portrait close-up reference of the 55-year-old Levantine woman from the reference image (1st century CE Judea), facing straight into camera with calm neutral expression for 3D modeling. Mature sun-weathered olive skin (#A57B60) with natural pores, deep crow's feet and subtle age spots, warm dark brown eyes, wisps of salt-and-pepper hair at the temples beneath a grey-beige coarse linen headscarf (#B5A99B), grey-brown wool tunic (#756A61) and faded indigo-grey shoulder shawl (#606D7A). No makeup, no jewelry. Neutral flat 5600K studio lighting, plain light-grey background (#D8D8D8), crisp documentary focus, no bokeh, no text.
```

### `npc_well_3_face_3quarter`
- **Output:** `docs/art/refs/characters/npc_well_3_face_3quarter.jpg`
- **Category:** `characters`
- **Priority:** `standard`
- **AspectRatio:** `3:4`
- **Reference:** `docs/art/refs/characters/npc_well_3_face_front.jpg`

```prompt
Photorealistic 3/4 view head-and-shoulders portrait close-up of the exact same 55-year-old Levantine woman from the reference image (1st century CE Judea), head turned 35 degrees to the left, preserving identical mature facial structure, weathered olive skin (#A57B60), laugh lines, salt-and-pepper hairline, grey-beige linen headscarf (#B5A99B), and faded indigo-grey wool shawl (#606D7A). Calm neutral expression, neutral flat 5600K studio lighting, plain light-grey background (#D8D8D8), sharp focus, no bokeh, no text.
```

### `npc_carpenter_sheet`
- **Output:** `docs/art/refs/characters/npc_carpenter_sheet.jpg`
- **Category:** `characters`
- **Priority:** `standard`
- **AspectRatio:** `16:9`
- **Reference:** `none`

```prompt
Character turnaround reference sheet of a 48-year-old 1st century CE Judean male carpenter (distinct everyday working-class face, NOT a handsome model): front view, side profile view, and back view side by side, full body head to toe, relaxed neutral A-pose. Stocky broad-shouldered muscular build with thick sun-tanned forearms and big rough hands. Distinct unique Levantine face consistent across all three views: visibly receding hairline with short thinning grey-flecked dark brown hair (#3E352E), wide heavy square jaw, thick weathered neck, slightly crooked broad nose, deep forehead creases, scruffy medium-short salt-and-pepper beard (#4A433C), sun-weathered medium-tan olive skin (#A67B5D) with light pale sawdust on forearms. Historically accurate 1st century Judean workwear: knee-length coarse unbleached beige-grey raw linen work tunic (#B3A490) with short sleeves, plain slit neckline, faint pale wood dust across chest and hem, sturdy woven brown cloth belt (#6D5A49), worn dusty brown leather strap sandals (#624A38). No buttons, no metal buckles, no modern pockets. Neutral flat 5600K studio lighting, plain light-grey background (#D8D8D8), photorealistic documentary photography, no color grading, no text labels.
```

### `npc_carpenter_face_front`
- **Output:** `docs/art/refs/characters/npc_carpenter_face_front.jpg`
- **Category:** `characters`
- **Priority:** `standard`
- **AspectRatio:** `3:4`
- **Reference:** `docs/art/refs/characters/npc_carpenter_sheet.jpg`

```prompt
Photorealistic frontal head-and-shoulders portrait close-up reference of the exact 48-year-old stocky Levantine carpenter from the reference sheet (1st century CE Judea), facing straight into camera with calm neutral expression for 3D modeling. Wide heavy square jaw, thick weathered neck, deep forehead creases, slightly crooked broad nose, visibly receding hairline with short thinning grey-flecked dark brown hair (#3E352E), scruffy salt-and-pepper beard (#4A433C), sun-weathered olive skin (#A67B5D) with realistic pores, coarse unbleached beige-grey linen tunic neckline (#B3A490) with light wood dust. Neutral flat 5600K studio lighting, plain light-grey background (#D8D8D8), crisp documentary focus, no bokeh, no text.
```

### `npc_carpenter_face_3quarter`
- **Output:** `docs/art/refs/characters/npc_carpenter_face_3quarter.jpg`
- **Category:** `characters`
- **Priority:** `standard`
- **AspectRatio:** `3:4`
- **Reference:** `docs/art/refs/characters/npc_carpenter_face_front.jpg`

```prompt
Photorealistic 3/4 view head-and-shoulders portrait close-up of the exact same 48-year-old stocky Levantine carpenter from the reference image (1st century CE Judea), head turned 35 degrees to the right, preserving identical receding hairline, heavy square jaw, broad crooked nose profile, weathered olive skin (#A67B5D), scruffy salt-and-pepper beard (#4A433C), and coarse beige-grey linen tunic neckline (#B3A490). Calm neutral expression, neutral flat 5600K studio lighting, plain light-grey background (#D8D8D8), sharp focus, no bokeh, no text.
```

### `npc_grain_sheet`
- **Output:** `docs/art/refs/characters/npc_grain_sheet.jpg`
- **Category:** `characters`
- **Priority:** `standard`
- **AspectRatio:** `16:9`
- **Reference:** `none`

```prompt
Character turnaround reference sheet of an elderly 64-year-old 1st century CE Judean woman (distinct lean gaunt elderly grandmother, clearly older and thinner than middle-aged women): front view, side profile view, and back view side by side, full body head to toe, standing in relaxed neutral A-pose with slight age-softened shoulders. Lean wiry petite elderly build, thin weathered arms and prominent tendons. Distinct elderly Levantine face consistent across all three views: narrow gaunt cheeks, high sharp cheekbones, long thin slightly hooked nose, deep sun-baked wrinkles around eyes and mouth, thin compressed lips, deeply tanned leathery olive skin (#9B7155), wispy silver-white hair at the temples. Historically accurate 1st century Judean workwear: practical pale beige coarse linen headscarf (#C9BCAA) tied tightly back at the nape of the neck (leaving neck and jawline clearly visible), loose ankle-length coarse grey-brown wool work tunic (#7C6B5C) with pushed-up 3/4 sleeves and pale wheat grain dust across lap and hem, simple dark woven cloth belt (#5F4F42), worn flat brown leather strap sandals (#644B39). No buttons, no metal buckles, no modern seams. Neutral flat 5600K studio lighting, plain light-grey background (#D8D8D8), photorealistic documentary photography, no color grading, no text labels.
```

### `npc_grain_face_front`
- **Output:** `docs/art/refs/characters/npc_grain_face_front.jpg`
- **Category:** `characters`
- **Priority:** `standard`
- **AspectRatio:** `3:4`
- **Reference:** `docs/art/refs/characters/npc_grain_sheet.jpg`

```prompt
Photorealistic frontal head-and-shoulders portrait close-up reference of the exact elderly 64-year-old gaunt Levantine grandmother from the reference sheet (1st century CE Judea), facing straight into camera with calm neutral expression for 3D modeling. Narrow gaunt cheeks, sharp high cheekbones, long thin slightly hooked nose, deep sun-baked wrinkles around eyes and mouth, thin lips, leathery tanned olive skin (#9B7155) with visible tendons at neck, wispy silver-white hair at temples beneath a pale beige coarse linen headscarf (#C9BCAA) tied tightly at the nape, coarse grey-brown wool tunic neckline (#7C6B5C). No makeup, no jewelry. Neutral flat 5600K studio lighting, plain light-grey background (#D8D8D8), sharp documentary focus, no bokeh, no text.
```

### `npc_grain_face_3quarter`
- **Output:** `docs/art/refs/characters/npc_grain_face_3quarter.jpg`
- **Category:** `characters`
- **Priority:** `standard`
- **AspectRatio:** `3:4`
- **Reference:** `docs/art/refs/characters/npc_grain_face_front.jpg`

```prompt
Photorealistic 3/4 view head-and-shoulders portrait close-up of the exact same elderly 64-year-old gaunt Levantine woman from the reference image (1st century CE Judea), head turned 35 degrees to the left, preserving identical gaunt cheekbones, long thin slightly hooked nose profile, deep wrinkles, leathery tanned olive skin (#9B7155), silver-white hair wisps, tied-back pale beige linen headscarf (#C9BCAA), and grey-brown coarse wool tunic (#7C6B5C). Calm neutral expression, neutral flat 5600K studio lighting, plain light-grey background (#D8D8D8), crisp focus, no bokeh, no text.
```

### `npc_passerby_1_sheet`
- **Output:** `docs/art/refs/characters/npc_passerby_1_sheet.jpg`
- **Category:** `characters`
- **Priority:** `standard`
- **AspectRatio:** `16:9`
- **Reference:** `Konzeptbild.jpg`

```prompt
Character turnaround reference sheet of the older bearded man standing near the right workshop in the background of the reference image (1st century CE Judea, Jerusalem): front view, side profile view, and back view side by side, full body head to toe, relaxed neutral A-pose. Age 53, lean upright Mediterranean Levantine man, sun-weathered medium olive skin (#A77C5F), medium-length salt-and-pepper full beard (#5B554E), dignified narrow face consistent across all three views. Historically accurate 1st century Judean clothing matching the reference image: simple knotted pale coarse linen headcloth/cap (#BEB2A2), ankle-length straight-cut coarse taupe-grey wool tunic (#8B7F71) with mid-length sleeves and light dust at the hem, narrow dark brown woven cloth belt (#5B493C), simple flat brown leather strap sandals (#634B39). No buttons, no metal buckles, no medieval hood, no modern agal ring. Neutral flat 5600K studio lighting, plain light-grey background (#D8D8D8), photorealistic documentary photography, no color grading, no text labels.
```

### `npc_passerby_1_face_front`
- **Output:** `docs/art/refs/characters/npc_passerby_1_face_front.jpg`
- **Category:** `characters`
- **Priority:** `standard`
- **AspectRatio:** `3:4`
- **Reference:** `docs/art/refs/characters/npc_passerby_1_sheet.jpg`

```prompt
Photorealistic frontal head-and-shoulders portrait close-up reference of the 53-year-old Levantine man from the reference image (1st century CE Judea), facing straight into camera with calm neutral expression for 3D modeling. Lean weathered face, sun-tanned olive skin (#A77C5F) with realistic pores and eye wrinkles, deep brown eyes, salt-and-pepper full beard (#5B554E), simple wrapped pale linen headcloth (#BEB2A2), coarse taupe-grey wool tunic neckline (#8B7F71). Neutral flat 5600K studio lighting, plain light-grey background (#D8D8D8), sharp documentary focus, no bokeh, no text.
```

### `npc_passerby_1_face_3quarter`
- **Output:** `docs/art/refs/characters/npc_passerby_1_face_3quarter.jpg`
- **Category:** `characters`
- **Priority:** `standard`
- **AspectRatio:** `3:4`
- **Reference:** `docs/art/refs/characters/npc_passerby_1_face_front.jpg`

```prompt
Photorealistic 3/4 view head-and-shoulders portrait close-up of the exact same 53-year-old Levantine man from the reference image (1st century CE Judea), head turned 35 degrees to the right, preserving identical narrow facial structure, weathered olive skin (#A77C5F), salt-and-pepper beard (#5B554E), wrapped pale linen headcloth (#BEB2A2), and taupe-grey wool tunic (#8B7F71). Calm neutral expression, neutral flat 5600K studio lighting, plain light-grey background (#D8D8D8), crisp focus, no bokeh, no text.
```

### `npc_passerby_2_sheet`
- **Output:** `docs/art/refs/characters/npc_passerby_2_sheet.jpg`
- **Category:** `characters`
- **Priority:** `standard`
- **AspectRatio:** `16:9`
- **Reference:** `none`

```prompt
Character turnaround reference sheet of a 28-year-old 1st century CE Judean woman (distinct tall slender build and elongated angular face): front view, side profile view, and back view side by side, full body head to toe, relaxed neutral A-pose. Tall lean slender build, long limbs and narrow shoulders. Distinct unique Levantine face consistent across all three views: elongated angular face with a pointed chin, straight narrow thin nose, light-olive fair Mediterranean skin (#C49C81) with faint natural freckles across nose and cheeks, wide-set almond-shaped hazel-brown eyes, thinner arched dark eyebrows. Historically accurate 1st century Judean clothing: long muted warm sand-taupe coarse linen headscarf (#B9AA96) draped asymmetrically with one long end thrown loosely across the left shoulder, ankle-length coarse darker umber-taupe wool-linen tunic (#7D6B5A) with loose mid-length sleeves, narrow dark brown woven belt (#554539), pale dust along frayed lower hem, flat brown leather strap sandals (#674E3C). No buttons, no buckles, no modern seams. Neutral flat 5600K studio lighting, plain light-grey background (#D8D8D8), photorealistic documentary photography, no color grading, no text labels.
```

### `npc_passerby_2_face_front`
- **Output:** `docs/art/refs/characters/npc_passerby_2_face_front.jpg`
- **Category:** `characters`
- **Priority:** `standard`
- **AspectRatio:** `3:4`
- **Reference:** `docs/art/refs/characters/npc_passerby_2_sheet.jpg`

```prompt
Photorealistic frontal head-and-shoulders portrait close-up reference of the exact 28-year-old tall lean Levantine woman from the reference sheet (1st century CE Judea), facing straight into camera with calm neutral expression for 3D modeling. Elongated angular face, pointed chin, straight narrow thin nose, light-olive fair Mediterranean skin (#C49C81) with faint natural freckles across nose and cheeks, wide-set almond-shaped hazel-brown eyes, thinner arched dark eyebrows, muted warm sand-taupe coarse linen headscarf (#B9AA96) draped asymmetrically, darker umber-taupe tunic neckline (#7D6B5A). No makeup, no jewelry. Neutral flat 5600K studio lighting, plain light-grey background (#D8D8D8), sharp documentary focus, no bokeh, no text.
```

### `npc_passerby_2_face_3quarter`
- **Output:** `docs/art/refs/characters/npc_passerby_2_face_3quarter.jpg`
- **Category:** `characters`
- **Priority:** `standard`
- **AspectRatio:** `3:4`
- **Reference:** `docs/art/refs/characters/npc_passerby_2_face_front.jpg`

```prompt
Photorealistic 3/4 view head-and-shoulders portrait close-up of the exact same 28-year-old lean Levantine woman from the reference image (1st century CE Judea), head turned 35 degrees to the left, preserving identical elongated angular face, pointed chin, straight thin nose profile, light-olive freckled skin (#C49C81), hazel-brown almond eyes, asymmetrical warm sand-taupe linen headscarf (#B9AA96), and darker umber-taupe tunic (#7D6B5A). Calm neutral expression, neutral flat 5600K studio lighting, plain light-grey background (#D8D8D8), sharp focus, no bokeh, no text.
```

### `npc_passerby_3_sheet`
- **Output:** `docs/art/refs/characters/npc_passerby_3_sheet.jpg`
- **Category:** `characters`
- **Priority:** `standard`
- **AspectRatio:** `16:9`
- **Reference:** `Konzeptbild.jpg`

```prompt
Character turnaround reference sheet of a young 1st century CE Judean male courtyard neighbor/porter matching the visual realism and muted natural palette of the reference image: front view, side profile view, and back view side by side, full body head to toe, relaxed neutral A-pose. Age 24, lean wiry Mediterranean Levantine young man, sun-tanned olive skin (#B28567), short thick curly dark brown hair (#261F1A), light short facial stubble, open youthful face consistent across all three views. Historically accurate 1st century Judean clothing: knee-length short-sleeved coarse handwoven linen tunic dyed in faded muted woad indigo blue-grey (#627182, gently sun-faded along shoulders to #748496) with raw hand-hemmed edges and subtle pale courtyard dust near the hem, tied with a twisted natural hemp rope belt (#9E8B70), plain worn brown leather strap sandals (#644B38). No buttons, no buckles, no bright saturated blue, no modern stitching. Neutral flat 5600K studio lighting, plain light-grey background (#D8D8D8), photorealistic documentary photography, no color grading, no text labels.
```

### `npc_passerby_3_face_front`
- **Output:** `docs/art/refs/characters/npc_passerby_3_face_front.jpg`
- **Category:** `characters`
- **Priority:** `standard`
- **AspectRatio:** `3:4`
- **Reference:** `docs/art/refs/characters/npc_passerby_3_sheet.jpg`

```prompt
Photorealistic frontal head-and-shoulders portrait close-up reference of the 24-year-old Levantine young man from the reference image (1st century CE Judea), facing straight into camera with calm neutral expression for 3D modeling. Youthful sun-tanned olive skin (#B28567) with natural skin pores, strong dark eyebrows, alert dark brown eyes, short thick dark curly hair (#261F1A), light short stubble along jaw and chin, simple slit neckline of a faded muted woad indigo blue-grey coarse linen tunic (#627182). Neutral flat 5600K studio lighting, plain light-grey background (#D8D8D8), sharp documentary focus, no bokeh, no text.
```

### `npc_passerby_3_face_3quarter`
- **Output:** `docs/art/refs/characters/npc_passerby_3_face_3quarter.jpg`
- **Category:** `characters`
- **Priority:** `standard`
- **AspectRatio:** `3:4`
- **Reference:** `docs/art/refs/characters/npc_passerby_3_face_front.jpg`

```prompt
Photorealistic 3/4 view head-and-shoulders portrait close-up of the exact same 24-year-old Levantine young man from the reference image (1st century CE Judea), head turned 35 degrees to the right, preserving identical youthful facial geometry, sun-tanned olive skin (#B28567), short dark curly hair (#261F1A), light stubble, and faded muted indigo linen tunic neckline (#627182). Calm neutral expression, neutral flat 5600K studio lighting, plain light-grey background (#D8D8D8), crisp focus, no bokeh, no text.
```

---

## 2. Fabric Swatches (`docs/art/refs/fabrics/`)

Alle Stoffmuster sind **nahtlos kachelbar (tileable)**, **exakt von oben (orthographisch/top-down)** bei **flachem, schattenfreiem 5600K-Licht** ohne Falten oder Perspektivverzerrung fotografiert — direkt nutzbar als Referenz für Blender-PBR-Albedo/Normal/Roughness-Texturen.

### `fabric_linen_unbleached`
- **Output:** `docs/art/refs/fabrics/fabric_linen_unbleached.jpg`
- **Category:** `fabrics`
- **Priority:** `hero`
- **AspectRatio:** `1:1`
- **Reference:** `none`

```prompt
Seamless tileable top-down macro material reference swatch of coarse 1st century CE handwoven unbleached raw linen fabric, pale neutral oatmeal-greige tone (#C4B7A6) with subtle natural flax slubs, slight irregularity in yarn thickness, visible plain-weave warp and weft thread structure, dry matte fibers with tiny traces of pale limestone dust, completely flat stretched surface with zero folds or wrinkles, perfectly even flat shadowless 5600K studio lighting from directly above, orthographic camera view, no vignette, no color grading, photorealistic PBR albedo texture reference.
```

### `fabric_wool_grey`
- **Output:** `docs/art/refs/fabrics/fabric_wool_grey.jpg`
- **Category:** `fabrics`
- **Priority:** `standard`
- **AspectRatio:** `1:1`
- **Reference:** `none`

```prompt
Seamless tileable top-down macro material reference swatch of coarse 1st century CE handspun sheep wool cloth in natural mottled medium grey (#77706A, subtle lighter and darker natural fleece fibers from #8E8780 to #5D5650), visible chunky handwoven plain/tabby weave texture with slightly fuzzy matte wool fibers, rustic irregular yarn thickness, completely flat stretched fabric with zero folds or shadows, perfectly even flat shadowless 5600K studio lighting from directly above, orthographic camera view, no vignette, no synthetic sheen, photorealistic PBR albedo texture reference.
```

### `fabric_linen_indigo_faded`
- **Output:** `docs/art/refs/fabrics/fabric_linen_indigo_faded.jpg`
- **Category:** `fabrics`
- **Priority:** `standard`
- **AspectRatio:** `1:1`
- **Reference:** `none`

```prompt
Seamless tileable top-down macro material reference swatch of coarse 1st century CE handwoven linen fabric dyed with natural plant woad/indigo and weathered by sunlight into a muted faded slate blue-grey (#627182 with gentle organic vat-dye variation between #748496 and #4D5B6B), clearly visible irregular warp and weft thread weave with pale unbleached flax flecks showing subtly through worn yarn peaks, completely dry matte finish, flat stretched surface with zero folds or wrinkles, perfectly even flat shadowless 5600K studio lighting from directly above, orthographic camera view, no vignette, no bright saturation, photorealistic PBR albedo texture reference.
```

### `fabric_wool_brown`
- **Output:** `docs/art/refs/fabrics/fabric_wool_brown.jpg`
- **Category:** `fabrics`
- **Priority:** `standard`
- **AspectRatio:** `1:1`
- **Reference:** `none`

```prompt
Seamless tileable top-down macro material reference swatch of heavy 1st century CE natural undyed brown sheep wool mantle cloth (#665344 with natural organic heather variation between #7D6857 and #4E3D31), thick rustic handwoven coarse twill-and-plain weave structure with visible dense woolen threads, dry matte tactile surface with faint trace of pale dust in deep weave crevices, completely flat stretched fabric with zero folds or creases, perfectly even flat shadowless 5600K studio lighting from directly above, orthographic camera view, no vignette, no warm orange cast, photorealistic PBR albedo texture reference.
```

---

## 3. Prop References (`docs/art/refs/props/`)

Alle Prop-Referenzen zeigen historisch plausible Alltagsgegenstände aus Judäa im 1. Jh. n. Chr. in klarer, neutraler Studio-Dokumentation (`#D8D8D8`, 5600K) zur 3D-Modellierung in Blender.

### `prop_clay_vessels_judea_1c`
- **Output:** `docs/art/refs/props/prop_clay_vessels_judea_1c.jpg`
- **Category:** `props`
- **Priority:** `standard`
- **AspectRatio:** `16:9`
- **Reference:** `Konzeptbild.jpg`

```prompt
Photorealistic 3D asset reference sheet of 5 historically accurate 1st century CE Judean everyday ceramic vessels arranged neatly in a row on a plain uniform light-grey background (#D8D8D8), matching the earthenware pots seen in the reference image: (1) tall bag-shaped Judean storage amphora with two small loop handles on shoulders, (2) wide-bellied water storage jar, (3) globular thin-walled ribbed cooking pot with two handles, (4) narrow-necked one-handled water pitcher (identical shape to the tipped pitcher on the stone trough in the reference image), and (5) shallow rustic ceramic mixing bowl. All made of unglazed matte wheel-thrown terracotta earthenware (#9B6A50 to #82553E) with fine horizontal throwing ribs, subtle pale limestone dust in crevices, minor firing clouds and matte mineral roughness — zero glaze, zero painted Greek ornamentation, zero metal handles. Neutral flat 5600K studio lighting, sharp high depth of field, documentary museum/3D reference photography, no text labels.
```

### `prop_grain_baskets`
- **Output:** `docs/art/refs/props/prop_grain_baskets.jpg`
- **Category:** `props`
- **Priority:** `standard`
- **AspectRatio:** `16:9`
- **Reference:** `Konzeptbild.jpg`

```prompt
Photorealistic 3D asset reference sheet of 1st century CE Judean grain baskets and sacks arranged side by side on a plain uniform light-grey background (#D8D8D8), matching the grain-sorting corner on the left of the reference image: (1) wide low coiled palm-frond and reed winnowing/sorting basket filled with pale golden-beige wheat kernels (#CBB58E), (2) deeper cylindrical woven reed storage basket with braided rim and twin loop handles, (3) open folded-down coarse handwoven burlap/hemp grain sack (#A8967F) brimming with raw barley/wheat grains, and (4) smaller oval woven carrying basket containing flatbread loaves or dried legumes. Matte dry natural plant fibers (#9E896E to #7A654D) with stray straw ends and pale courtyard dust at the bases — no modern plastic, no shiny lacquer, no varnished wicker. Neutral flat 5600K studio lighting, crisp high depth of field, documentary 3D reference photography, no text labels.
```

### `prop_carpenter_tools_1c`
- **Output:** `docs/art/refs/props/prop_carpenter_tools_1c.jpg`
- **Category:** `props`
- **Priority:** `standard`
- **AspectRatio:** `16:9`
- **Reference:** `Konzeptbild.jpg`

```prompt
Photorealistic 3D asset reference sheet of historically accurate 1st century CE Judean / Roman-era carpenter's hand tools neatly laid out in top-down and 3/4 reference arrangement on a plain uniform light-grey background (#D8D8D8), matching the wooden workshop on the right of the reference image: (1) wooden-framed bow saw with tension cord and hand-forged narrow iron blade, (2) rectangular hardwood block plane with wooden wedge and dark forged iron cutter, (3) short curved woodworking adze with olive-wood handle, (4) two dark forged iron chisels with worn hardwood handles, (5) solid wooden mallet with battered face, (6) simple wooden square and hemp chalk/plumb line with small stone weight, and (7) a small scatter of pale freshly planed wood curls (#AD9277). Aged weathered hardwood (#665B51), dark matte hand-forged iron (#4A494B, slightly oxidized, never chrome or polished stainless steel), zero modern screws or plastic grips. Neutral flat 5600K studio lighting, crisp documentary focus, no text labels.
```

### `prop_courtyard_well`
- **Output:** `docs/art/refs/props/prop_courtyard_well.jpg`
- **Category:** `props`
- **Priority:** `hero`
- **AspectRatio:** `16:9`
- **Reference:** `Konzeptbild.jpg`

```prompt
Photorealistic 3D asset reference sheet of the round 1st century CE Judean courtyard stone well from the center of the reference image: showing a clean 3/4 view on the left and a straight front elevation view on the right, isolated on a plain uniform light-grey background (#D8D8D8). Circular waist-high well curb built from rough-hewn pale neutral grey-beige Jerusalem limestone blocks (#C9BDAE) with recessed crumbly lime-mud mortar joints, worn smooth top coping stones, subtle damp darkened stone darkening (#6B5E54) and faint mineral residue along the inner lip. Surmounted by a rustic weathered grey-brown timber A-frame lifting structure with mortised wooden crossbar, simple wooden pulley wheel, braided natural hemp rope descending into the shaft, and an unglazed matte terracotta water pitcher resting on the stone rim. No polished ironwork, no medieval crank handle, no yellow-orange stone tint. Neutral flat 5600K daylight studio lighting, high depth of field, sharp documentary photographic realism, no text labels.
```
