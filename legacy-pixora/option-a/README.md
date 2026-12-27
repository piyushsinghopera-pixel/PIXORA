# Pixora · Option A — Cinematic Drift (FINAL v1.0)

Slow Ken Burns zoom + diagonal pan baked into `<canvas>`.
This folder is **fully self-contained** — copy it into any project.

## Folder contents (10 files)

| File | What it is |
|---|---|
| `package.json` | Portable package manifest (name, version, React peer dep) |
| `README.md` | This guide |
| `index.ts` | Public API — import everything from here |
| `types.ts` | `DriftConfig`, `DriftTransform`, `DriftPreset` types |
| `cinematic-drift.ts` | **Core engine** — pure TS, zero dependencies |
| `presets.ts` | 5 curated camera moves (`final-a` = the finalized look) |
| `useCinematicDrift.ts` | React hook — image load + canvas + rAF loop |
| `CinematicDrift.tsx` | Drop-in React component + loading / error states |
| `drift.css` | Component styles + pure-CSS fallback (no JS) |
| `demo.html` | Standalone demo — double-click, no build step |

## Quick start — 3 ways

### 1. React component (easiest)

```tsx
import { CinematicDrift } from './option-a';

<CinematicDrift
  imageSrc="/photo.jpg"
  preset="final-a"   // final-a · slow-reel · punchy-zoom · gentle-float · story-rise
  intensity={70}     // 0–100
  playing
  showBadge
/>
```

### 2. React hook (custom UI)

```tsx
import { useCinematicDrift } from './option-a';

const { canvasRef, status, progress } = useCinematicDrift({
  imageSrc, intensity: 70, playing: true,
});
return <canvas ref={canvasRef} />;
```

### 3. Vanilla JS (any site)

```ts
import { renderDriftFrame, DRIFT_DEFAULTS } from './option-a/cinematic-drift';

function frame(now: number) {
  renderDriftFrame(ctx, img, W, H, now, 0.7, DRIFT_DEFAULTS);
  requestAnimationFrame(frame);
}
```

Or open `demo.html` directly — it runs with no build step.

### 4. Pure CSS fallback (no canvas)

```html
<link rel="stylesheet" href="./option-a/drift.css" />
<div class="px-drift-css"><img src="photo.jpg" /></div>
```

## The finalized math (Option A)

- Cosine-eased zoom `0 → +18% → 0` over an **8s loop**
- Diagonal pan: `sin(t·0.7)` on X, `cos(t·0.5)` on Y
- Intensity scales zoom energy (`40% base + 60%`) and pan travel
- See `getDriftTransform()` in `cinematic-drift.ts`

## Config reference

```ts
interface DriftConfig {
  durationMs: number;  // loop length, default 8000
  maxZoom: number;     // peak zoom fraction, default 0.18
  panX: number;        // X travel as fraction of width, default 0.02
  panY: number;        // Y travel as fraction of height, default 0.02
  direction: 'diag-dr' | 'diag-dl' | 'zoom-in' | 'zoom-out' | 'pan-x' | 'pan-y';
}
```

## License

MIT — free for personal and commercial use. Credit appreciated.
