---
name: ostern-live-engine-and-review
description: >-
  Captures recurring Three.js WebGPU engine, audio/dialog, media recording,
  iOS Safari, and Vitest review pitfalls from ostern-live.de reviews
  (2026-12-03 and 2026-12-14). Activate when developing or reviewing code in
  src/, server/, or tests/ (Prompts 11-15, 17).
---

# Engine, Media, UI & Code-Review Pitfalls (`ostern-live.de`)

Concrete defect patterns caught across `docs/reviews/review_2026-12-03.md` and `docs/reviews/review_2026-12-14.md`. Check every item during implementation and code reviews.

## 1. Three.js / WebGPU Runtime Pitfalls

- **Shared GLB Character Mounting (`sceneRuntime.ts` / `assetLoader.ts`):**
  - Never mutate a cached `loadGltf().scene` in-place or mount the entire GLB root for every NPC when multiple `NPC_*` entries point to a shared GLB (such as `legacy/innenhof.glb`).
  - If `gltf.scene.getObjectByName(ch.id)` exists inside a shared GLB, extract and clone only that named subtree via `SkeletonUtils.clone` and filter animation tracks to that subtree.
- **Head/Eye `lookAt` Bone Rotations (`lookAt.ts` / `npc.ts`):**
  - Never call `headBone.quaternion.multiply(turnQuat)` cumulatively across frames; store the bind/post-animation base quaternion and apply the clamped turn offset relative to base each tick.
- **World-Space Wall-Slide Normals (`player.ts` / `navigation.ts`):**
  - Always transform hit `face.normal` via `new THREE.Matrix3().getNormalMatrix(obj.matrixWorld)` before projecting movement; local normals break sliding on rotated/scaled `COL_*` meshes.
- **Deterministic Simulation (`Bibel §10`):**
  - Zero `Math.random()` or `performance.now()`/`Date.now()` in 3D game, NPC, camera, or demo logic. Route everything through `EngineClock` and `SeededRng`.
  - Verify the Live-In-App Demo finishes in real `22 s ± 0.5 s` even under 4× CPU throttling (no slow-motion drift from frame delta clamping).
- **Complete GPU & Audio Disposal (`dispose.ts`, `sceneRuntime.ts`, `renderer.ts`, `soundscape.ts`):**
  - On scene/tier swap, unmount, or failed `WebGPURenderer.init()`: dispose geometries, materials, non-shared textures (protecting shared cache entries), BVH bounds trees (`disposeBoundsTree()`), mixers, and failed renderer instances.
  - In `CourtyardSoundscape.dispose()`: stop `footstepAudio`, disconnect every bus/emitter `GainNode`/`AnalyserNode`/`MediaStreamDestination`, remove `listener` from `camera`, and clear `bufferCache`.
- **Forbidden Visual Effects (`Bibel §1 / §7`):**
  - Never add Bloom, DOF/Bokeh, Vignette, Fog, Chromatic Aberration, LUT/Color Grading, God Rays, virtual joystick UI, or classic GLSL `ShaderMaterial` / `onBeforeCompile`.

## 2. Dialog, Audio, NPC & Manifest Pitfalls

- **Async Voice Race Condition (`interaction.ts`, `soundscape.ts`):**
  - Guard `playVoiceLine()` across `await` boundaries (`lipsyncCache.loadForAudioFile`, `loadBuffer`, `ctx.resume`) with a monotonic token (`voicePlaySeq`). Abort immediately if the dialogue closed or switched while awaiting.
- **NPC State Machines (`npcBehavior.ts`):**
  - After transitioning into `pause_chat` at a waypoint, `return` early (or guard the fallback state assignment) so the same tick does not overwrite `pause_chat` back to `walk_loop`.
- **Manifest-Only Asset Paths (`Bibel §4`):**
  - Resolve **all** scene asset URLs (including voices, ambient, demo video, and character `lodAssets`/`tierAssets`) through `scene.json` + `resolveSceneAssetUrl()`, clamping against path traversal outside `/scenes/` and `/shared/`.
  - Avoid hardcoded `/scenes/hof-am-brunnen/legacy/...` paths in `src/video/timeline.ts` or missing-ambient 404 loops when `manifest.legacy` is omitted before Prompt 06 lands.

## 3. Recording, Video, UI & iOS Safari Pitfalls

- **Error Handling & Stuck States:** Wrap `toggleRecording()`, `MediaRecorder` construction, `requestGyroPermission()`, `navigator.canShare({ files })`, and IndexedDB/export handlers in `try/catch/finally`. Always reset `rendering` flags in `finally` and keep `canShare` inside the `try` block so download fallback is always reached.
- **Video Playback & Subtitles (`BrandCinemaPlayer.tsx`, `StoryEditorModal.tsx`, `videoBurnIn.ts`):**
  - Never put `showSubtitles` in the `useEffect` that calls `vid.load()` (reloads the entire MP4 on subtitle toggle!); separate track toggling into its own effect and clean up `loadedmetadata` listeners.
  - Set `poster={recording.thumbnailDataUrl}` and `preload="metadata"` on editor `<video>` elements to prevent a black-frame flash on iOS Safari.
  - Guard `videoBurnIn` with load/play timeouts, `onerror`/`onabort`/`onstalled` handlers, and `cancelAnimationFrame` cleanup.
  - Provide a clean non-black fallback in the Story Archive when a preinstalled demo MP4 is missing or offline.
- **Timers, Pointer Holds & Modals:**
  - Clear every `setTimeout` / hold timer on unmount AND on `pointercancel` / `pointerleave`.
  - Use `useModalA11y` (focus trap, `Escape`, focus restore) on every modal dialog.
  - Gate dev-only Express studio UI (`/api/studio/*`) behind `import.meta.env.DEV` so static Cloudflare Pages deployments have no broken API buttons and `/` serves the Story-Cam/landing cleanly.

## 4. Testing & Code-Review Rules (`Prompt 15`)

- **Vitest ONLY in `tests/**`:** Never leave `node:test` files (`*.test.ts`) inside `src/` — Vitest discovers them and fails `npm run test` with `No test suite found`.
- **Verify every review pass with:**
  1. `npm run lint`
  2. `npm run test` (and check for stray `node:test` files!)
  3. `npm run build` (watch chunk sizes; lazy-load `recast-navigation` and `three/webgpu` when optimizing First Paint)
  4. `npm run scene:validate`
  5. Decimal file-size scan (`>= 25,000,000` bytes) across the entire repo.
