import { motion } from 'framer-motion';
import { cn } from '../utils/cn';

/**
 * PIXORA — official brand mark.
 * Concept: a camera aperture fused with a "cinematic drift" orbit ring (Option A).
 * The orbit dot sits at the drift angle to reference the signature animation.
 */
export function LogoMark({ size = 40, glow = true, animate = false }: { size?: number; glow?: boolean; animate?: boolean }) {
  const id = `pxg-${size}-${animate ? 'a' : 's'}`;
  const inner = (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-label="Pixora logo">
      <defs>
        <linearGradient id={`${id}-bg`} x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#8B5CF6" />
          <stop offset="0.55" stopColor="#D946EF" />
          <stop offset="1" stopColor="#22D3EE" />
        </linearGradient>
        <linearGradient id={`${id}-ring`} x1="8" y1="8" x2="40" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.95" />
          <stop offset="1" stopColor="#A5F3FC" stopOpacity="0.55" />
        </linearGradient>
        <radialGradient id={`${id}-core`} cx="0.5" cy="0.45" r="0.6">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset="1" stopColor="#E9D5FF" />
        </radialGradient>
      </defs>
      {/* tile */}
      <rect x="1.5" y="1.5" width="45" height="45" rx="13" fill={`url(#${id}-bg)`} />
      <rect x="1.5" y="1.5" width="45" height="45" rx="13" fill="black" fillOpacity="0.12" />
      {/* aperture blades */}
      <g stroke="white" strokeWidth="2.6" strokeLinecap="round" opacity="0.95">
        <path d="M24 11.5v7.2" />
        <path d="M24 29.3v7.2" />
        <path d="M13.2 17.7l6.2 3.6" />
        <path d="M28.6 26.7l6.2 3.6" />
        <path d="M13.2 30.3l6.2-3.6" />
        <path d="M28.6 21.3l6.2-3.6" />
      </g>
      {/* core */}
      <circle cx="24" cy="24" r="5.2" fill={`url(#${id}-core)`} />
      <circle cx="24" cy="24" r="5.2" stroke="white" strokeOpacity="0.6" strokeWidth="1" />
      {/* drift orbit ring (Option A reference) */}
      <ellipse cx="24" cy="24" rx="15.5" ry="9.5" stroke={`url(#${id}-ring)`} strokeWidth="1.8" strokeDasharray="70 26" strokeLinecap="round" transform="rotate(-24 24 24)" opacity="0.9" />
      <circle cx="37.2" cy="15.8" r="2.6" fill="#FEF08A" stroke="#fff" strokeWidth="1" />
    </svg>
  );

  if (!animate) {
    return (
      <div
        className={cn('relative shrink-0 overflow-hidden rounded-2xl', glow && 'shadow-[0_0_28px_rgba(168,85,247,0.55)]')}
        style={{ width: size, height: size }}
      >
        {inner}
      </div>
    );
  }
  return (
    <motion.div
      className={cn('relative shrink-0 overflow-hidden rounded-2xl', glow && 'shadow-[0_0_28px_rgba(168,85,247,0.55)]')}
      style={{ width: size, height: size }}
      animate={{ rotate: [0, 0, 8, 0] }}
      transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
    >
      {inner}
      <motion.div
        className="pointer-events-none absolute inset-0 bg-gradient-to-r from-transparent via-white/25 to-transparent"
        animate={{ x: ['-120%', '120%'] }}
        transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut', repeatDelay: 2 }}
      />
    </motion.div>
  );
}

export function LogoLockup({
  size = 40,
  compact = false,
  showBadge = true,
}: {
  size?: number;
  compact?: boolean;
  showBadge?: boolean;
}) {
  return (
    <div className="flex items-center gap-3">
      <LogoMark size={size} animate />
      <div>
        <div className="font-display flex items-center gap-2 text-lg font-bold leading-none tracking-tight">
          <span className="bg-gradient-to-r from-white via-violet-100 to-cyan-100 bg-clip-text text-transparent">
            Pixora
          </span>
          {showBadge && (
            <span className="rounded-full border border-emerald-300/30 bg-emerald-400/10 px-1.5 py-0.5 text-[8.5px] font-bold uppercase tracking-widest text-emerald-200">
              Final
            </span>
          )}
        </div>
        {!compact && (
          <div className="mt-1 text-[10px] font-semibold uppercase tracking-[0.22em] text-white/45">
            Cinematic Photo Studio
          </div>
        )}
      </div>
    </div>
  );
}

export const BRAND = {
  name: 'Pixora',
  full: 'Pixora — Cinematic Photo Studio',
  tagline: 'Forge any photo into a cinematic masterpiece.',
  version: 'Final v1.0 · Option A',
} as const;
