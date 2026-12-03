# Theatre.js (`theatre-js/theatre`) Research Report for `study-video-studio`

> **Target Studio**: `d:\agent\study-video-studio\` (Remotion `^4.0.220` + React `^18.3.1` + KaTeX `^0.16.11` + local GPT-SoVITS voiceover + 3 packs: `bio` cream Bauhaus `#F1E9DA`, `math` dark 3b1b `#0B0E14`, `psych` editorial light `#FAF9F6`)  
> **Research Date**: 2026-12-02  
> **Scope**: Read-only codebase & upstream GitHub/npm verification; no files under `engine/src/` modified.

---

## 1. Repo Fact Sheet

| Field | Verified Value |
|---|---|
| **Repository URL** | https://github.com/theatre-js/theatre |
| **Description** | Motion design editor for the web |
| **Stars / Forks / Open Issues** | 13,209 stars · 543 forks · 141 open issues (checked via GitHub API) |
| **License (Dual!)** | **Root monorepo, `@theatre/core`, `@theatre/r3f`**: `Apache-2.0`<br>**`@theatre/studio` (the visual editor UI)**: `AGPL-3.0-only` |
| **Latest npm Version** | `0.7.2` across `@theatre/core`, `@theatre/studio`, `@theatre/r3f`, `@theatre/react` (published `2024-05-19`) |
| **Maintenance & Activity Status** | **Stalled / Unarchived Hiatus**. `archived: false`, but last push to `main` was `2024-08-14`, and last code commit was `6ea82b9` (`2024-04-11`: *"Add the 1.0 notice"*). The README states Theatre.js 1.0 moved to a private repo temporarily; community issues (e.g., `#504`, `#526`) remain open into 2026 without public 1.0 release. |
| **Core Stack** | TypeScript monorepo (`yarn@3.6.3`, Node `>=18`), `@theatre/dataverse` (reactive `Prism` / `Atom` / `Pointer` / `val()` graph), `timing-function` (`UnitBezier`), `fast-deep-equal`, `zod` (core); `styled-components`, `@react-spring/web`, `immer`, `reakit`, `nanoid` (studio). |
| **React 18 / R3F Compatibility** | `@theatre/core` has zero React dependency (`deps: ['@theatre/dataverse']`). `@theatre/react` (`peerDeps: react *`) and `@theatre/r3f` (`peerDeps: react >=17.0.2, @react-three/fiber ^8.13.6, three >=0.155.0`) support React 18 natively. |

### Verified Architecture (`core` / `studio` / `r3f` / `state.json`)

1. **`@theatre/core` (`Apache-2.0`, runtime evaluator)**:
   - Entry (`packages/core/src/coreExports.ts`): `getProject(id, { state })` → `project.sheet(sheetId, instanceId?)` → `sheet.object(key, propSchema)` → `sheet.sequence`.
   - **Deterministic time driver (`packages/core/src/sequences/TheatreSequence.ts` & `Sequence.ts`)**: `sheet.sequence.position` is a synchronous getter/setter backed by `DefaultPlaybackController`. Setting `sheet.sequence.position = t` updates the underlying `@theatre/dataverse` `Atom`/`Prism` graph (`interpolationTripleAtPosition.ts`), which evaluates `BasicKeyframedTrack` using `UnitBezier` from `timing-function/lib/UnitBezier` without needing `requestAnimationFrame` or `sequence.play()`.
   - **Synchronous reading**: `val(obj.props.x)` reads the instantaneous interpolated value at the current `sequence.position` directly inside render (`useVal` in `@theatre/react` is also available via `usePrism`, though plain `val()` is safest in Remotion).
2. **`@theatre/studio` (`AGPL-3.0-only`, browser overlay editor)**:
   - `studio.initialize()` registers `window.__TheatreJS_StudioBundle` (`packages/studio/src/index.ts`) and hooks into `window.__TheatreJS_CoreBundle`, mounting a shadow-DOM DopeSheet, property inspector, and cubic-bezier curve popover (`CurveSegmentEditor.tsx`).
   - `studio.ui.hide()` / `studio.ui.restore()` toggles the editor chrome; `studio.createContentOfSaveFile(projectId)` returns the serializable JSON object (`OnDiskState` / `ProjectState_Historic`) for committing back to disk.
