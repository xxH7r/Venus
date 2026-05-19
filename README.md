# PROJECT Y/O — V1 (Venus Renderer)

The visual cornerstone of the PROJECT Y/O studio site:
a real-time **point-cloud Venus de Milo** rendered with Three.js custom shaders.

This repo contains the V1 prototype. Production site (Next.js) will port the shader logic and treat this repo as canonical reference for the rendering pipeline.

---

## Status

- **Stage**: prototype (vanilla HTML + JS + Three.js, no build step)
- **Status**: stable. Visuals and shader are considered final.
- **Migration target**: Next.js 14 + Three.js (see `04_tech_recommendation.md` in studio brand docs)

---

## Project Intent

This is **not** a generic 3D viewer. It is the visual embodiment of the studio's `Yes/Or` brand philosophy:

- The Venus = the **decided form** (the Yes that survived)
- The point particles = **possibilities** (the Ors)
- The breathing motion = possibilities still drifting before they resolve into form

**Hard rule**: when migrating or modifying, never replace the shader with realistic marble or any opaque mesh material. The point-cloud IS the brand.

---

## File Structure

```
V1/
  ├── index.html              Page entry, loader overlay, museum label
  ├── style.css               Loader + label styles (museum-themed)
  ├── app.js                  Three.js scene setup, shader, model loader
  ├── venus.stl               High-poly STL of Venus de Milo
  ├── 最终品牌.svg             Wordmark "PROJECT Y/O"
  ├── 工作室logo图案-金属展示版.svg  Emblem mark (Y + chrome / + chrome O)
  └── js/
       ├── three.min.js       Three.js r128 (locked)
       ├── OrbitControls.js   Camera controls
       └── STLLoader.js       STL parsing
```

> **Note**: `index.html` and `style.css` currently frame the Venus as a museum exhibit (Carrara marble label etc.). This framing is **deprecated** — production reframes Venus as the studio's mark, NOT a museum item. Discard this copy when porting.

---

## How the Shader Works

Venus is rendered as `THREE.Points` (one particle per sampled vertex), not a solid mesh. Each particle has its own animated behavior driven by a custom GLSL shader.

### Vertex pipeline (per particle, per frame)

```glsl
1. Read static position, normal, random seed
2. Compute breathing phase:
     individualPhase = uTime * 0.5 + worldPos.y * 0.8
   (time component + spatial wave traveling up the body)

3. Compute breath intensity:
     breath = pow((sin(phase) + 1) * 0.5, 3)
   (non-linear curve: long calm valleys, sharp peaks)

4. Displace particle along surface normal:
     position += normal * (breath * 0.06)

5. Compute screen-space point size:
     gl_PointSize = 2.0 * (1 + breath * 0.5)   // base + breath scale
     gl_PointSize *= 10.0 / -viewSpaceZ        // depth-aware shrink
```

### Fragment pipeline (per pixel of each particle)

```glsl
1. Reject pixels outside unit circle (round particle shape)
2. Soft alpha falloff:
     alpha = pow(1 - dist, 2) * 0.4
   (very soft circular edges, low max opacity)

3. Color mix between base (industrial grey) and highlight (white):
     color = mix(#333538, #ffffff, breath * 0.5 + 0.5)
```

### Why this approach

- Point-cloud preserves silhouette legibility (you instantly recognize Venus) while disintegrating mass (resists "museum statue" reading)
- Per-particle breathing gives the form a slow organic life without an explicit animation timeline
- Spatial wave (the `worldPos.y` term) creates a "breath traveling upward" effect — anchors the form vertically

---

## Key Parameters (preserve when porting)

```yaml
sampling:
  every_nth_vertex: 5            # downsample STL vertices for perf

shader_uniforms:
  uColorBase: 0x333538           # 工业灰 industrial grey
  uColorHighlight: 0xffffff      # 纯白 pure white

breath_motion:
  time_speed: 0.5                # uTime * 0.5
  spatial_wave_freq: 0.8         # worldPos.y * 0.8
  intensity_curve: pow(_, 3)     # non-linear sharpening
  displacement_magnitude: 0.06   # along normal

particle_size:
  base: 2.0
  breath_multiplier: 0.5         # gl_PointSize *= (1 + breath * 0.5)
  depth_falloff: 10.0            # gl_PointSize *= (10 / -z)

alpha:
  curve: pow(1 - dist, 2)
  max_opacity: 0.4

scene:
  background: 0x000000
  fog: FogExp2(0x000000, 0.05)
  camera_fov: 40
  camera_distance_range: [3.0, 12.0]
  camera_initial_pos: [0, 3, 10]
  camera_target: [0, 0.1, 0]
  max_polar_angle: π/2 + 0.02    # block under-view

model_transform:
  rotate_x: -π/2                 # STL Z-up to Y-up
  scale: 4.15 / boundingBox.y    # normalize height

auto_rotate:
  enabled: true
  speed: 0.0012 rad/frame        # very slow

renderer:
  toneMapping: ACESFilmic
  exposure: 1.5
  pixelRatio: min(devicePixelRatio, 2)
  antialias: true
  shadowMap: false
```

---

## Migration Notes (V1 → Next.js production)

1. **Wrap in client component** — Three.js is browser-only. Use `'use client'` + dynamic import to avoid SSR.
2. **Code-split aggressively** — Three.js bundle is ~150KB gz. Lazy-load the Venus canvas behind a skeleton state. Do not block LCP.
3. **Keep the shader VERBATIM** — do not "modernize" or "optimize" the shader. The visual is final, and Three.js shader behavior across versions is fragile.
4. **Three.js version**: V1 uses r128. Production uses ≥ r163. Watch for breaking changes in `THREE.Points` particle behavior — particularly `gl_PointSize` clamping.
5. **STL loader**: in production, prefer `three/addons/loaders/STLLoader.js` (modern ESM import) over the loose script.
6. **Discard the loader UI** in `index.html` — production has its own loader pattern. Keep the percentage progress logic if useful.
7. **Discard the museum label** in `style.css` and `index.html` (the "卡拉拉白大理石" framing). Production uses the studio-mark label per `03_aligned_decisions.md`.
8. **OrbitControls**: V1 enables free orbit. Production may want to lock interaction (Hero is a stage, not a 3D viewer). Decide per section.
9. **Auto-rotate** at `0.0012 rad/frame` is intentional (very slow). Keep it on Hero; possibly pause on interaction.

---

## Brand Asset Reference

- **Wordmark** (`最终品牌.svg`): `PROJECT Y/O` — every letter solid black `#020202`, **only** `/` is chrome gradient. Never recolor Y or O.
- **Emblem** (`工作室logo图案-金属展示版.svg`): Y black + `/` chrome + O chrome. (Different from wordmark — O is chrome only in the emblem.)
- **Chrome gradient**: `linear-gradient(135deg, #E0E0E0 0%, #FFFFFF 30%, #A0A0A0 70%, #3A3A3A 100%)`

See studio brand knowledge base (`01_brand_core.md`, `02_visual_system.md`) for full color and typography rules.

---

## License

Internal studio project. Not licensed for external reuse.
