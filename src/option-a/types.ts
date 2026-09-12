/**
 * PIXORA · Option A — Cinematic Drift (FINAL v1.0)
 * ------------------------------------------------
 * Shared types. This folder is fully self-contained:
 * zero app dependencies — copy it into any project.
 */

export type DriftDirection =
  | 'diag-dr' // diagonal drift, down-right (the finalized Option A look)
  | 'diag-dl' // diagonal drift, down-left
  | 'zoom-in' // pure push-in
  | 'zoom-out' // pure pull-back
  | 'pan-x' // horizontal glide
  | 'pan-y'; // vertical glide

export interface DriftConfig {
  /** Loop length in milliseconds. Default 8000. */
  durationMs: number;
  /** Peak zoom as a fraction, e.g. 0.18 = +18% scale. */
  maxZoom: number;
  /** Horizontal pan travel as a fraction of width. */
  panX: number;
  /** Vertical pan travel as a fraction of height. */
  panY: number;
  /** Camera move direction. */
  direction: DriftDirection;
}

export interface DriftTransform {
  scale: number;
  /** Pan offset in px (x). */
  x: number;
  /** Pan offset in px (y). */
  y: number;
  /** Eased loop progress 0 → 1 → 0. */
  progress: number;
}

export interface DriftPreset {
  id: string;
  name: string;
  tagline: string;
  config: DriftConfig;
  /** Suggested intensity 0–100. */
  intensity: number;
}