3. **`@theatre/r3f` (`Apache-2.0`, optional 3D extension)**:
   - Provides `<SheetProvider>`, `editable` JSX wrappers (`<e.mesh>`, `<e.group>`, `<PerspectiveCamera>`), and viewport transform gizmos for `@react-three/fiber`.
4. **Exported `state.json` Schema (`packages/core/src/types/private/core.ts` & `public.ts`)**:
   - Top-level `ProjectState_Historic`: `{ definitionVersion, revisionHistory: string[], sheetsById }`.
   - Each sheet holds `staticOverrides.byObject` and `sequence: { type: 'PositionalSequence', length?, subUnitsPerUnit?, tracksByObject }`.
   - Each keyframe (`BasicKeyframe`) stores:
     ```ts
     {
       id: KeyframeId,
       value: SerializableValue,
       position: number,
       handles: [leftX: number, leftY: number, rightX: number, rightY: number],
       connectedRight: boolean,
       type?: 'bezier' | 'hold'
     }
     ```
   - `subUnitsPerUnit` snaps keyframes to an integer frame/beat grid (e.g., `30` for 30 fps, or `100` for percentage `u`).

---

## 2. Standout Anti-AI-Slop Polish Gems

Current episodes in `study-video-studio` (e.g., `engine/src/episodes/Math-Demo-E01/Episode.tsx` and `Ch01-E01/Episode.tsx`) hand-author timing via repeated `sub(u, r0, r1, easeOutCubic)` and `cueWindow(shot, u, 'cueId', 0.3, ...)` calls paired with 10 fixed curves in `engine/src/motion/curves.ts`. That produces clean math precision, but camera moves (`CamZoomStage.tsx`), focus reticles (`FocusLens.tsx`), and multi-element reveals often feel uniform and require editing TSX + re-previewing for every 5% timing tweak.

Theatre.js brings four concrete "anti-slop" capabilities:

1. **Dynamic-Extremum Cubic-Bezier Curve Popover (`CurveSegmentEditor.tsx`)**:
   - Unlike static CSS cubic-bezier pickers clamped to `[0, 1]`, Theatre's `CurveSegmentEditor` dynamically rescales its SVG viewBox vertically (`minY` / `maxY` computed from `handles[1]` and `handles[3]`) so **overshoot and anticipation handles (`y > 1` or `y < 0`) stay draggable inside the editor**.
   - Supports `connectedRight` tangent continuity (C1 smoothness across multi-keyframe camera pans), discrete `'hold'` steps (instant cuts/state flips), and searchable easing presets (`EasingOption.tsx`).
2. **DopeSheet + Aggregate Multi-Track Choreography (`DopeSheet.tsx` & `AggregateKeyframeEditor.tsx`)**:
   - Grouping props under a single `sheet.object('S01_Rig', { camScale, camTx, camTy, focusOpacity, cardY })` renders a collapsible parent track (`AggregatedKeyframeTrack`). You can **drag or time-scale an entire choreographed beat cluster** (camera push + reticle lock + formula entrance) together rather than editing five separate `sub(u, a, b)` ranges in code.
3. **Human-in-the-Loop Curve Polish Over AI-Scaffolded Scenes**:
   - AI writes the semantic scene structure, KaTeX/SVG components, and typed `sheet.object(id, defaultValues)` declarations.
   - The human opens `npm run studio` (Remotion Studio), scrubs to any shot, drags bezier handles directly in the Theatre overlay until a camera pan or `FocusLens` lock feels tactile, exports `state.json`, and locks it in—**zero risk of breaking JSX, KaTeX, or `validate_episode.py` narration checks**.
4. **Structured Prop Schemas (`types.compound`, `types.number({ range, nudgeMultiplier })`, `types.rgba`)**:
   - Constrains human scrubbing to safe visual ranges (e.g., `scale: types.number(1, { range: [0.6, 2.4] })`, `tx: types.number(0, { range: [-400, 400] })`) while giving AI a clean, self-documenting parameter contract.

---

## 3. Integration Assessment for `study-video-studio`

