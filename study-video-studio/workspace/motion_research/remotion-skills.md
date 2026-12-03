# Remotion Official Packages & Agent Skills Research Report

> **Target Studio**: `d:\agent\study-video-studio\` (`Remotion + React 18 + KaTeX + elasticTimeline.ts + local GPT-SoVITS`)  
> **Research Scope**: `https://github.com/remotion-dev/remotion` & `https://github.com/remotion-dev/skills` (verified directly against GitHub `main` and local `d:\agent\study-video-studio\engine\`)  
> **Core Question**: How can official Remotion 4.0.548 packages and `remotion-dev/skills` best practices eliminate the current "AI-flavored / card-box heavy" look across our `bio`, `math`, and `psych` packs while preserving 100% deterministic rendering, `elasticTimeline.ts` audio sync, and compact cloud-AI `.zip` bundles?

---

## 1. Repo Fact Sheet

### 1.1 Repository & Version Matrix

| Item | `remotion-dev/remotion` | `remotion-dev/skills` | `study-video-studio/engine` (Current) |
|---|---|---|---|
| **URL** | `https://github.com/remotion-dev/remotion` | `https://github.com/remotion-dev/skills` | `d:\agent\study-video-studio\engine` |
| **GitHub Stars** | ~77,063 | ~8,561 | Internal studio |
| **Latest Version (`main`)** | `4.0.548` (`packages/core/package.json`) | `4.0.548` (`@remotion/skills`) | `package.json`: `"^4.0.220"`<br>`package-lock.json` / `node_modules`: **`4.0.548`** |
| **License** | **Remotion License** (two-tier source-available: free for individuals, non-profits & small companies; paid license for larger for-profit orgs). Selected utility packages (`paths`, `noise`, `shapes`, `google-fonts`, `sfx`, `rough-notation`, `rounded-text-box`, `layout-utils`, `animation-utils`) are **MIT**. | No SPDX header (`license: None` on GitHub; open Agent Skills markdown derived from `packages/skills` in monorepo) | Private (`"private": true`) |
| **Stack** | TypeScript + React 18/19 + WebGL2/WebGPU `<HtmlInCanvas>` + Chromium headless renderer | Markdown Agent Skills (`.md` + `openai.yaml` + technique assets) | React `^18.3.1`, KaTeX `^0.16.11`, TypeScript `^5.6.3` |

> **Critical Version Gap Discovery (`package.json` vs `package-lock.json`)**:  
> `engine/package.json` still declares `"remotion": "^4.0.220"` and installs **zero** `@remotion/*` visual packages. However, local `engine/package-lock.json` and `engine/node_modules/remotion/package.json` already resolve to **`4.0.548`**! This creates a silent trap: local machine tests pass on 4.0.548 features, whereas any cloud sandbox or fresh install pinning `^4.0.220` lacks features introduced between `4.0.221` and `4.0.548` (e.g., `@remotion/sfx` `4.0.429+`, `@remotion/effects` `4.0.464+`, `@remotion/rough-notation` `4.0.490+`, `lightLeak()` `4.0.500+`, `@remotion/gsap` `4.0.517+`, `curves()`/`levels()` `4.0.537+`, transition `motionBlur` `4.0.545+`, `remotion-elements` `4.0.547+`). Furthermore, `engine/remotion.config.ts` does not yet call `Config.setChromiumOpenGlRenderer('angle')` needed for WebGL2/WebGPU `@remotion/effects`.

### 1.2 Verified Inventory: `remotion-dev/skills` (14 Top-Level Skills)

