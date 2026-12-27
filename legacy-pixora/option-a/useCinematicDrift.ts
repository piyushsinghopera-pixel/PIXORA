/**
 * PIXORA · Option A — useCinematicDrift hook
 * Loads an image, sizes a canvas to its aspect ratio and runs the
 * Cinematic Drift rAF loop. Only dependency: React.
 */

import { useEffect, useRef, useState } from 'react';
import { DRIFT_DEFAULTS, driftPhase, renderDriftFrame } from './cinematic-drift';
import type { DriftConfig } from './types';

export type UseDriftStatus = 'idle' | 'loading' | 'ready' | 'error';

export interface UseDriftOptions {
  imageSrc: string | null;
  /** 0–100. Default 70. */
  intensity?: number;
  config?: Partial<DriftConfig>;
  playing?: boolean;
  /** Max canvas dimension in px. Default 1280. */
  resolution?: number;
}

export function useCinematicDrift({
  imageSrc,
  intensity = 70,
  config,
  playing = true,
  resolution = 1280,
}: UseDriftOptions) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [status, setStatus] = useState<UseDriftStatus>('idle');
  const [progress, setProgress] = useState(0);

  // live values readable inside the rAF loop without restarting it
  const liveRef = useRef({ intensity, playing, config: { ...DRIFT_DEFAULTS, ...config } });
  liveRef.current.intensity = intensity;
  liveRef.current.playing = playing;
  liveRef.current.config = { ...DRIFT_DEFAULTS, ...config };

  useEffect(() => {
    if (!imageSrc) {
      setStatus('idle');
      return;
    }
    let cancelled = false;
    let raf = 0;
    let frozen = 1200;
    let lastReport = -1;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    setStatus('loading');
    setProgress(0);

    img.onload = () => {
      if (cancelled) return;
      const canvas = canvasRef.current;
      const iw = img.naturalWidth;
      const ih = img.naturalHeight;
      if (!canvas || !iw || !ih) {
        setStatus('error');
        return;
      }
      const s = Math.min(1, resolution / Math.max(iw, ih));
      canvas.width = Math.max(2, Math.round(iw * s));
      canvas.height = Math.max(2, Math.round(ih * s));
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        setStatus('error');
        return;
      }
      setStatus('ready');
      const loop = (now: number) => {
        if (cancelled) return;
        const live = liveRef.current;
        if (live.playing) frozen = now;
        renderDriftFrame(ctx, img, canvas.width, canvas.height, frozen, live.intensity / 100, live.config);
        const ph = driftPhase(frozen, live.config.durationMs);
        if (Math.abs(ph - lastReport) > 0.02) {
          lastReport = ph;
          setProgress(ph);
        }
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
    };
    img.onerror = () => {
      if (!cancelled) setStatus('error');
    };
    img.src = imageSrc;
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
    };
  }, [imageSrc, resolution]);

  return { canvasRef, status, progress };
}
