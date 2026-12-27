/**
 * PIXORA · Option A — Cinematic Drift engine (FINAL v1.0)
 * --------------------------------------------------------
 * Pure TypeScript, zero dependencies. Copy this folder anywhere.
 *
 * The finalized Option A look: cosine-eased zoom (0 → +18% → 0)
 * over an 8s loop with a slow diagonal pan. Same math powers
 * the Pixora studio canvas, the React component and demo.html.
 */

import type { DriftConfig, DriftTransform } from './types';

export const DRIFT_DEFAULTS: DriftConfig = {
  durationMs: 8000,
  maxZoom: 0.18,
  panX: 0.02,
  panY: 0.02,
  direction: 'diag-dr',
};

export function clamp01(v: number): number {
  return Math.min(1, Math.max(0, v));
}

/** Loop phase 0..1 for a given clock time. */
export function driftPhase(timeMs: number, durationMs: number = DRIFT_DEFAULTS.durationMs): number {
  const d = Math.max(500, durationMs);
  return (((timeMs % d) + d) % d) / d;
}

/** Cosine ease 0 → 1 → 0 across one loop. */
export function driftEase(phase: number): number {
  return 0.5 - 0.5 * Math.cos(phase * Math.PI * 2);
}

/**
 * Compute the camera transform for a single frame.
 * @param timeMs    clock in ms (use requestAnimationFrame timestamp)
 * @param imgW/imgH size of the drawn image area in px
 * @param intensity01 0..1 — scales zoom energy + pan amount
 * @param config    drift configuration (defaults = finalized Option A)
 */
export function getDriftTransform(
  timeMs: number,
  imgW: number,
  imgH: number,
  intensity01 = 0.7,
  config: DriftConfig = DRIFT_DEFAULTS,
): DriftTransform {
  const i = clamp01(intensity01);
  const t = (timeMs / config.durationMs) * Math.PI * 2;
  const e = 0.5 - 0.5 * Math.cos(t);
  const zoomEnergy = 0.4 + 0.6 * i;

  let scale = 1 + config.maxZoom * e * zoomEnergy;
  let x = 0;
  let y = 0;

  switch (config.direction) {
    case 'diag-dr':
      x = Math.sin(t * 0.7) * imgW * config.panX * i;
      y = Math.cos(t * 0.5) * imgH * config.panY * i;
      break;
    case 'diag-dl':
      x = -Math.sin(t * 0.7) * imgW * config.panX * i;
      y = Math.cos(t * 0.5) * imgH * config.panY * i;
      break;
    case 'zoom-in':
      break; // pure zoom, no pan
    case 'zoom-out':
      scale = 1 + config.maxZoom * (1 - e) * zoomEnergy;
      break;
    case 'pan-x':
      scale = 1 + config.maxZoom * 0.35 * zoomEnergy; // slight zoom so edges never show
      x = Math.sin(t) * imgW * config.panX * 1.6 * i;
      break;
    case 'pan-y':
      scale = 1 + config.maxZoom * 0.35 * zoomEnergy;
      y = Math.cos(t) * imgH * config.panY * 1.6 * i;
      break;
  }

  return { scale, x, y, progress: e };
}

/** Apply a drift transform to an already-centered context (translate → scale). */
export function applyDriftTransform(ctx: CanvasRenderingContext2D, tr: DriftTransform): void {
  ctx.translate(tr.x, tr.y);
  ctx.scale(tr.scale, tr.scale);
}

/**
 * Standalone frame renderer: cover-fit draw + drift in one call.
 * @param ctx canvas 2d context of a W×H canvas
 */
export function renderDriftFrame(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  W: number,
  H: number,
  timeMs: number,
  intensity01 = 0.7,
  config: DriftConfig = DRIFT_DEFAULTS,
): DriftTransform {
  const tr = getDriftTransform(timeMs, W, H, intensity01, config);
  const iw = img.naturalWidth;
  const ih = img.naturalHeight;
  const s = Math.max(W / iw, H / ih);
  const dw = iw * s;
  const dh = ih * s;
  ctx.save();
  ctx.clearRect(0, 0, W, H);
  ctx.translate(W / 2, H / 2);
  applyDriftTransform(ctx, tr);
  ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
  ctx.restore();
  return tr;
}