### 3.1 Remotion 4 Compatibility

- **Works deterministically**: Remotion renders frames out-of-order across headless Chromium workers. Assigning `sheet.sequence.position = time` synchronously at the top of the render function and reading properties with `val(obj.props.xxx)` makes `@theatre/core` behave as a pure function of frame/progress—matching Remotion's determinism rule.
- **Audio warning**: Never use Theatre's `sheet.sequence.attachAudio()` (`AudioPlaybackController.ts`); keep audio exclusively in Remotion's `<Audio>` inside `DarkBoardStage.tsx`, `EditorialStage.tsx`, and `BauhausStage.tsx`.

### 3.2 Tension & Synergy with `elasticTimeline.ts` + GPT-SoVITS (`gsv-tts`)

Inspecting `engine/src/stage/elasticTimeline.ts` and `engine/src/episodes/Ch01-E01/timeline.json` reveals a critical architectural constraint:
- `timeline.json` initially uses AI-estimated `beats`, and **`gsv-tts` later stretches/compresses each shot's `beats`** (plus shifts `cues[].atRatio`) to fit actual synthesized voiceover WAV durations.
- **The Tension**: By default, Theatre.js keyframes live on an **absolute timeline in seconds** (`0s` to `93.0s`). If a human keyframes S04 camera moves at `t = 24.5s..28.0s`, and GSV TTS later stretches S02 by `+3.0s`, every Theatre keyframe in S03–S09 shifts out of sync with narration!
- **The Synergy (Normalized Per-Shot Sheet Pattern)**:
  - `useElasticTimeline(timeline)` already computes `shot.shotId` and `u ∈ [0, 1]` (action progress before `holdBeats`, automatically adapting when `beats` changes!).
  - If each shot uses a **normalized Theatre sheet (`project.sheet('Ep', shot.shotId)`)** where we set:
    ```ts
    sheet.sequence.position = u; // 0..1 elastic action window (or localBeat)
    ```
    with `subUnitsPerUnit: 100` (1% action increments) and `length: 1`, then **GSV TTS duration stretching automatically scales Theatre's bezier curves proportionally with zero keyframe drift!**
  - Even better: `cues[].atRatio` (`0.0..1.0`) maps 1:1 onto `sheet.sequence.position ∈ [0, 1]`, so a seed script can pre-place Theatre keyframes right on TTS cue timestamps before the human opens the browser to polish curves.

### 3.3 Evaluation Scores (1–5)

| Dimension | Score | Rationale |
|---|---:|---|
| **Visual Impact** | **4 / 5** | Major upgrade to camera push-ins, follow-through, anticipation, and multi-track timing nuance; does not replace SVG/typography craft in `Layouts.tsx` or `packs/*`. |
| **Integration Effort** | **3 / 5** | `@theatre/core` + `val()` bridge is small (~60 lines), but requires dev-only `@theatre/studio` guards, `elasticTimeline.ts` `u`-mapping, and `build_cloud_bundle.py` filtering. |
| **Remotion Fit** | **4 / 5** | Synchronous `sequence.position` + `val()` is frame-accurate, but `@theatre/studio` and Remotion Studio have competing timelines/hotkeys (`Space`) that must be reconciled. |
| **Cloud-AI Friendliness** | **3 / 5** | AI excels at declaring `sheet.object(name, defaults)` in `Episode.tsx`, but raw `state.json` uses verbose `PointableSet` keyframe/track IDs (`__debugName`, `trackIdByPropPath`) that AI should not hand-author without a thin JSON seed helper. |

### 3.4 Honest Pitfalls & Maintenance Risks

