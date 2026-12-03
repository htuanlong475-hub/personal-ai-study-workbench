# Research Report: `3b1b/manim` (ManimGL) & ManimCE for `study-video-studio`

> **Target Studio**: `d:\agent\study-video-studio\` (Remotion 4.0.220 + React 18.3 + KaTeX 0.16 + `elasticTimeline.ts` + local GPT-SoVITS)  
> **Primary Repo Inspected**: [`https://github.com/3b1b/manim`](https://github.com/3b1b/manim) (ManimGL, `master` branch)  
> **Comparison Repo**: [`https://github.com/ManimCommunity/manim`](https://github.com/ManimCommunity/manim) (Manim Community Edition, `main` branch)

---

## 1. Repo Fact Sheet

### 1.1 Repository & Tech Stack Metadata (Live-Verified)

| Attribute | `3b1b/manim` (ManimGL) | `ManimCommunity/manim` (ManimCE) |
|---|---|---|
| **URL** | `https://github.com/3b1b/manim` | `https://github.com/ManimCommunity/manim` |
| **Stars / Activity** | ~97,159 stars (pushed 2026-09-09) | ~43,201 stars (pushed 2026-11-30) |
| **License** | MIT (`SPDX: MIT`) | MIT (`SPDX: MIT`) |
| **PyPI Package / Version** | `manimgl` (`1.7.2` in `setup.cfg`) | `manim` |
| **Python Requirement** | `>= 3.10` (`setup.cfg`) | `>= 3.9` / `>= 3.10` (recent versions) |
| **CLI Entry Points** | `manimgl`, `manim-render` (`from manimlib import *`) | `manim` (`from manim import *`) |
| **Rendering Backend** | **WebGPU (`wgpu` + `rendercanvas` + `glfw`) + WGSL shaders** (`manimlib/shaders/*.wgsl`, `manimlib/renderer/gpu.py`) | **Cairo (CPU 2D default)** + optional OpenGL (`--renderer=opengl`) |
| **Core Dependencies (`setup.cfg` / `requirements.txt`)** | `wgpu`, `rendercanvas`, `glfw`, `numpy`, `scipy`, `sympy`, `skia-pathops`, `svgelements>=1.8.1`, `manimpango>=0.6.0`, `fontTools`, `trimesh`, `isosurfaces`, `Pillow`, `pydub`, `av`, `ipython>=8.18.0` | `pycairo`, `manimpango`, `numpy`, `scipy`, `Pillow`, `skia-pathops`, `svgelements`, `moderngl` (optional) |
| **External System Deps** | FFmpeg (piped raw RGBA via `SceneFileWriter`), LaTeX + `dvisvgm` (optional, required for `Tex`) | FFmpeg, Cairo/Pango, LaTeX + `dvisvgm` (required for `MathTex`/`Tex`) |

> **Important 2026 Architectural Finding**: `3b1b/manim` (`manimgl` v1.7.2) has migrated its GPU shader pipeline from `moderngl`/GLSL to **WebGPU (`wgpu` + `rendercanvas`) with `.wgsl` shaders** (`fill.wgsl`, `stroke.wgsl`, `surface.wgsl`, `textured_surface.wgsl`, `true_dot.wgsl`, `present.wgsl`). On Windows, this requires Python `>= 3.10` and a working GPU/display driver for `wgpu`/`glfw`, whereas ManimCE's default Cairo renderer renders purely on CPU without a GPU window.

---

### 1.2 ManimGL vs. ManimCE: Practical Windows & Workflow Comparison

| Dimension | ManimGL (`manimgl`) | ManimCE (`manim`) |
|---|---|---|
| **Design Philosophy** | Grant Sanderson's personal production engine; bleeding-edge shaders, rapid breaking changes, minimal docs. | Community-maintained, SemVer stability, exhaustive docs, cleaner Windows installation & error messages. |
| **Live Interactive Mode** | `self.embed()` drops into an IPython shell attached to the live `wgpu`/`glfw` window; hot-reloads mobjects & camera orbits interactively. | Static batch render by default (`manim -pql`); interactive preview only in experimental OpenGL mode. |
| **Camera Model** | `CameraFrame` is itself a `Mobject` (`self.frame`) with quaternion orientation (`reorient(theta, phi, gamma)`), `fovy`, and `.animate` support. | Requires subclassing `MovingCameraScene` (`self.camera.frame`) or `ThreeDScene` (`move_camera()`). |
| **Formula & Creation APIs** | `Tex` / `TexText`, `ShowCreation`, `Write`, `TransformMatchingTex` (alias for `TransformMatchingStrings`). | `MathTex` / `Tex`, `Create`, `Write`, `TransformMatchingTex`. |
| **Windows Installation Pain** | **High**: requires Python `>=3.10`, `wgpu`/Vulkan/DX12 drivers, `manimpango` wheels, FFmpeg, and MiKTeX/TeXLive (`dvisvgm`) for `Tex`. | **Medium**: `pip install manim` ships prebuilt Windows wheels more reliably and Cairo needs no GPU context; still needs FFmpeg + MiKTeX for LaTeX. |

---

### 1.3 Verified Inventory of Signature Math & Explainer Primitives (`manimlib/`)

#### Key Mobjects (`manimlib/mobject/`, `manimlib/camera/`)
- **`VMobject`** (`mobject/types/vectorized_mobject.py`): Represents all strokes/fills as sequences of quadratic Bézier curves (`a0, h, a1`). Exposes `insert_n_curves(n)` (uniform arc-length curve subdivision), `pointwise_become_partial(vmob, a, b)`, and `apply_function(..., make_smooth=True)`.
- **`StringMobject` & `Tex`** (`mobject/svg/string_mobject.py`, `tex_mobject.py`): Compiles LaTeX → DVI → SVG via `latex_to_svg`, calibrates unit scale against `"0"` (`font_size_for_unit_height: 144`), and decomposes formulas into selectable glyph/substring `VMobject`s supporting `t2c` (tex-to-color map) and `isolate`.
- **`Axes`, `NumberPlane`, `ComplexPlane`, `ThreeDAxes`** (`mobject/coordinate_systems.py`):
  - `NumberPlane` builds `background_lines` (`BLUE_D`, width `2`) and `faded_lines` (`faded_line_ratio=4`, width `1`, opacity `0.25`) directly on the stage without an enclosing box.
  - `prepare_for_nonlinear_transform(num_inserted_curves=50)` subdivides every line segment into 50 quadratic Bézier pieces so nonlinear / complex warps bend smoothly instead of staying straight segments.
- **`ValueTracker` / `ExponentialValueTracker` / `ComplexValueTracker`** (`mobject/value_tracker.py`): Invisible `Mobject` whose `self.value` interpolates smoothly during `self.play(tracker.animate.set_value(...))` and drives `always_redraw` / `add_updater` dependents (`mobject/mobject_update_utils.py`).
- **`VectorField`, `TimeVaryingVectorField`, `StreamLines`, `AnimatedStreamLines`** (`mobject/vector_field.py`): Computes RK/Euler ODE trajectories (`ode_solution_points`), color-mapped vector arrows, and flowing animated streamlines.
- **`ParametricSurface`, `TexturedSurface`, `ThreeDScene`** (`mobject/types/surface.py`, `three_dimensions.py`, `scene/scene.py`): True 3D depth-tested surfaces with `always_depth_test = True`, `set_flat_stroke(False)` (camera-facing perpendicular strokes), and WGSL surface lighting (`light_position`).
- **`CameraFrame`** (`camera/camera_frame.py`): Stores `orientation` (quaternion) and `fovy` (`45°`) as uniforms, exposing `get_view_matrix()` and `get_scale()` so panning, zooming, and 3D orbiting share the exact `Mobject.animate` interpolation pipeline.

#### Key Animations (`manimlib/animation/`)
- **`ShowCreation` / `Uncreate`** (`creation.py`): Subclasses `ShowPartial`, slicing every Bézier subpath from `(0, alpha)` via `pointwise_become_partial` with `lag_ratio=1.0`.
- **`DrawBorderThenFill` & `Write`** (`creation.py`): Two-phase calligraphic reveal (`double_smooth` for `DrawBorderThenFill`; `linear` with dynamic `lag_ratio = min(4.0 / (family_size + 1.0), 0.2)` for `Write`). Phase 1 (`alpha ∈ [0, 0.5]`): traces a crisp `stroke_width=2.0`, `fill_opacity=0` outline. Phase 2 (`alpha ∈ [0.5, 1.0]`): cross-interpolates from the outline style to the filled glyph (`submob.interpolate(outline, start, subalpha)`).
- **`TransformMatchingParts` / `TransformMatchingStrings` / `TransformMatchingTex`** (`transform_matching_parts.py`):
  1. Applies explicit `key_map` and `matched_keys` pairs first.
  2. Runs `difflib.SequenceMatcher` iteratively on `get_symbol_substrings()` to find longest matching LaTeX token runs and morphs them via `Transform` (preserving spatial continuity!).
  3. Matches remaining shapes with `has_same_shape_as`.
  4. Sends unmatched source glyphs via `FadeOutToPoint(..., target.get_center())` and introduces new target glyphs via `FadeInFromPoint(..., source.get_center())`.
- **`ApplyPointwiseFunction` / `ApplyMatrix` / `ApplyComplexFunction`** (`transform.py`): Deforms every Bézier anchor & handle across the plane continuously.
- **`Indicate` / `Flash` / `ShowPassingFlash` / `FlashAround` / `FlashUnder`** (`indication.py`): Non-intrusive attention cues (brief scale+amber pulse, radial burst rays, or traveling bright stroke segment along an existing path/underline) that never add persistent UI boxes.

---

## 2. Standout Anti-AI-Slop 3b1b Aesthetic Secrets

Why does 3Blue1Brown look unmistakably hand-crafted and mathematical while AI-generated dark-mode slides look like SaaS dashboards? Six concrete mechanisms from `3b1b/manim` explain the difference:

1. **Frameless Infinite Void (Zero Cards, Zero Rounded Rectangles)**
   - In `3b1b/manim`, the viewport (`1920×1080`, `FRAME_HEIGHT = 8.0`, `FRAME_WIDTH ≈ 14.22`) is an **unbounded blackboard** (`#000000` in most 3b1b videos, `#333333` in `default_config.yml`).
   - Equations, matrices, axes, and graphs float directly on the void. There are **no** `border-radius: 16px` containers, **no** `1.5px solid` borders, **no** `box-shadow` elevation cards, and **no** decorative corner brackets. Visual grouping comes from **alignment, scale contrast, and negative space**, not CSS boxes.

2. **`TransformMatchingTex` Continuity Over Slide Replacement**
   - In standard AI videos, step 1 → step 2 of a derivation fades out Card A and fades in Card B (or appends another stacked sub-card).
   - Manim's `TransformMatchingTex` keeps shared terms (`=`, `x_{s,t}`, `+`, `\sigma`) physically alive on screen—they **slide, scale, and re-parent** into their new positions while cancelled terms collapse toward the target center (`FadeOutToPoint`) and new terms emerge from the source (`FadeInFromPoint`). The viewer's eye never loses the algebraic thread.

3. **Calligraphic Stroke-Write Cadence (`Write` = Outline-Then-Fill)**
   - AI UIs reveal math via `opacity: 0→1` + `translateY(12px→0)` on a DOM block, which reads like a PowerPoint text box popping in.
   - `Write` (`DrawBorderThenFill`) traces the glyph's **vector contour** first at `stroke_width=2.0` (`[0, 0.5]`), with adjacent glyphs overlapping via `lag_ratio = min(4 / (N+1), 0.2)`, and then blooms the interior fill (`[0.5, 1.0]`). Even at 1.0–2.0 seconds, the eye perceives "chalk/pen writing," not "UI element mounting."

4. **`ValueTracker` + `always_redraw` Single-Source Coupling**
   - Instead of animating a dot, a tangent line, and a numeric label on three slightly mismatched curves or static snapshots, a single `ValueTracker` scalar $t$ drives all dependent geometry (`i2gp`, `get_tangent_line`, `DecimalNumber`, Riemann area) in lockstep every frame. Cause and effect feel physically welded together.

5. **Restrained 3b1b Color Semantics & Halo Legibility**
   - `default_config.yml` defines five-step tonal ladders (`BLUE_A..E`, `TEAL_A..E`, `GREEN_A..E`, `YELLOW_A..E`, `RED_A..E`, `PURPLE_A..E`) anchored around mid-luminance chalkboard hues (`BLUE_C #58C4DD`, `BLUE_D #29ABCA`, `YELLOW_D #F4D345`, `RED_C #FC6255`, `GREEN_C #83C167`, `GREY_A #DDDDDD`).
   - Labels placed over curves or gridlines rely on a dark background stroke halo (`background_stroke_color`, `stroke_width`) rather than pill badges (`borderRadius: 8`, `backgroundColor: rgba(...)`).

6. **`CameraFrame` Pan/Zoom Instead of Hard Shot Cuts**
   - Because `CameraFrame` is a first-class `Mobject`, 3b1b zooms in on a detail (`self.frame.animate.scale(0.5).move_to(term)`), pans right to reveal the geometric dual, and pulls back to show the full theorem—preserving spatial memory across 4–6 beats rather than hard-cutting between isolated layout templates.

---

## 3. Integration Assessment for `study-video-studio`

### 3.1 Exact Diff vs. Current `engine/src/packs/math/*` & `engine/src/layouts/Layouts.tsx`

Inspecting `d:\agent\study-video-studio\engine\src\packs\math\` and `Layouts.tsx` reveals why the current Math pack still reads as **"card-box AI-flavored"** despite having accurate math simulations and a great palette (`#0B0E14`, `#38BDF8`, `#FBBF24`, `#FB7185`, `#34D399`, `#A78BFA`):

| Current File | What Causes the "AI Card-Box" Feel (Observed in Source) | Authentic 3b1b Equivalent |
|---|---|---|
| `DarkBoardStage.tsx` | Full-screen static 60px/240px SVG grid + cyan corner view-finder brackets (`L108` badge + `L96-100` brackets) + `132px` bordered bottom bar (`borderTop: 1px solid ...`). | Pure deep blackboard gradient/void (`#070A0F`–`#0B0E14`); grid lives *inside* `NumberPlane` only when needed; zero HUD view-finder brackets; borderless feathered subtitle gradient. |
| `FormulaBlock.tsx` | **Triple-nested cards**: outer `surface` card (`borderRadius: 16`, `border: 1.5px`, `boxShadow`) → per-line rounded boxes (`borderRadius: 12`, `backgroundColor: rgba(255,255,255,0.025)`, `borderLeft: 3.5px`) → legend pill chips (`borderRadius: 8`, `border`). Reveals lines via `opacity` + `translateY(12px)`. | **Zero boxes**. TeX floats directly on the dark stage; focus shifts via opacity dimming (`1.0` vs `0.28`) + `FlashUnder` underline; derivations morph via `TransformMatchingTex`; symbols explain themselves with curved leader arrows/braces (`Brace`) instead of pill tags. |
| `CoordinatePlane.tsx` & `PhasePortrait.tsx` | Entire plot sits inside `<rect rx={16} fill={MATH_C.surface} stroke={MATH_C.border} strokeWidth={1.5} />`, looking like a chart widget embedded in a dashboard. `CoordinatePlane` has `transformMatrix` (linear only: `m00*x + m01*y`), no nonlinear subdivision. | Axes & `NumberPlane` gridlines fade naturally at edges (radial alpha mask) directly on the stage; supports **nonlinear grid warping** via subdivided polyline/Bézier sampling (`prepare_for_nonlinear_transform`), tangent lines, and area fills. |
| `DistributionPlot.tsx`, `EnergyLandscape.tsx`, `SignalSpectrum.tsx` | All three wrap their SVG inside `<rect rx={16} fill={MATH_C.surface} stroke={MATH_C.border} />`. | Frameless baseline axes directly on stage; `EnergyLandscape` ball + tangent/gradient vector driven by unified tracker. |
| `MatrixGrid.tsx` | Outer `backgroundColor: rgba(18,26,42,0.72), borderRadius: 12` + **every matrix entry is a rounded rectangle cell** (`borderRadius: 8`, `border: 1px solid`)! | Clean typographic grid with crisp `[ ]` brackets (`VMobject` paths) and soft glow/tint highlight on row/column vectors without individual cell boxes. |
| `Layouts.tsx` (`CompareDual`) | `renderCol` wraps both columns in `borderRadius: 14`, `border: 1.5px`, `borderTop: 4px`, `boxShadow`, and `borderRadius: 999` pill tags (`L283-325`). | Thin vertical hairline divider (`1px`, low opacity) or spatial split with clean typographic headers and zero card chrome. |
| `Math-Demo-E01/Episode.tsx` | Hard `if (sid === 'S01') ... if (sid === 'S02')` component unmounting between shots, even when shots share a `CoordinatePlane` or equation. | Persistent stage / `CameraFrame` pan-zoom transitions across `carryOver` shots (`useElasticTimeline` already has `carryOver?: boolean` on `ElasticShotSpec`!). |

### 3.2 Architecture Compatibility Pathways

1. **Pathway A — Pattern-Port to Remotion Math Pack (Recommended Primary Track)**
   - **How**: Recreate Manim's signature visual grammar directly in React + SVG + `useElasticTimeline` (`frameless` mode on `packs/math/*`, subdivided nonlinear `NumberPlane`, SVG/FLIP `TexMorph`, `DrawBorderThenFill`-style stroke-then-fill reveal via `DrawPath` / `MathJax` SVG paths, and a `CameraRig` wrapper).
   - **Remotion Fit**: **Native**. 100% deterministic from `useCurrentFrame()`, works seamlessly with headless Chrome rendering, `elasticTimeline.ts` beat stretching, and compact cloud-AI `.zip` bundles.
2. **Pathway B — Hybrid Manim-Clip-Inside-Remotion (`<OffthreadVideo>`)**
   - **How**: Reserve Python Manim (ManimCE Cairo or ManimGL `wgpu`) strictly for shots Remotion+SVG cannot easily do: 3D `ParametricSurface` rotations, dense `AnimatedStreamLines` ODE fields, or full `TransformMatchingTex` multi-line algebraic proofs—rendered to video and embedded in `Episode.tsx` via Remotion `<OffthreadVideo>`.
   - **Remotion Fit**: **Bridgeable** (requires rendering *after* GSV TTS audio sync so shot duration matches `beats * framesPerBeat`).
3. **Pathway C — Standalone Python Track**
   - **How**: Author entire episodes in Python Manim instead of Remotion.
   - **Remotion Fit**: **Incompatible / Poor** — abandons `elasticTimeline.ts`, Chinese subtitle/emphasis rendering, `validate_episode.py` TSX pipeline, and cloud-AI `.zip` bundle compatibility.

### 3.3 Assessment Scores (1–5 Scale)

| Criterion | Pathway A: Pattern-Port to Remotion | Pathway B: Hybrid Manim Clip in `<OffthreadVideo>` |
|---|---|---|
| **Visual Impact** | **4 / 5** (solves 85% of "AI card-box" feel immediately across all Math episodes) | **5 / 5** (unlocks true 3D surfaces, shaders, real LaTeX `TransformMatchingTex`) |
| **Integration Effort** | **4 / 5** (mostly CSS/SVG refactors + 2–3 new helper components, zero new runtime) | **2 / 5** (requires Python 3.10+ env, MiKTeX+`dvisvgm`, FFmpeg alpha/match pipeline) |
| **Remotion Fit** | **5 / 5** (pure deterministic React, works with `elasticTimeline` & `render_contact_sheet.py`) | **3 / 5** (must re-render Manim clips whenever `sync_audio_and_mix.py` alters shot `beats`) |
| **Cloud-AI Friendliness** | **5 / 5** (stays pure TSX + JSON inside `dist/` cloud `.zip`; zero external binaries) | **2 / 5** (cloud AI cannot execute/preview Manim locally without a sidecar runner) |

### 3.4 Honest Windows, LaTeX, and GSV-Sync Pitfalls

1. **Python Version Split on Host**: `VISUAL_CUSTOMIZATION_GUIDE.md` invokes `C:\Users\Mechrevo\AppData\Local\Programs\Python\Python39\python.exe` for studio scripts, whereas `manimgl` v1.7.2 **hard-requires `Python >= 3.10`** (`setup.cfg`). (Verified on host: `Python 3.12.16` is present at `C:\Users\Mechrevo\.local\bin\python.exe`, so a dedicated `.venv-manim` using Python 3.12 is mandatory if running Manim.)
2. **Missing LaTeX + `dvisvgm` Toolchain**: Verified on this Windows machine that `xelatex`, `pdflatex`, and `dvisvgm` are **not installed on PATH**. Manim's `Tex()` / `TransformMatchingTex()` cannot run without MiKTeX or TeX Live + `dvisvgm`, and mixing Chinese text inside Manim `Tex` requires `xelatex` + `ctex` configuration (otherwise CJK glyphs fail or drop).
3. **WebGPU (`wgpu`) Headless Caveat vs. ManimCE Cairo**: `3b1b/manim` uses `wgpu` + `glfw`, which requires a GPU adapter/windowing context and breaks easily in headless/RDP environments. For Pathway B sidecar rendering on Windows, **ManimCE (`pip install manim`, Cairo backend)** is far more reliable for unattended CLI renders.
4. **Transparent Video & Chromium Codecs**: `manimgl -t` defaults to `prores_ks` (`.mov`), which is huge and poorly supported directly in Chromium `<OffthreadVideo>` without transcoding to VP9 `.webm` (`-c:v libvpx-vp9 -pix_fmt yuva420p`). **Pragmatic workaround**: render Manim clips against the exact solid `#0B0E14` background (or radial-edge-feathered mask) as standard H.264 `.mp4`, eliminating alpha codec bugs entirely.
5. **GSV TTS Elastic Timing Coupling**: In `study-video-studio`, `sync_audio_and_mix.py` updates each shot's `beats` after local GPT-SoVITS synthesizes real audio. A pre-rendered Manim `.mp4` has fixed duration—if shot duration stretches from 8 beats (4.0s) to 11 beats (5.5s), the Manim clip must either be generated **post-TTS** using the exact `totalFrames` from `timeline.json`, or wrapped with a hold-last-frame / `playbackRate` adjustment in `<OffthreadVideo>`.

---

## 4. Three Concrete Adoption Proposals

### Proposal 1 (Quick Win): "De-Card & Frameless Void" Overhaul across `packs/math/*` & `Layouts.tsx`
- **Goal**: Immediately eliminate the "SaaS dashboard / AI card-box" aesthetic while preserving 100% backward compatibility with existing props and cloud `.zip` bundles.
- **Exact Target Paths**:
  - `d:\agent\study-video-studio\engine\src\packs\math\theme.ts` — Add `frameless` / `halo` / Manim-calibrated muted grid tokens (`#070A0F` void option, softer axis opacity `0.48`, dark stroke halo `#0B0E14`).
  - `d:\agent\study-video-studio\engine\src\packs\math\DarkBoardStage.tsx` — Remove corner view-finder brackets (`L96-100`), make `showGrid` default `false` (let `CoordinatePlane`/`PhasePortrait` own the coordinate grid), and replace the `borderTop` subtitle bar with a borderless bottom vignette fade.
  - `d:\agent\study-video-studio\engine\src\packs\math\FormulaBlock.tsx` — Add `frameless?: boolean` (default `true` in Math pack): strip outer `surface`/`border`/`boxShadow` card, strip per-line boxes, replace `borderRadius: 8` legend chips with inline color-dot typography, and switch inactive lines to `opacity: 0.28` focus dimming + animated cyan/amber underline (`FlashUnder` feel).
  - `d:\agent\study-video-studio\engine\src\packs\math\CoordinatePlane.tsx`, `PhasePortrait.tsx`, `DistributionPlot.tsx`, `EnergyLandscape.tsx`, `SignalSpectrum.tsx`, `MatrixGrid.tsx` — Remove the enclosing `<rect rx={16} fill={MATH_C.surface} stroke={MATH_C.border} />` panel frame and cell boxes (`MatrixGrid`); apply a radial-fade `<mask>` to gridlines so axes dissolve organically into the dark void.
  - `d:\agent\study-video-studio\engine\src\layouts\Layouts.tsx` — Add `frameless?: boolean` (or auto-frameless when `mode === 'dark'`) on `CompareDual` to replace the two bordered rounded cards with a subtle `1px` center hairline and typographic column headers.
  - `d:\agent\study-video-studio\packs\math\docs\05_创意美学与动画师指南.md` — Update Rule 1/3 to forbid card wrappers around formulas and plots.

### Proposal 2 (Medium Upgrade): Port Manim's 4 Signature Motion Primitives to Remotion
- **Goal**: Bring `TransformMatchingTex`, `DrawBorderThenFill`, `prepare_for_nonlinear_transform`, and `CameraFrame` natively into deterministic TSX without requiring Python or LaTeX at render time.
- **Exact Target Paths**:
  - `d:\agent\study-video-studio\engine\src\packs\math\TexMorph.tsx` *(new)* — Term-level equation morpher: accepts `steps: Array<{ id: string; terms: Array<{ key: string; latex: string; color?: string }> }>` and `stepProgress` (`0..N-1`). Uses deterministic layout/FLIP interpolation so shared `key` terms (`=`, `x_s`, `A_s`, `+`) glide smoothly to their new coordinates, outgoing terms shrink/fade toward target center (`FadeOutToPoint`), and incoming terms trace-then-fill (`DrawBorderThenFill` cadence via SVG/KaTeX clip).
  - `d:\agent\study-video-studio\engine\src\packs\math\CoordinatePlane.tsx` — Upgrade `transformMatrix` into `transformFn?: (x: number, y: number) => [number, number]` with `subdivisions = 40` per gridline (mirroring `NumberPlane.prepare_for_nonlinear_transform`) so nonlinear warps, conformal maps, and Jacobian deformations curve smoothly; add `tangentAt?: { x: number; curveId: string; color?: string }` and `areaUnder?: { curveId: string; from: number; to: number }` driven by a single `tracker` prop (`ValueTracker` pattern).
  - `d:\agent\study-video-studio\engine\src\motion\camera\CameraRig.tsx` *(new)* — Lightweight `CameraFrame` container for `DarkBoardStage` / `HeroStage` supporting deterministic `{ x, y, zoom, rotateDeg }` keyframes interpolated with Manim's `double_smooth` / `smooth` curves across `carryOver` shots.
  - `d:\agent\study-video-studio\engine\src\episodes\Math-Demo-E01\Episode.tsx` — Refactor S01–S02 into a continuous `CameraRig` + `TexMorph` + `ValueTracker`-coupled showcase so cloud AI mimics the frameless 3b1b look directly.

### Proposal 3 (Deep Integration): Hybrid ManimCE/ManimGL 3D & Shader Sidecar Pipeline
- **Goal**: Enable authentic 3D `ParametricSurface`, `AnimatedStreamLines`, and complex `TransformMatchingTex` shots inside Remotion `<OffthreadVideo>` for L3 episodes.
- **Exact Target Paths**:
  - `d:\agent\study-video-studio\scripts\render_manim_shots.py` *(new, run under Python 3.12 `.venv-manim`)* — Reads an episode's post-TTS `timeline.json`, extracts shots tagged with `manimScene`, injects exact `run_time = beats * (60 / bpm)` into a ManimCE (Cairo) or ManimGL (`wgpu`) template using `#0B0E14` background + `MATH_C` palette, renders MP4/VP9-alpha into `engine/public/manim/<EpId>/<shotId>.mp4`.
  - `d:\agent\study-video-studio\engine\src\packs\math\ManimShot.tsx` *(new)* — Wraps Remotion `<OffthreadVideo>` inside `DarkBoardStage` with deterministic `playbackRate` guard (handles minor post-TTS duration drift), edge-feathered vignette mask so the clip blends seamlessly into `#0B0E14`, and clean fallback preview card in Remotion Studio if the clip hasn't been rendered yet.
  - `d:\agent\study-video-studio\packs\math\docs\组件与版式速查.md` & `d:\agent\study-video-studio\scripts\build_cloud_bundle.py` — Document `ManimShot` and ensure `build_cloud_bundle.py` keeps cloud bundles self-contained (fallback to native TSX components when local Manim sidecar isn't invoked).

---

## 5. Interactive HTML Demo Spec (Zero-Card Frameless 3b1b Showcase)

A self-contained single-file HTML/SVG/CSS/JS demo (`<8 KB`, zero external libraries) that showcases the exact anti-AI-slop 3Blue1Brown feel for `study-video-studio`:

### 5.1 Stage & Aesthetic Constraints
- **Canvas**: Full-bleed `100vw × 100vh` (aspect-locked `16:9` stage) with radial void `#101726 → #070A0F`. **Strictly ZERO cards, ZERO rounded borders, ZERO drop-shadows, ZERO pill badges.**
- **Color Palette (Exact 3b1b / `MATH_C` Fusion)**:
  - Primary grid & variable `x`: `#29ABCA` / `#38BDF8`
  - Faded sub-grid: `#1C758A` at `opacity: 0.24`
  - Nonlinear warp / vector target: `#A78BFA`
  - `ValueTracker` glowing point & tangent slope: `#F4D345` / `#FBBF24`
  - Unhighlighted equation chalk: `#E2E8F0`
- **Typography**: `KaTeX_Main` / Georgia italic serif for math tokens; `JetBrains Mono` for live `ValueTracker` numeric readout with `paint-order: stroke; stroke: #070A0F; stroke-width: 6px` text halo (no background pill).

### 5.2 Three Synchronized Visual Elements on One Infinite Canvas
1. **Calligraphic Stroke-Then-Fill & `TransformMatchingTex` Equation (Top-Left Floating Space)**:
   - Custom SVG glyph paths (or crisp SVG `<text>` with dual stroke/fill layers) representing a 2-step transformation:
     - **State A ($u=0$)**: $f(x, y) = \color{#38BDF8}{x} + \color{#A78BFA}{\varepsilon \sin(y)}$
     - **State B ($u=1$)**: $J(x, y) = \begin{bmatrix} 1 & \color{#A78BFA}{\varepsilon \cos(y)} \\ \color{#FBBF24}{\varepsilon \cos(x)} & 1 \end{bmatrix}$
   - **Beat 1 (`0.0s–1.8s`, `Write` / `DrawBorderThenFill`)**: Glyph outlines trace first with `stroke-dashoffset` (`stroke: #38BDF8 / #E2E8F0`, `fill-opacity: 0`, `lag_ratio = 0.08`), then bloom into solid fill over the second half using Manim's `double_smooth` curve:
     $$s(t) = \begin{cases} \frac{1}{2}\text{smooth}(2t) & t < 0.5 \\ \frac{1}{2} + \frac{1}{2}\text{smooth}(2t - 1) & t \ge 0.5 \end{cases}, \quad \text{smooth}(x) = x^3(10 - 15x + 6x^2)$$
   - **Beat 2 (`2.0s–3.6s`, `TransformMatchingTex`)**: Shared tokens `(`, `x`, `,`, `y`, `)`, `=` physically translate/scale along smooth arcs to their new matrix positions; discarded `+` shrinks toward the new center (`FadeOutToPoint`); new matrix brackets `[` `]` trace onto the canvas with `DrawBorderThenFill`.
2. **Subdivided Nonlinear `NumberPlane` Grid Warp (Full-Canvas Background with Radial Edge Fade)**:
   - Grid covers `x ∈ [-6, 6]`, `y ∈ [-3.5, 3.5]` with major lines every `1.0` unit (`strokeWidth: 1.8`, `#29ABCA`, `opacity: 0.55`) and minor lines (`faded_line_ratio = 4`, `strokeWidth: 0.9`, `#1C758A`, `opacity: 0.22`), masked by a soft radial gradient (`<radialGradient>`) so lines fade smoothly into `#070A0F` with **no rectangular plot border**.
   - Each gridline is subdivided into **48 polyline segments** (`prepare_for_nonlinear_transform`), deformed in real time by warp parameter $\alpha \in [0, 1]$:
     $$(x', y') = \big(x + \alpha \cdot 0.45 \sin(1.2\,y),\; y + \alpha \cdot 0.45 \sin(1.2\,x)\big)$$
3. **Live `ValueTracker` Point + Coupled Tangent Vector & Curve**:
   - A parametric curve $y = 0.7 \sin(x)$ deforms alongside the grid.
   - A `ValueTracker` scalar $t \in [-3.2, 3.2]$ drives:
     - Glowing `#F4D345` dot (`r = 6`, concentric soft halo `r = 18` at `opacity: 0.22`) locked on the warped curve via $P(t) = \Phi_\alpha(t, 0.7\sin(t))$.
     - Real-time numerical derivative tangent vector $\vec{v} = \frac{P(t+\delta) - P(t-\delta)}{2\delta}$ rendered as a crisp `#FBBF24` arrow + floating dashed projection legs to the axes.
     - Floating numeric readout `t = 1.42  |  slope = 0.28` positioned dynamically beside the dot using dark halo stroke only.

### 5.3 Minimal Frameless Controls (Bottom-Right Whisper UI)
- Minimal hairline scrub bar + Play/Pause toggle + two ghost text links (`Reset` / `Warp α`) at `opacity: 0.55 → 1.0` on hover—so the user can either watch the automated 6.5-second choreography loop or drag the `ValueTracker` slider (`t` and `α`) live at 60fps to feel the `always_redraw` coupling firsthand.