| Skill Folder | Focus & Notable Verified Sub-Guides | Installed Locally (`~/.agents/skills`)? |
|---|---|---|
| `remotion-best-practices` | Umbrella meta-skill bundling all sub-skills (`SKILL.md` + subdirs) | Yes |
| `remotion-markup` | **34 guides**: `transitions.md`, `timing.md`, `motion-blur.md`, `effects.md`, `light-leaks.md`, `color-correction.md`, `text-highlights.md`, `sfx.md`, `google-fonts.md`, `local-fonts.md`, `measuring-text.md`, `measuring-dom-nodes.md`, `html-in-canvas.md`, `3d.md`, `audio-visualization.md`, `multi-scene-video.md`, `connected-compositions.md`, `sequencing.md`, `timing-props.md`, `video-matting.md`, `lottie.md`, `gifs.md`, `arabic-text.md`, `parameters.md`, `calculate-metadata.md`, `remotion-maps/` | Yes (v4.0.544; upstream is v4.0.548) |
| `remotion-create` | `video-layout.md` (video-first type scale & safe margins), `tailwind.md` | Yes |
| `remotion-interactivity` | `timeline-structure.md`, `inline-effects.md` (keep `interpolate()` / `effects` inline for Studio editing) | Yes |
| `remotion-elements` | **New in 4.0.543–4.0.547**: `npx remotion elements add-library` / `npx remotion elements use` for reusable video components | **No (Missing locally)** |
| `remotion-captions` | `display-captions.md`, `import-srt-captions.md`, `transcribe-captions.md` | Yes |
| `remotion-maps` | Mapbox / MapLibre / MapTiler / CesiumJS flyovers & route animations | Yes |
| `remotion-render` / `remotion-studio` / `remotion-upgrade` / `remotion-saas` / `remotion-docs` / `remotion-license` / `remotion-multimedia` | Studio preview, OpenTimelineIO export, Mediabunny metadata, upgrade & licensing | Yes (except `remotion-elements` in top-level vs `remotion-best-practices`) |

### 1.3 Verified Inventory: Key Official Visual & Motion Packages (`4.0.548`)

| Package | License | Min Version | Key Verified Exports (`src/index.ts` / `package.json`) |
|---|---|---|---|
| `@remotion/transitions` | Remotion | `4.0.53` (`motionBlur`: `4.0.545`) | `<TransitionSeries>`, `linearTiming`, `springTiming`, `useTransitionProgress`, 21+ presentations via subpath (`./fade`, `./slide`, `./wipe`, `./flip`, `./clock-wipe`, `./book-flip`, `./iris`, `./dissolve`, `./ripple`, `./crosswarp`, `./cross-zoom`, `./zoom-blur`, `./dreamy-zoom`, `./film-burn`, `./linear-blur`, `./push-cut`, `./blur-slide`, `./cube`, `./swap`, `./zoom-in-out`) |
| `@remotion/paths` | **MIT** | `4.0.x` | `evolvePath`, `interpolatePaths`, `interpolatePath`, `getLength`, `getPointAtLength`, `getTangentAtLength`, `getBoundingBox`, `parsePath`, `normalizePath`, `warpPath`, `reversePath`, `scalePath`, `translatePath`, `cutPath`, `extendViewBox` |
| `@remotion/effects` | Remotion | `4.0.464` | GPU WebGL2/WebGPU shader effects on `<Solid>`, `<HtmlInCanvas>`, `<CanvasImage>`, `@remotion/shapes`: `lightLeak()`, `blur()`, `glow()`, `vignette()`, `paper()`, `noise()`, `whiteNoise()`, `contourLines()`, `liquidContours()`, `halftone()`, `roughenEdges()`, `turbulentDisplace()`, `chromaticAberration()`, `colorCorrection()`, `levels()`, `curves()`, `lut()`, `pageTurn()`, `pixelDissolve()`, `irisWipe()`, `radialWipe()` |
| `@remotion/rough-notation` | **MIT** | `4.0.490` | Deterministic hand-drawn SVG annotations (`progress` 0..1, `seed`): `<Highlight>`, `<Circle>`, `<Underline>`, `<StrikeThrough>`, `<CrossedOff>`, `<Box>`, `<Bracket>` |
| `@remotion/noise` | **MIT** | `3.2.32` | Deterministic seeded Simplex noise (`simplex-noise` + `random(seed)`): `noise2D`, `noise3D`, `noise4D` |
| `@remotion/motion-blur` | Remotion | `4.0.x` | `<HtmlInCanvasMotionBlur samples shutterAngle>`, `<Trail>`, `<CameraMotionBlur>` |
| `@remotion/shapes` | **MIT** | `4.0.x` | `<Arrow>`, `<Callout>`, `<Circle>`, `<Ellipse>`, `<Pie>`, `<Polygon>`, `<Rect>`, `<Spark>`, `<Star>`, `<Triangle>` + `make*()` path generators (all accept `effects` prop!) |
| `@remotion/google-fonts` & `@remotion/fonts` | **MIT** | `4.0.x` | Type-safe `loadFont()` with `waitUntilDone()` render-blocking (`@remotion/google-fonts/<Family>`) & local `.woff2` loader (`@remotion/fonts`) |
| `@remotion/layout-utils` | **MIT** | `4.0.50` | `measureText()`, `fitText()`, `fitTextOnNLines()`, `fillTextBox()` |
| `@remotion/sfx` | **MIT** | `4.0.429` | 32 `-3dB` normalized WAV URLs (`whoosh`, `whip`, `pageTurn`, `uiSwitch`, `mouseClick`, `shutterModern`, `ding`, etc.) |
| `@remotion/rounded-text-box` | **MIT** | `4.0.360` | `createRoundedTextBox()` for dynamic SVG pill/caption backgrounds |
| `@remotion/three` / `@remotion/gsap` / `@remotion/skia` | Remotion | `4.0.x` (`gsap`: `4.0.517`) | `<ThreeCanvas>`, `useGsapTimeline()`, `<SkiaCanvas>` |

