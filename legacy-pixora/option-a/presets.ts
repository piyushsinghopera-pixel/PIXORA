/**
 * PIXORA · Option A — Cinematic Drift presets
 * 5 curated camera moves. `final-a` is the finalized Option A look.
 */

import type { DriftPreset } from './types';

export const DRIFT_PRESETS: DriftPreset[] = [
  {
    id: 'final-a',
    name: 'Final A · Signature',
    tagline: 'The finalized Option A look — 8s cinematic loop',
    config: { durationMs: 8000, maxZoom: 0.18, panX: 0.02, panY: 0.02, direction: 'diag-dr' },
    intensity: 70,
  },
  {
    id: 'slow-reel',
    name: 'Slow Reel',
    tagline: '12s barely-there move for ambient loops',
    config: { durationMs: 12000, maxZoom: 0.12, panX: 0.014, panY: 0.014, direction: 'diag-dl' },
    intensity: 60,
  },
  {
    id: 'punchy-zoom',
    name: 'Punchy Zoom',
    tagline: '5s push-in for hooks and intros',
    config: { durationMs: 5000, maxZoom: 0.28, panX: 0.01, panY: 0.01, direction: 'zoom-in' },
    intensity: 90,
  },
  {
    id: 'gentle-float',
    name: 'Gentle Float',
    tagline: 'Soft 10s vertical drift for portfolios',
    config: { durationMs: 10000, maxZoom: 0.07, panX: 0.012, panY: 0.016, direction: 'pan-y' },
    intensity: 50,
  },
  {
    id: 'story-rise',
    name: 'Story Rise',
    tagline: 'Upward glide tuned for 9:16 stories',
    config: { durationMs: 7000, maxZoom: 0.14, panX: 0.008, panY: 0.03, direction: 'pan-y' },
    intensity: 75,
  },
];

export function getDriftPreset(id?: string): DriftPreset {
  return DRIFT_PRESETS.find((p) => p.id === id) ?? DRIFT_PRESETS[0];
}
