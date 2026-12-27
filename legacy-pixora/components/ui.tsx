import { motion } from 'framer-motion';
import { cn } from '../utils/cn';
import type { ReactNode } from 'react';

export function PanelSection({ title, right, children, className }: { title: string; right?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <div className={cn('rounded-2xl border border-white/10 bg-white/[0.03] p-4', className)}>
      <div className="mb-3 flex items-center justify-between">
        <h4 className="font-display text-[11px] font-bold uppercase tracking-[0.18em] text-white/55">{title}</h4>
        {right}
      </div>
      {children}
    </div>
  );
}

export function SliderRow({ label, value, min, max, step = 1, onChange, format }: {
  label: string; value: number; min: number; max: number; step?: number;
  onChange: (v: number) => void; format?: (v: number) => string;
}) {
  const pct = ((value - min) / (max - min)) * 100;
  return (
    <div className="group py-1.5">
      <div className="mb-1 flex items-center justify-between">
        <span className="text-[13px] font-medium text-white/75">{label}</span>
        <span className="font-mono2 rounded-md bg-white/10 px-1.5 py-0.5 text-[11px] text-white/80 tabular-nums border border-white/10">
          {format ? format(value) : value}
        </span>
      </div>
      <input
        type="range"
        className="forge-slider"
        style={{ ['--fill' as string]: `${pct}%` }}
        min={min} max={max} step={step} value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
      />
    </div>
  );
}

export function ChipButton({ active, onClick, children, className }: { active?: boolean; onClick?: () => void; children: ReactNode; className?: string }) {
  return (
    <motion.button
      whileTap={{ scale: 0.96 }}
      onClick={onClick}
      className={cn(
        'rounded-xl border px-3 py-2 text-[12.5px] font-medium transition-all',
        active
          ? 'border-violet-400/60 bg-violet-500/20 text-white shadow-[0_0_20px_rgba(139,92,246,0.35)]'
          : 'border-white/10 bg-white/[0.04] text-white/65 hover:border-white/25 hover:text-white',
        className
      )}
    >
      {children}
    </motion.button>
  );
}

export function IconBtn({ active, onClick, title, children, className }: { active?: boolean; onClick?: () => void; title?: string; children: ReactNode; className?: string }) {
  return (
    <motion.button
      whileTap={{ scale: 0.92 }}
      whileHover={{ y: -1 }}
      onClick={onClick}
      title={title}
      className={cn(
        'flex h-10 w-10 items-center justify-center rounded-xl border transition-all',
        active
          ? 'border-violet-400/60 bg-violet-500/25 text-white shadow-[0_0_18px_rgba(139,92,246,0.4)]'
          : 'border-white/10 bg-white/[0.04] text-white/60 hover:border-white/25 hover:text-white',
        className
      )}
    >
      {children}
    </motion.button>
  );
}

export function ToolRailButton({ icon, label, active, onClick, accent }: { icon: ReactNode; label: string; active?: boolean; onClick: () => void; accent?: boolean }) {
  return (
    <motion.button
      whileTap={{ scale: 0.92 }}
      onClick={onClick}
      className={cn(
        'group relative flex w-full flex-col items-center gap-1 rounded-2xl px-1 py-2.5 transition-all',
        active ? 'bg-gradient-to-b from-violet-500/30 to-fuchsia-500/15 text-white' : 'text-white/45 hover:bg-white/[0.06] hover:text-white'
      )}
    >
      {active && (
        <motion.span layoutId="rail-glow" className="absolute inset-0 rounded-2xl border border-violet-400/40 bg-violet-500/15 shadow-[0_0_24px_rgba(139,92,246,0.3)]" />
      )}
      <span className="relative z-10">{icon}</span>
      <span className="relative z-10 text-[9.5px] font-semibold uppercase tracking-wider">{label}</span>
      {accent && <span className="absolute right-1.5 top-1.5 z-10 h-1.5 w-1.5 rounded-full bg-cyan-300 shadow-[0_0_8px_#22d3ee]" />}
    </motion.button>
  );
}

export function StatBar({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div>
      <div className="mb-1 flex justify-between text-[11px]">
        <span className="text-white/55">{label}</span>
        <span className="font-mono2 text-white/85">{Math.round(value)}</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${Math.max(2, Math.min(100, value))}%` }}
          transition={{ type: 'spring', stiffness: 120, damping: 20 }}
          className="h-full rounded-full"
          style={{ background: color }}
        />
      </div>
    </div>
  );
}

export function EmptyHint({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-xl border border-dashed border-white/15 bg-white/[0.02] p-3 text-center text-[12px] text-white/45">
      {children}
    </div>
  );
}