---

## 2. Standout Anti-AI-Slop Remotion Packages & Official Skill Gems

Our studio's biggest visual pain point is **"card-box heaviness" and digital stiffness**: scenes hard-cut via `if (sid === 'S01')`, content sits inside uniform `borderRadius: 14` boxes with `boxShadow` (`Layouts.tsx` `CompareDual`, `EditorialCard.tsx`, `FormulaBlock.tsx`), and motion relies purely on `easeOutCubic` / `easeSnapOut` opacity-and-translate slides. Below are the specific official Remotion capabilities and skill rules that directly dissolve this "AI dashboard" look:

### 2.1 Morphing & Organic Path Evolution (`@remotion/paths`)
* **The Anti-Slop Principle**: Instead of fading out Card A and fading in Card B, **morph the geometry itself** (`interpolatePaths` powered by `d3-interpolate-path`) or draw calibrated strokes cleanly (`evolvePath`).
* **Exact Gems**:
  * `interpolatePaths(u, [0, 1], [gaussianPathD, studentTPathD], { easing: Easing.bezier(0.16, 1, 0.3, 1), extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })`: Morphs one SVG `<path d>` directly into another with keyframe arrays and easing. Ideal for `math` (Gaussian → Student-t heavy tail; normal trajectory → overshoot trajectory) and `bio` (conformational protein/channel states).
  * `evolvePath(progress, pathD)`: Automatically returns `{ strokeDasharray, strokeDashoffset }` from real arc length (`getLength(pathD)`) and fixes the Chromium `progress === 0` dasharray rounding glitch (`extendedLength = length * 1.5`). Replaces fragile `pathLength={1}` hacks and eliminates the incomplete parser in our `motion/path/bezier.ts` (which lacks SVG `A/a` arcs and `S/s`/`T/t` smooth curves).
  * `getPointAtLength(d, len)` & `getTangentAtLength(d, len)`: Full-spec SVG path position + tangent lookup for `FollowPath` and `Callout45` anchor locking.

### 2.2 Editorial Transitions, Overlays & Optical Bridges (`@remotion/transitions` + `@remotion/effects`)
* **The Anti-Slop Principle**: Hard `if (sid === 'S01')` swaps feel like PowerPoint slides. Official `<TransitionSeries>` distinguishes between **duration-shortening Transitions** and **duration-neutral Overlays**:
  * `<TransitionSeries.Overlay durationInFrames={20}>` renders a visual bridge (`lightLeak({ seed, hueShift, progress })` or `filmBurn`) **directly over the cut point without shifting frame timing**.
  * Built-in presentations tailored to our 3 packs:
    * `psych` (Editorial Journal): `bookFlip` or `slide({ direction: 'from-right' })` with `springTiming({ config: { damping: 200 } })` and `motionBlur={{ shutterAngle: 180, samples: 16 }}`.
    * `math` (3b1b Dark Board): `iris` or `crossZoom` / `linearBlur` + `lightLeak({ hueShift: 210 })` cyan optical wash.
    * `bio` (Bauhaus Paper): `wipe` / `pushCut` / `clockWipe` crisp architectural cut.

### 2.3 Tactile Analog Surface & Atmospheric Depth (`@remotion/effects` + `@remotion/noise`)
* **The Anti-Slop Principle**: Flat CSS `#FAF9F6` or `#0B0E14` radial gradients look sterile because they lack micro-texture, optical bloom, and organic micro-motion.
* **Exact Gems**:
  * **Canvas Shader Textures (`@remotion/effects`)**: Wrapping a stage or `<Solid>` layer in `<HtmlInCanvas effects={[...]}>` adds 1-pass GPU post-processing:
    * `paper()` + subtle `vignette()` on `EditorialStage` (`psych`) and `BauhausStage` (`bio`) turns digital vector fills into tactile print stock.
    * `glow()` + subtle `noise()` on `DarkBoardStage` (`math`) gives real CRT/3b1b phosphor bloom around glowing cyan/amber curves instead of harsh CSS `textShadow`.
    * `roughenEdges()` / `contourLines()` / `halftone()` transform generic geometric shapes into printmaking / scientific diagram plates.
  * **Deterministic Procedural Drift (`@remotion/noise`)**: `noise2D('ddm', step, trial) * amp` produces smooth, organic Brownian drift in `DDMAccumulator`, subtle membrane undulation in `bio` cells, and gentle ambient dust in `ParticleStream` — 100% deterministic via Remotion's `random(seed)`.

