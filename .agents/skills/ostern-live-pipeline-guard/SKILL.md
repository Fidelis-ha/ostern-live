---
name: ostern-live-pipeline-guard
description: >-
  Enforces project-wide guardrails for ostern-live.de across all agent roles
  (3D assets, audio, engine, UI, reviews, deployment). Activate before running
  git pull/commit/push, installing tools, importing third-party assets, or
  finalizing any milestone on this repository.
---

# ostern-live.de – Pipeline, Git, License & Windows Guardrails

Project-specific rules derived from M0, M0.5, M2, and multi-agent reviews. Always follow these alongside `docs/PROJEKT_BIBEL.md` and `docs/DECISIONS.md`.

## 1. Hard 25 MB Decimal Git Limit (`Bibel §3`)

- **Check decimal bytes (`< 25,000,000` B), NOT 25 MiB (`26,214,400` B)!** A `24.28 MiB` GLB (`25,461,048` B) violates the 25 MB limit.
- **Never commit:** `*.blend`, raw `*.exr`, `blender/trellis2_raw/**`, `blender/m2_tex/**` raw PNGs, `.env`, or `.tmp.driveupload/**`.
- **Video commits (MP4):** Avoid `-preset superfast -crf 19` (creates > 30 MB clips). Use `-preset medium -crf 23 -maxrate 2500k -bufsize 5000k -movflags +faststart` and verify `< 25,000,000` B before staging.
- Run this PowerShell guard on staged files before **every** commit:

```powershell
$bad = 0
foreach ($f in (git diff --cached --name-only)) {
  if ($f -match '\.(blend|exr)$' -or $f -like '.tmp.driveupload*' -or $f -eq '.env') {
    Write-Host "FORBIDDEN: $f"; $bad++
  }
  if (Test-Path $f) {
    $sz = (Get-Item $f).Length
    if ($sz -ge 25000000) { Write-Host "OVER 25 MB: $f ($sz B)"; $bad++ }
  }
}
Write-Host "GUARD_ISSUES=$bad"
```

## 2. Drive `G:` Rule (`DEC-010`) & Windows PowerShell 5.1

- Drive `C:` has very limited free space (~5–9 GB). Put **all** tools, caches, model weights, and temp folders on `G:` (`G:\tools\`, `G:\tmp\blender`, `G:\tmp\npm-cache`, `G:\tools\mpfb2_data`).
- Before running headless Blender or heavy CLI jobs:
  ```powershell
  $env:TEMP = 'G:\tmp\blender'
  $env:TMP  = 'G:\tmp\blender'
  ```
- **Windows PowerShell 5.1 traps:**
  - Never chain commands with `&&` or `||` — use `;` and check `$LASTEXITCODE`.
  - Never combine `Get-Content -TotalCount` with `-Raw`.
  - Avoid multi-line `python -c "..."` with nested quotes in PowerShell; write a small script in the scratch directory and run `python <script.py>`.
  - In Node scripts (`pipeline/*.mjs`), spawn local CLIs via `execFileSync(process.execPath, [path.resolve('node_modules/.../cli.js'), ...])` — **never** `execFileSync('npx.cmd', ...)` (quoting/exit bugs on Windows).

## 3. Parallel Multi-Agent Git Hygiene

- Multiple agents and the project lead edit the repo concurrently (e.g., uncommitted local notes in `docs/reviews/drehbuch_pruefliste.md`, Google Drive sync markers in `.tmp.driveupload/`).
- **Never** run `git add -A`, `git add .`, or `git checkout -- .`. Stage only your explicit deliverable paths.
- **Respect role boundaries:**
  - 3D/Asset agents (`07`–`10`) never edit `src/**`.
  - Code review agents (`15`) edit **only** `tests/**` and `docs/reviews/**`.
  - Audio agents (`06`) stay inside `content/`, `pipeline/`, `public/scenes/<id>/audio/`, `scene.json`, and `docs/CREDITS.md`.
- If `git pull --rebase` aborts because an unrelated file has local edits (e.g., `drehbuch_pruefliste.md`):
  ```powershell
  git stash push -m "local-wip" -- docs/reviews/drehbuch_pruefliste.md
  git pull --rebase
  git stash pop
  ```

## 4. 100 % Open-Source & EU License Firewall (`DEC-012`, `DEC-014`)

- **Allowed (public GitHub & commercial EU use):**
  - Blender Studio Human Base Meshes (`CC0`), Poly Haven / ambientCG (`CC0`), verified Sketchfab `CC0`/`CC-BY` (with attribution), `Microsoft TRELLIS.2-4B` (`MIT`), `Hi3DGen` / `Direct3D-S2` (`MIT`), `UniRig` (`MIT`), `Meta MHR` (`Apache-2.0`), `Marigold V2` / `Lotus` (`Apache-2.0`), Google Gemini TTS.
- **Strictly forbidden (NC / EU exclusion / EULA):**
  - **Tencent `Hunyuan3D 2.x/3.x`** (license explicitly excludes EU, UK, and South Korea!)
  - `3DScanStore Free`, `FLAME / SMPL-X / MICA / HRN`, **Alibaba `LAM` / `LHM++`** (depend on FLAME/SMPL-X NC), `Meshy` / `Tripo` Free Tier (NC)
  - `MetaHuman`, `Reallusion CC4/5` (EULA incompatible with public Git / 100 % OSS decision)
  - `edge-tts` in public releases (prototype-only; must be replaced before launch)
  - Raw AI reference images from `docs/art/refs/` or `mocap_src/` inside `public/`
- **Mandatory:** Log every new third-party or procedural asset in `docs/CREDITS.md` before committing.

## 5. Pre-Commit Verification Checklist

1. `node pipeline/validate_scene.mjs --strict` → `Validation PASSED (0 warning(s))`
2. `npm run lint` (`tsc --noEmit`) → Exit 0
3. `npm run build` (`tsc && vite build`) → Exit 0
4. `npx vitest run tests/ --exclude tests/e2e/**` → verify all relevant suites pass
5. Run the 25 MB & scope guard above (`GUARD_ISSUES=0`)
6. In `docs/gates/<milestone>/README.md`, use **relative links only** (never absolute `G:\...` or `C:\...` paths).
7. Use Bibel commit prefixes: `assets:`, `engine:`, `ui:`, `media:`, `content:`, `audio:`, `pipeline:`, `docs:`, `review:`, `polish:`.