1. **Upstream Stagnation (`0.7.2` since May 2024)**: No public commits since Aug 2024 (`1.0` private-repo notice). Upgrading `study-video-studio` to React 19 or newer bundlers later could hit unpatched issues in `@theatre/studio` or `@theatre/r3f`. Treat Theatre as a **self-contained, replaceable curve/keyframe layer** behind a studio-owned wrapper, never leaking `@theatre/*` imports into `packs/` or `assets/`.
2. **`AGPL-3.0-only` License on `@theatre/studio`**: `@theatre/core` and `@theatre/r3f` are `Apache-2.0`, but `@theatre/studio` is `AGPL-3.0-only`. Keeping `@theatre/studio` strictly local/dev-only (never shipped in distributed apps or cloud `.zip` bundles) avoids AGPL propagation.
3. **Duplicate Bundle & SSR Crash (`window.__TheatreJS_StudioBundle`)**: `packages/studio/src/index.ts` throws immediately if `@theatre/studio` is resolved twice by Webpack/esbuild or initialized inconsistently. Always dynamically `import('@theatre/studio')` inside a `typeof window !== 'undefined'` + Remotion preview-only check (`!getRemotionEnvironment().isRendering`), and wrap with a singleton guard.
4. **Pending `project.ready` Lockout**: When `@theatre/studio` is loaded, `Studio.ts` keeps projects in pending state until studio state initializes. Never import `@theatre/studio` during headless `remotion render` or `render_contact_sheet.py`.
5. **React State Lag (`onValuesChange` Trap)**: Using `obj.onValuesChange(setState)` introduces an extra React commit cycle and breaks frame-exact scrubbing/rendering in Remotion. **Always use synchronous `val(obj.props.x)`** after assigning `sheet.sequence.position`.
6. **Hotkey & Timeline Collision**: Theatre Studio intercepts `Space` for its own playback controller. Call `studio.__experimental.__experimental_disablePlayPauseKeyboardShortcut()` (verified in `packages/core/src/types/public.ts`) so Remotion Studio retains play/pause control, and consider driving Theatre's playhead from Remotion's `useCurrentFrame()` only when `isPlaying` or via a small toggle.
7. **`validate_episode.py` & Cloud Bundle Rules**: `engine/scripts/validate_episode.py` forbids raw global frame numbers and enforces `elasticTimeline.ts`. Using `sheet.sequence.position = u` keeps episodes 100% compliant with existing gate checks.

---

## 4. 3 Concrete Adoption Proposals

### Proposal 1 (Quick Win): Dev-Only Camera & Focus Rig Bridge on `Math-Demo-E01`
- **Goal**: Let the user hand-polish camera moves (`CamZoomStage`) and spotlight focus (`FocusLens`) in one flagship episode without touching existing motion primitives or `packs/`.
- **Exact Target Paths**:
  - `d:\agent\study-video-studio\engine\package.json` — add `@theatre/core` (`0.7.2`) in `dependencies` and `@theatre/studio` (`0.7.2`) in `devDependencies`.
  - `d:\agent\study-video-studio\engine\src\motion\theatreBridge.ts` *(new)* — ~60-line wrapper exporting `initTheatreDevStudio()` (checks `!getRemotionEnvironment().isRendering`, calls `studio.initialize()`, hides UI by default or on hotkey, disables Theatre spacebar) and `useShotRig(project, shotId, u, defaults)` which sets `sheet.sequence.position = u` and reads properties synchronously via `val()`.
  - `d:\agent\study-video-studio\engine\src\episodes\Math-Demo-E01\theatre-state.json` *(new)* — exported keyframe curves for `S01`–`S05`.
  - `d:\agent\study-video-studio\engine\src\episodes\Math-Demo-E01\Episode.tsx` — wrap stage content in `CamZoomStage` (`d:\agent\study-video-studio\engine\src\assets\scientific\cam-zoom-stage\CamZoomStage.tsx`) driven by `useShotRig(project, sid, u, { scale: 1, tx: 0, ty: 0, focusX: 960, focusY: 480, focusR: 160 })`.
- **Effort**: ~0.5–1 day. Zero impact on `bio`/`psych` packs or `elasticTimeline.ts`.