### 2.4 Hand-Drawn Editorial Focus vs. Boxed Cards (`@remotion/rough-notation`)
* **The Anti-Slop Principle**: Stop putting every takeaway inside a white rounded card with a `4px` top border (`EditorialCard`). Instead, typeset directly on the warm paper canvas and use animated ink annotations to direct the eye.
* **Exact Gems**:
  * `<Highlight color="rgba(198, 139, 44, 0.25)" progress={p}>`, `<Circle color="#C85A3A" progress={p}>`, `<Underline>`, `<StrikeThrough>`, `<Bracket>` wrap inline Chinese text, numbers, or KaTeX equations with deterministic frame-driven ink strokes (`seed` locked for stability, or animated per-N-frames for boil).

### 2.5 Perceptual Scale, Critically-Damped Springs & Video-First Typography (`timing.md`, `video-layout.md`, `@remotion/layout-utils`, `@remotion/fonts`)
* **The Anti-Slop Principle**: `engine/src/lib/anim.ts` banned springs entirely to avoid "jelly bounce", missing Remotion's **critically damped spring** (`Easing.spring({ damping: 200 })`) which settles organically with **zero overshoot**.
* **Exact Gems**:
  * `output: 'perceptual-scale'` in `interpolate()` (`timing.md`): Compensates for human optical perception where linear `scale(0 -> 1)` rushes early and crawls late.
  * `Easing.bezier(0.16, 1, 0.3, 1)` + `Easing.spring({ damping: 200 })`: Official recommended timing pair for crisp editorial motion.
  * `video-layout.md` rule: *"You are designing a video, not a webpage. Build the frame around that one thing."* Recommends **84px main headline / 44px supporting text** at 1080p-wide (compared to our `Layouts.tsx` webpage-sized `34px` title / `19px` subtitle).
  * `@remotion/layout-utils` (`measureText`, `fitText`, `fillTextBox`) + `@remotion/fonts` / `@remotion/google-fonts`: Eliminates our brittle `ch.charCodeAt(0) > 255 ? 21 : 12.5` character-width guessing in `BauhausStage.tsx` and prevents silent system-font fallback on cloud/headless renders.

### 2.6 Kinetic Motion Blur (`@remotion/motion-blur`)
* `<TransitionSeries.Transition motionBlur={{ shutterAngle: 180, samples: 16 }}>` (`4.0.545+`) and `<HtmlInCanvasMotionBlur width={1920} height={1080} samples={8} shutterAngle={180}>` add genuine shutter-angle exposure blur to fast `whip` pans (`FocusLens`, `FollowPath`), eliminating 30fps strobing.

### 2.7 Tactile Audio Cues (`@remotion/sfx`)
* Replacing purely synthetic Python sine beeps in `sync_audio_and_mix.py` (`synth_sfx_samples`) with `@remotion/sfx` (`pageTurn`, `whoosh`, `whip`, `mouseClick`, `uiSwitch`, `shutterModern`, `ding` — all `-3dB` peak-normalized MIT WAVs) gives physical weight to `pageTurn` editorial cuts and `mouseClick` data reveals.

---

## 3. Integration Assessment for `study-video-studio`

* **Remotion Compatibility**: **Native** (we are already on Remotion `4.0.548` in `package-lock.json`; only `engine/package.json` needs bumping from `^4.0.220` to `^4.0.548` plus installing the chosen `@remotion/*` packages).

### 3.1 Exact Gap Analysis vs Current Studio

