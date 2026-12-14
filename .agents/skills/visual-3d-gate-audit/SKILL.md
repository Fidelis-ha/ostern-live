---
name: visual-3d-gate-audit
description: >-
  Runs mandatory multi-angle visual inspections, 1-figure mini-gates, and real
  Hardware-WebGPU Playwright verification for ostern-live.de 3D milestones
  (M2 Environment, M3 Characters & Mocap, M5/M5.5 Integration). Activate before
  marking any 3D scene, character, animation, or visual gate complete.
---

# Visual 3D Gate & Hardware-WebGPU Audit Protocol

Never declare a 3D milestone complete based only on 1–2 frontal screenshots. In M2, frontal views looked clean while an all-angle audit uncovered 12 concrete defects (corner holes, sky voids, floating stairs, zebra wood UVs, AO blotches).

## 1. Mandatory Multi-Angle Visual Audit (Blender Cycles)

### For Environments (`M2` / Future Scenes)
Render a **12-angle diagnostic contact sheet** (`02_audit_12_winkel_uebersicht.png`, 3×4 grid) before final export:
- 2 high bird's-eye overviews (South → North and North → South)
- 10 close-ups targeting every hero prop, architectural junction, arch, stair, alley exit, cloth anchor, and animal.
- **Camera aiming rule:** Compute targets dynamically from `obj.matrix_world @ Vector(b)` bounding-box centers inside Blender — never guess world coordinates (avoids camera-inside-wall black tiles).
- **Defect checklist for every tile:**
  - [ ] Zero black cracks/holes in stone corners, door jambs, parapet rims, or well shafts
  - [ ] Zero ground-level sky voids through alleys/passages
  - [ ] Zero floating stairs, props, or animals (all grounded at `Z <= 0`)
  - [ ] Zero zebra-striped wood beams, obvious stone tiling, or upside-down procedural textures
  - [ ] Distinct cloth/fabric colors matching `docs/ART_BIBLE.md`
  - [ ] Neutral ~5600 K spring daylight (no yellow-orange sandstone, no glass in windows, no bloom/fog/DOF/vignette)

### For Characters & Mocap (`M3` – Prompts `08`, `09`, `10`)
- **Mandatory 1-Figure Mini-Gate first:** Verify the full `DEC-014` (`TRELLIS.2 MIT → Delighting → Shrinkwrap/Bake → CC0-Master`) pipeline on **`NPC_Messenger` alone** before scaling to `NPC_Listener` and the remaining 8 NPCs.
- Render side-by-side `< 1.2 m` close-ups (`1.62 m` eye height, `26 mm`) next to `docs/art/refs/characters/*`:
  - Front, 3/4, profile, back, full-body A-pose, all 16 Rhubarb/ARKit shapekeys, and extreme motion poses (arms raised, hands on chest, kneeling/bending) checked for cloth/body clipping.
  - Verify dark upper-lid occlusion (no glowing doll eyes), warm dark mouth cavity (no blue-grey teeth), visible hairline + inner cap under headscarves, natural skin pores/roughness (no plastic).
  - Verify all stationary courtyard NPCs open in a **3/4 angle toward the walkable courtyard** (never facing a blank wall) and feet stay planted (foot-locking, no sliding).

## 2. Mandatory Real Hardware-WebGPU Playwright Gate

Headless Chromium frequently falls back to SwiftShader/WebGL2 silently. Use system Chrome with explicit GPU probe (reference: `tools/spike-viewer/capture_gate_m2.mjs`):

```javascript
const commonArgs = [
  '--enable-unsafe-webgpu',
  '--ignore-gpu-blocklist',
  '--enable-gpu',
  '--use-angle=d3d11',
];
// Launch order: chrome + --headless=new -> chrome headed -> chromium headed
```

**Hard Assertions (`runtime_metrics.json`):**
1. `webgpuAdapter.ok === true` AND `webgpuAdapter.isFallbackAdapter === false`
2. Separate `?backend=webgl2` run succeeds cleanly as fallback proof
3. `consoleErrors.length === 0`
4. `nodeMaterialsOnly === true` across every run (zero GLSL `ShaderMaterial`)
5. Accurate per-frame `drawCalls` counter (`<= 150`, not WebGPURenderer's buggy constant `2`)
6. `envTriangles <= 150,000` (total scene `<= 300,000`)
7. `mediaRecorderBytes > 0` AND `canvasCopyNonEmpty === true` in **every** viewport run (including `390×844` mobile!)
8. **9:16 Start Frame (`SPAWN_Player`, `1.62 m`, `26 mm`):** Verify trough, spilling pitcher, `POI_Messenger`, and `POI_Listener` sit cleanly above the bottom ~35 % start overlay.

## 3. Visual Inspection of All Gate Deliverables

- Generate side-by-side comparison boards in `docs/gates/<milestone>/`:
  - `00_vergleich_*` (Concept/Reference vs. Cycles vs. Hardware WebGPU)
  - `01_vergleich_*` (All gate views Cycles vs. WebGPU)
  - `02_audit_*` (Multi-angle diagnostic contact sheet)
- **Mandatory:** Open and visually inspect **every** generated screenshot and composite board via `read_file` BEFORE committing (catches black tiles, AO blotches, flat colors, or clipped labels immediately).
- In `docs/gates/<milestone>/README.md`, embed only **relative paths** and record exact numbers from `budget_report.json` and `runtime_metrics.json`.