### Proposal 2 (Medium Upgrade): Elastic Cue-Seeded `state.json` Pipeline + Cloud Bundle Hygiene
- **Goal**: Make Theatre.js compatible with **Cloud AI episode authoring + post-AI GSV TTS voiceover stretching**, so AI scaffolds the episode and cues, a script seeds valid keyframes, and the human polishes curves locally after `gsv-tts` locks durations.
- **Exact Target Paths**:
  - `d:\agent\study-video-studio\engine\scripts\seed_theatre_state.py` *(new)* — reads an episode's `timeline.json` (`shots[].shotId`, `shots[].cues[].atRatio`) and emits a valid `ProjectState_Historic` (`theatre-state.json`) with `subUnitsPerUnit: 100`, `length: 1`, and pre-placed `BasicKeyframe` entries at `0`, `cue.atRatio`, and `1` using default `snapOut` bezier handles `[0.16, 1, 0.3, 1]`. Cloud AI never writes raw `state.json` hashes!
  - `d:\agent\study-video-studio\engine\src\stage\elasticTimeline.ts` + `d:\agent\study-video-studio\engine\src\motion\index.ts` — expose a typed `useElasticTheatre(timeline, projectState)` helper that binds `sheet.sequence.position = u` and maps common stage channels (`cam`, `heroReveal`, `callout`, `dimOpacity`).
  - `d:\agent\study-video-studio\engine\src\layouts\Layouts.tsx` — add optional `motionOverrides?: { opacity?: number; translateY?: number; scale?: number }` props to `HeroStage`, `SplitFormulaVisual`, and `CompareDual` so curves can animate layout blocks without reimplementing them.
  - `d:\agent\study-video-studio\scripts\build_cloud_bundle.py` — strip `@theatre/studio` from the cloud bundle's generated `remotion/package.json` (keeping only `Apache-2.0` `@theatre/core` + `theatreBridge.ts` runtime playback, avoiding `AGPL-3.0-only` propagation and heavy studio deps in cloud sandboxes).
- **Effort**: ~2–3 days. Unlocks repeatable AI-to-human polish across `math`, `psych`, and `bio`.

### Proposal 3 (Deep Integration): Hybrid 2D/3D R3F Stage + One-Click Disk Save in Remotion Studio
- **Goal**: Elevate flagship math, neuroscience, and molecular biology shots from flat 2D SVG to smooth 3D camera choreography while streamlining the browser-to-disk save loop.
- **Exact Target Paths**:
  - `d:\agent\study-video-studio\engine\package.json` — add `@theatre/r3f`, `@react-three/fiber` (`^8.13.6`), `three` (`^0.155.0`), `@remotion/three`.
  - `d:\agent\study-video-studio\engine\src\stage\TheatreSavePlugin.tsx` *(new)* + `d:\agent\study-video-studio\engine\scripts\theatre_save_server.py` *(new)* — adds a tiny local save button in dev preview that calls `studio.createContentOfSaveFile(projectId)` and `POST`s directly to `engine/src/episodes/<EpisodeId>/theatre-state.json` (replacing manual Export → Download → Move file).
  - `d:\agent\study-video-studio\engine\src\packs\math\EnergyLandscape.tsx` & `d:\agent\study-video-studio\engine\src\packs\psych\BrainSchematic.tsx` & `d:\agent\study-video-studio\engine\src\assets\scientific\dna-double-helix\DnaDoubleHelix.tsx` — provide optional `<ThreeCanvas>` + `<SheetProvider>` 3D variants where `PerspectiveCamera` and orbital targets are driven by `@theatre/r3f` `editable` rigs, composited cleanly inside `DarkBoardStage.tsx`, `EditorialStage.tsx`, and `BauhausStage.tsx` (preserving KaTeX formulas and crisp 2D subtitles on top).
- **Effort**: ~5–7 days. High visual ceiling, isolated to flagship/L3 episodes.

---

## 5. Interactive HTML Demo Spec

A single-file, zero-dependency HTML/SVG/CSS/JS prototype (`workspace/motion_research/theatre_curve_demo.html` if built later) demonstrating Theatre.js's core value proposition for `study-video-studio`: **live draggable cubic-bezier curve editing with overshoot + voiceover beat-stretching (`elasticTimeline` `u` invariance) driving a multi-track stage visual and exporting `BasicKeyframe` JSON.**

### 5.1 Visual & Layout Architecture (16:9 Split Workbench)
- **Theme Switcher (Top Bar)**: 3 pill buttons switching live CSS variables between `study-video-studio` packs:
  - `Math (3b1b Dark)`: bg `#0B0E14`, accent `#38BDF8`, highlight `#FBBF24`
  - `Psych (Editorial)`: bg `#FAF9F6`, accent `#1E3A5F`, highlight `#C85A3A`
  - `Bio (Bauhaus Cream)`: bg `#F1E9DA`, accent `#1E4FA3`, highlight `#E04F33`
