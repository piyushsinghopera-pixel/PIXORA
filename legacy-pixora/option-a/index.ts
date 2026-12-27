/**
 * PIXORA · Option A — Cinematic Drift (FINAL v1.0)
 * ------------------------------------------------
 * Public API. Import from this folder:
 *
 *   import { CinematicDrift, getDriftPreset } from './option-a';
 *
 * Zero dependencies except React (only for the component + hook).
 * The engine (cinematic-drift.ts) + presets work in vanilla JS too.
 */

export type { DriftConfig, DriftDirection, DriftPreset, DriftTransform } from './types';

export {
  DRIFT_DEFAULTS,
  clamp01,
  driftPhase,
  driftEase,
  getDriftTransform,
  applyDriftTransform,
  renderDriftFrame,
} from './cinematic-drift';

export { DRIFT_PRESETS, getDriftPreset } from './presets';

export { useCinematicDrift } from './useCinematicDrift';
export type { UseDriftOptions, UseDriftStatus } from './useCinematicDrift';

export { CinematicDrift, default } from './CinematicDrift';
export type { CinematicDriftProps } from './CinematicDrift';

export const OPTION_A_META = {
  id: 'option-a',
  name: 'Cinematic Drift',
  version: '1.0.0',
  status: 'final',
  files: [
    'package.json',
    'README.md',
    'index.ts',
    'types.ts',
    'cinematic-drift.ts',
    'presets.ts',
    'useCinematicDrift.ts',
    'CinematicDrift.tsx',
    'drift.css',
    'demo.html',
  ],
} as const;