| Studio Layer | Current Implementation (`engine/src/` & `core/docs/`) | Gap vs Official Remotion (`4.0.548` + `skills`) | Target Pack Mapping |
|---|---|---|---|
| **Dependencies (`engine/package.json`)** | Only `remotion: ^4.0.220`, `katex`, `react`, `react-dom`. Zero `@remotion/*` visual/font/path packages. | Missing `@remotion/paths`, `@remotion/transitions`, `@remotion/rough-notation`, `@remotion/noise`, `@remotion/effects`, `@remotion/layout-utils`, `@remotion/fonts`, `@remotion/motion-blur`, `@remotion/sfx`. | All (`math`, `psych`, `bio`) |
| **Scene Transitions (`episodes/*/Episode.tsx`)** | Hard `if (sid === 'S01')` branching inside `<DarkBoardStage>` / `<EditorialStage>`. | No `<TransitionSeries>`, no `<TransitionSeries.Overlay>` (`lightLeak` / `filmBurn`), no transition `motionBlur`. | All (especially `psych` `bookFlip`/`pageTurn` & `math` `iris`/`lightLeak`) |
| **Layouts & Cards (`engine/src/layouts/Layouts.tsx` & `EditorialCard.tsx` & `FormulaBlock.tsx`)** | Heavy boxed cards (`borderRadius: 14`, `borderTop: 4px`, `boxShadow`, `surface` fills) + small web-like `StageHeader` (`34px` title / `19px` subtitle). | Violates `video-layout.md` scale; lacks frameless typographic compositions + `@remotion/rough-notation` ink highlights/circles/brackets. | `psych` (`EditorialCard`), `math` (`FormulaBlock`), `Layouts.tsx` (`CompareDual`) |
| **Path Engine (`engine/src/motion/path/bezier.ts`, `DrawPath.tsx`)** | Custom regex SVG parser (no `A/a`, `S/s`, `T/t`); `pathLength={1}` stroke draw; zero path morphing. | `@remotion/paths` gives `evolvePath`, `interpolatePaths` (morphing), `getPointAtLength`, `getTangentAtLength` with zero custom parser maintenance. | `math` (`DistributionPlot`, `CoordinatePlane`), `bio` (`PathwayMap`), `motion/path/` |
| **Curves & Scale (`engine/src/lib/anim.ts`, `motion/curves.ts`)** | Bans `spring`; lacks `perceptual-scale`; custom quintic curves only. | `Easing.spring({ damping: 200 })` (zero-overshoot!) + `interpolate(..., { output: 'perceptual-scale' })`. | `motion/curves.ts`, `lib/anim.ts` |
| **Stage Textures & Lighting (`DarkBoardStage`, `EditorialStage`, `BauhausStage`)** | Flat radial CSS gradient or uniform SVG grid; no grain, no bloom, no WebGL config in `remotion.config.ts`. | `@remotion/effects` (`paper()`, `glow()`, `vignette()`, `noise()`) + `Config.setChromiumOpenGlRenderer('angle')`. | `math` (`glow`), `psych`/`bio` (`paper` + `vignette`) |
| **Fonts & Text Measurement (`theme.ts`, `Callout45`)** | Unverified system font fallback strings; heuristic `charCodeAt > 255 ? 21 : 12.5` box width estimate. | `@remotion/fonts` / `@remotion/google-fonts` (`waitUntilDone`) + `@remotion/layout-utils` (`measureText`, `fitText`). | `theme.ts`, `BauhausStage.tsx` |
| **Cloud AI Bundle & Docs (`core/docs/`, `packs/*/docs/`, `build_cloud_bundle.py`)** | `05_创意美学与动画师指南.md` instructs cloud AI to use `EditorialCard` / `FormulaBlock` / `CompareDual` cards and bans `Math.random`. | Docs do not expose `interpolatePaths`, `<RoughNotation>`, `Easing.spring({damping:200})`, or `perceptual-scale`; `remotion-elements` & `HtmlInCanvas` are too heavy/risky for headless cloud sandboxes without GPU. | `core/docs/`, `packs/*/docs/`, `scripts/build_cloud_bundle.py` |

### 3.2 Evaluation Scorecard (1–5 Scale)

| Dimension | Score | Rationale |
|---|---|---|
| **Visual Impact** | **5 / 5** | Directly eliminates boxed AI-dashboard aesthetics via `interpolatePaths` morphing, `<Highlight>`/`<Circle>`/`<Bracket>` rough-notation ink marks, `paper()`/`glow()` analog textures, `perceptual-scale`, and `TransitionSeries.Overlay` light leaks. |
| **Integration Effort** | **4 / 5** | Pure React/TS upgrades (`@remotion/paths`, `rough-notation`, `noise`, `layout-utils`, `Easing.spring`) drop directly into existing `motion/`, `layouts/`, and `packs/` without rewriting `elasticTimeline.ts`. WebGL `effects` + `TransitionSeries` timing alignment need moderate care. |
| **Remotion Fit** | **5 / 5** | 100% first-party Remotion `4.0.548` ecosystem; built specifically for headless deterministic frame-by-frame rendering. |
| **Cloud-AI Friendliness** | **4 / 5** | High for declarative primitives (`@remotion/paths`, `@remotion/rough-notation`, `Easing.spring`, frameless `Layouts` props, `@remotion/noise`) once added to `package.json` + Gold Demos (`Math-Demo-E01` / `Psych-Demo-E01`). Lower for WebGL2/WebGPU `<HtmlInCanvas>` in GPU-less cloud containers. |

