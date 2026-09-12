/**
 * PIXORA · Option A — <CinematicDrift /> drop-in component
 *
 *   import { CinematicDrift } from './option-a';
 *   <CinematicDrift imageSrc="/photo.jpg" preset="final-a" intensity={70} />
 *
 * Only dependencies: React + ./drift.css (imported below).
 */

import { getDriftPreset } from './presets';
import { useCinematicDrift } from './useCinematicDrift';
import type { DriftConfig } from './types';
import './drift.css';

export interface CinematicDriftProps {
  imageSrc: string;
  /** Preset id from presets.ts. Default 'final-a'. */
  preset?: string;
  /** Overrides merged over the preset config. */
  config?: Partial<DriftConfig>;
  /** 0–100. Defaults to the preset's intensity. */
  intensity?: number;
  playing?: boolean;
  className?: string;
  canvasClassName?: string;
  showBadge?: boolean;
  resolution?: number;
}

export function CinematicDrift({
  imageSrc,
  preset: presetId = 'final-a',
  config,
  intensity,
  playing = true,
  className = '',
  canvasClassName = '',
  showBadge = false,
  resolution = 1280,
}: CinematicDriftProps) {
  const preset = getDriftPreset(presetId);
  const merged: DriftConfig = { ...preset.config, ...config };
  const { canvasRef, status } = useCinematicDrift({
    imageSrc,
    intensity: intensity ?? preset.intensity,
    config: merged,
    playing,
    resolution,
  });

  return (
    <div className={`px-drift-frame ${className}`}>
      <canvas ref={canvasRef} className={`px-drift-canvas ${canvasClassName}`} />
      {status === 'loading' && (
        <div className="px-drift-overlay">
          <span className="px-drift-spinner" />
          <span>Loading drift…</span>
        </div>
      )}
      {status === 'error' && (
        <div className="px-drift-overlay">
          <span>Could not load image.</span>
        </div>
      )}
      {showBadge && <span className="px-drift-badge">Cinematic Drift · Final A</span>}
    </div>
  );
}

export default CinematicDrift;