- **Left Pane (58% width) — Simulated 16:9 Stage Preview (`<svg viewBox="0 0 960 540">`)**:
  - Background grid + subtle editorial/dark frame + simulated bottom subtitle bar with highlighted keyword.
  - **Multi-track animated subject**:
    1. *Camera Group (`<g transform="translate(...) scale(...)">`)*: driven by Curve A (`camScale` `1.0 → 1.38`, `camTx` `0 → -110`).
    2. *Bauhaus Focus Reticle (`FocusLens`-style dashed outer ring + 4 cardinal ticks)*: driven by Curve B (`reticleProgress`), locking onto a target node/formula block.
    3. *KaTeX-style Formula / Data Node*: enters with crisp overshoot or snap-lock based on Curve B's `y`-handles (`handles[1]`, `handles[3]`).
  - Live telemetry HUD in corner: `frame`, `u = 0.00..1.00`, `camScale`, `focusLock`.
- **Right Pane (42% width) — Interactive Theatre-Style Curve & Timeline Inspector**:
  1. **Track Selector Tabs**: `Camera Zoom (camScale)` | `Focus Reticle (reticle)` | `Formula Card (yOffset)`.
  2. **SVG Cubic-Bezier Graph Editor (`CurveSegmentEditor`-inspired)**:
     - Dynamic vertical auto-scaling (`minY = Math.min(0, h1y, h2y) - 0.1`, `maxY = Math.max(1, h1y, h2y) + 0.1`) so dragging control point **P1** or **P2** outside `[0, 1]` smoothly stretches the coordinate grid (revealing anticipation `< 0` and overshoot `> 1` regions shaded in subtle amber).
     - Dotted grid + diagonal `linear` reference line + crisp 64-segment evaluated curve path + vertical playhead line synced to `u`.
     - **2 Draggable Handles** (`cx, cy` SVG pointer-capture circles) with live numeric readout `[x1, y1, x2, y2]` and **4 Quick Preset Chips** matching `curves.ts` approximations (`SnapOut`, `MechLock Overshoot`, `Anticipate`, `Whip`).
  3. **Elastic Voiceover Stretch Simulator (`beats` Slider)**:
     - Slider: `Shot Duration (GSV TTS Beats): 8 beats (4.0s) ↔ 24 beats (12.0s)` at 120 BPM.
     - Demonstrates that dragging `beats` from `10` to `20` doubles total frames (`150 → 300`), while **`u ∈ [0, 1]` and the bezier curve shape remain 100% intact** (cue marker at `atRatio = 0.62` stays locked to the visual peak).
  4. **Play / Scrub Bar + Live `state.json` Snippet Drawer**:
     - Play/Pause toggle + frame scrubber `u ∈ [0, 1]`.
     - Collapsible `<pre>` showing the exact `@theatre/core` `BasicKeyframe` JSON (`position`, `type: "bezier"`, `handles: [x1, y1, x2, y2]`, `connectedRight: true`) updating live as handles move, plus a **Copy JSON** button.

### 5.2 Deterministic Cubic-Bezier Math Solver (Pure JS, ~25 lines)
Matching Theatre.js / `UnitBezier` semantics (`x(t)` monotonic in `[0, 1]`, `y(t)` unconstrained for overshoot):
- Given `handles = [x1, y1, x2, y2]` and normalized segment progress `u ∈ [0, 1]`:
  1. Solve $B_x(t) = 3(1-t)^2 t x_1 + 3(1-t) t^2 x_2 + t^3 = u$ for $t \in [0, 1]$ using 6 Newton-Raphson iterations (`dx/dt` clamped against near-zero slope) with 8-step binary search fallback.
  2. Evaluate $y = B_y(t) = 3(1-t)^2 t y_1 + 3(1-t) t^2 y_2 + t^3$.
  3. Interpolate property value `lerp(startVal, endVal, y)` and render stage SVG transforms on `requestAnimationFrame` (or scrub input).