### 3.3 Honest Pitfalls & Guardrails
1. **`<TransitionSeries.Transition>` vs `elasticTimeline.ts` Audio Desync**: `<TransitionSeries.Transition>` overlaps scenes and **shortens** total duration (`sceneA + sceneB - transitionFrames`), which would desync `ChXX_mix_48k.wav` generated by `sync_audio_and_mix.py` (`cur_beat += final_beats`). **Mitigation**: Either use `<TransitionSeries.Overlay>` (zero duration change!), or build a `CrossfadeBridge` / subtract `transitionBeats` in both `resolveShots()` and `sync_audio_and_mix.py`.
2. **WebGL2/WebGPU in Cloud/Headless Containers**: `@remotion/effects`, `lightLeak()`, and `<HtmlInCanvasMotionBlur>` require Chromium ANGLE/WebGL (`Config.setChromiumOpenGlRenderer('angle')`). Headless cloud AI sandboxes without GPU drivers may fail or crawl when rendering WebGL shaders. **Mitigation**: Keep WebGL post-processing optional/graceful-fallback or local-rerender-only (`local_gsv_finalize.py`), while keeping SVG/CSS primitives (`@remotion/paths`, `@remotion/rough-notation`, `@remotion/noise`) universal.
3. **CJK Font Bundle Size**: `@remotion/google-fonts` loads fonts over network at render time (risky in offline/firewalled sandboxes) and full Chinese font files are 10–20MB. **Mitigation**: Use `@remotion/fonts` with subsetted local `.woff2` files or keep system CJK fallback + load Google Fonts only for Latin/Display/Mono (`JetBrains Mono`, `Space Grotesk`, `Newsreader`).
4. **Cloud Bundle Parity (`scripts/build_cloud_bundle.py`)**: `build_cloud_bundle.py` copies `engine/package.json` into the cloud `.zip`. If `package.json` stays at `^4.0.220` or omits new `@remotion/*` packages, cloud AI imports will fail `npx tsc --noEmit`. Also `validate_episode.py` checks `Math.random` and hardcoded `beat >= 10` — `@remotion/noise` (`noise2D('seed', x, y)`) and `Easing.spring` are 100% compliant and pass `validate_episode.py`.

---

## 4. Three Concrete Adoption Proposals

### Proposal 1 — Quick Win (1–2 Hours, Zero New Dependencies Required for Part A)
**Goal**: Break the "AI boxed card + stiff linear scale" look immediately using `4.0.548` core APIs already in `node_modules` + lightweight MIT packages (`@remotion/rough-notation`, `@remotion/paths`).
* **Exact Target Paths**:
  * `d:\agent\study-video-studio\engine\package.json` — Bump `"remotion"` and `"@remotion/cli"` from `"^4.0.220"` to `"^4.0.548"`; add `"@remotion/paths": "^4.0.548"`, `"@remotion/rough-notation": "^4.0.548"`, `"@remotion/noise": "^4.0.548"`.
  * `d:\agent\study-video-studio\engine\src\motion\curves.ts` — Add `springSettle` wrapper using `Easing.spring({ damping: 200 })` (zero-overshoot organic settle) and `perceptualScale()` helper using `interpolate(..., { output: 'perceptual-scale' })`.
  * `d:\agent\study-video-studio\engine\src\packs\psych\EditorialCard.tsx` & `d:\agent\study-video-studio\engine\src\packs\math\FormulaBlock.tsx` — Add an `appearance?: 'card' | 'editorial-bare' | 'blackboard-bare'` prop (defaulting smoothly toward frameless typography: removing `backgroundColor`, `borderRadius`, and `boxShadow`, keeping only a crisp hairline rule or left accent bar) and integrate `<Highlight>` / `<Circle>` / `<Bracket>` from `@remotion/rough-notation` on active metrics/keywords.
  * `d:\agent\study-video-studio\engine\src\layouts\Layouts.tsx` — Add `frameless?: boolean` on `CompareDual` (hairline center divider instead of two rounded shadow boxes) and bump `StageHeader` default `title` size (`34px` → `44–48px`) to align with `video-layout.md` hierarchy.

### Proposal 2 — Medium Upgrade (Half Day: Path Morphing, Organic Noise, Precision Text & Real SFX)
**Goal**: Upgrade our motion & chart primitives from static draw-ins to continuous mathematical/biological morphing and tactile audio-visual polish.
* **Exact Target Paths**:
  * `d:\agent\study-video-studio\engine\src\motion\path\bezier.ts` & `d:\agent\study-video-studio\engine\src\motion\path\DrawPath.tsx` — Replace custom regex path parsing with `@remotion/paths` (`evolvePath`, `getPointAtLength`, `getTangentAtLength`) and add a new `d:\agent\study-video-studio\engine\src\motion\path\MorphPath.tsx` component wrapping `interpolatePaths` (exported from `engine/src/motion/index.ts`).
  * `d:\agent\study-video-studio\engine\src\packs\math\DistributionPlot.tsx` & `d:\agent\study-video-studio\engine\src\packs\psych\DDMAccumulator.tsx` — Use `interpolatePaths` for continuous distribution shape morphing (e.g., Prior → Posterior, Gaussian → Student-t) and `noise2D` from `@remotion/noise` for deterministic neural/DDM drift jitter.
  * `d:\agent\study-video-studio\engine\src\stage\BauhausStage.tsx` (`Callout45`) & `d:\agent\study-video-studio\engine\src\theme.ts` — Replace `estCharW` heuristic in `Callout45` with `@remotion/layout-utils` (`measureText` / `fitText`), and load `JetBrains Mono` / `Newsreader` via `@remotion/google-fonts` (or bundled `@remotion/fonts`).
  * `d:\agent\study-video-studio\engine\scripts\sync_audio_and_mix.py` & `d:\agent\study-video-studio\engine\assets\sfx\` (new cached folder) — Cache MIT-licensed `@remotion/sfx` WAVs (`whoosh`, `whip`, `page-turn`, `mouse-click`, `switch`, `ding`) locally and map `sfx[].id` (`PAGE_TURN`, `WHOOSH`, `CLICK`, `CHIME`) in `sync_audio_and_mix.py` so local mixing upgrades from sine beeps to studio foley without runtime internet calls.

### Proposal 3 — Deep Integration (1–2 Days: Optical Scene Bridges, Shader Textures & Motion Blur Pipeline)
**Goal**: Bring cinematic optical compositing (`lightLeak`, `paper`/`glow` shaders, `<TransitionSeries.Overlay>`, shutter motion blur) into the local render pipeline without breaking cloud AI simplicity or audio sync.
* **Exact Target Paths**:
  * `d:\agent\study-video-studio\engine\remotion.config.ts` — Add `Config.setChromiumOpenGlRenderer('angle')` so WebGL2/WebGPU `@remotion/effects` and `<HtmlInCanvas>` work reliably in headless Chrome renders.
  * `d:\agent\study-video-studio\engine\src\stage\StagePostProcess.tsx` (new wrapper) + `DarkBoardStage.tsx` / `EditorialStage.tsx` / `BauhausStage.tsx` — Add optional `<HtmlInCanvas>` + `@remotion/effects` atmospheric pass (`paper()` + `vignette()` for `psych`/`bio`; subtle `glow()` + `noise()` for `math`), toggleable via stage prop (`enablePostFx = true` locally, safe fallback if WebGL unavailable).
  * `d:\agent\study-video-studio\engine\src\stage\ShotTransitionBridge.tsx` (new helper) & `d:\agent\study-video-studio\engine\src\motion\camera\FocusLens.tsx` — Implement duration-preserving optical shot bridges (using `lightLeak()` / `bookFlip`-style mask sweep over shot boundaries without altering `elasticTimeline.ts` beat math) and `<HtmlInCanvasMotionBlur samples={8} shutterAngle={180}>` wrapper option for high-speed `FocusLens` / `FollowPath` shots.
  * `d:\agent\study-video-studio\packs\math\docs\05_创意美学与动画师指南.md`, `d:\agent\study-video-studio\packs\psych\docs\05_创意美学与动画师指南.md`, and `d:\agent\study-video-studio\engine\src\episodes\Math-Demo-E01\Episode.tsx` / `Psych-Demo-E01/Episode.tsx` — Update Gold Demos and 1-page AI guides to showcase frameless editorial typography, `MorphPath`, and `<Highlight>`/`<Circle>` ink cues, then rebuild bundles via `scripts/build_cloud_bundle.py --all`.

---

## 5. Interactive HTML Demo Spec

To showcase the **Remotion Official Anti-AI-Slop Feel** (`interpolatePaths` continuous morphing + `@remotion/rough-notation` animated ink strokes + `Easing.spring({ damping: 200 })` / `perceptual-scale` + `TransitionSeries.Overlay` optical light-leak bridge + `paper()`/grain texture), our HTML demo builder can render a self-contained single-file interactive playground with the following specification:

### 5.1 Concept: **"Frameless Editorial & Continuous Morph Studio"** (Live Mode Switch: `Math Dark 3b1b` ↔ `Psych Editorial Paper`)
* **Canvas & Surface**:
  * Full-bleed `16:9` stage (`max-width: 1080px`, responsive SVG/Canvas) with a subtle procedural SVG `<feTurbulence>` / Canvas 2D paper grain overlay (`opacity: 0.045`) and **zero rounded-rectangle cards**.
  * Typography uses large video-first hierarchy (`clamp(28px, 3.6vw, 44px)` bold headline + monospace eyebrow + bare left-hairline equation/insight).
* **Core Synchronized Animation Sequence (Deterministic `t ∈ [0, 1]` driven by virtual 30fps frame scrubber + Play/Pause)**:
  1. **Scene 1 → Morph (`0.00–0.45`) — `interpolatePaths` + `perceptual-scale` + `spring(damping: 200)`**:
     * On a bare coordinate axis (no card box), a crisp SVG curve smoothly **morphs** from a narrow Gaussian bell curve (`σ = 1`) into a heavy-tailed Student-t distribution (`ν = 2.5`) by interpolating 64 control-point `(x, y)` pairs with critically-damped spring physics (`1 - (1 + ωt)e^{-ωt}`, zero overshoot).
     * Simultaneously, a highlighted parameter badge scales in via perceptual cubic compensation (`s(u) = (0.01)^{1 - u}` normalized so optical growth feels constant-velocity).
  2. **Annotation Beat (`0.42–0.65`) — `@remotion/rough-notation` Simulation**:
     * A hand-drawn SVG highlighter swipe (`stroke-dashoffset` with slight organic quadratic wobble) sweeps behind the key phrase `"Heavy-Tail Outlier Resistance"`, while an imperfect multi-pass ink ellipse circles the tail area (`stroke-dashoffset` animated over `0.18s`).
  3. **Optical Bridge (`0.65–0.85`) — `TransitionSeries.Overlay` (`lightLeak` + `bookFlip` / `iris`)**:
     * Toggleable bridge style:
       * In **Psych Editorial** mode: a warm paper wipe + golden-amber radial `lightLeak` screen-blend wash sweeps across the stage without collapsing layout flow.
       * In **Math 3b1b** mode: a soft cyan/violet optical `lightLeak` + radial bloom (`filter: blur` + `screen` blend) illuminates the axes into a phase-plane vector field.
* **Interactive Controls (Bottom HUD)**:
  * **Theme Toggle**: `Math (Dark 3b1b + Glow)` / `Psych (Warm Paper + Ink)`
  * **Card-Slop Comparison Toggle (`Before: Boxed Cards` vs `After: Remotion Official`)**: Lets the user flip instantly between heavy bordered shadow cards + hard cut vs. frameless typography + path morph + rough-notation + light-leak bridge!
  * **Frame Scrubber (`0 – 180f @ 30fps`) + Play/Pause + Speed (`0.5x` / `1x`)**: Proves deterministic frame-exact evaluation (`renderAtFrame(f)`).
* **Key Visual & Timing Recipe**:
  * Critically-damped spring approximation for JS/CSS: `springCrit(t) = clamp(1 - (1 + 10 * t) * Math.exp(-10 * t), 0, 1)` (models Remotion `damping: 200` zero-overshoot settle).
  * `Easing.bezier(0.16, 1, 0.3, 1)` cubic-bezier for path morphs & slide-ins.
  * Perceptual scale curve: `perceptualScale(u, min = 0.001) = Math.exp(Math.log(min) * (1 - u))` mapped cleanly to `[0.4, 1.0]`.
  * Procedural rough-notation ink path: generate a 2-loop elliptical arc with deterministic `sin(i * 1.7)` micro-perturbation (`±1.8px`) drawn via `strokeDasharray = totalLen`, `strokeDashoffset = totalLen * (1 - p)`.
