import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Database, HardDrive, Check, Copy, ExternalLink, ChevronDown,
  ShieldCheck, Zap, Globe, Server, KeyRound, FileCode2,
} from 'lucide-react';
import { cn } from '../utils/cn';
import { useAuth } from '../lib/auth';
import { BACKEND_STEPS, SUPABASE_SCHEMA, ENV_TEMPLATE, SUPABASE_URL } from '../lib/backend';
import { PanelSection } from './ui';

function CopyBtn({ text, label = 'Copy' }: { text: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      onClick={async () => {
        try { await navigator.clipboard.writeText(text); } catch {
          const ta = document.createElement('textarea');
          ta.value = text;
          document.body.appendChild(ta);
          ta.select();
          document.execCommand('copy');
          ta.remove();
        }
        setDone(true);
        setTimeout(() => setDone(false), 1600);
      }}
      className={cn(
        'flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11.5px] font-bold transition-all',
        done ? 'border-emerald-300/50 bg-emerald-400/15 text-emerald-200' : 'border-white/15 bg-white/5 text-white/70 hover:text-white'
      )}
    >
      {done ? <Check size={13} /> : <Copy size={13} />} {done ? 'Copied!' : label}
    </button>
  );
}

export function BackendPanel() {
  const { isCloud, backendMode } = useAuth();
  const [showSql, setShowSql] = useState(false);
  const [showEnv, setShowEnv] = useState(false);
  const [doneSteps, setDoneSteps] = useState<Record<number, boolean>>({});

  return (
    <>
      <PanelSection
        title="Backend status"
        right={
          <span className={cn(
            'flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-widest',
            isCloud ? 'border-cyan-300/40 bg-cyan-400/10 text-cyan-200' : 'border-amber-300/30 bg-amber-400/10 text-amber-200'
          )}>
            {isCloud ? <Database size={11} /> : <HardDrive size={11} />}
            {isCloud ? 'Cloud connected' : 'Local mode'}
          </span>
        }
      >
        {isCloud ? (
          <div className="rounded-xl border border-cyan-300/25 bg-cyan-400/[0.06] p-3">
            <div className="flex items-center gap-2 text-[13px] font-bold text-cyan-100">
              <span className="h-2 w-2 animate-pulse rounded-full bg-cyan-300" /> Supabase backend live
            </div>
            <p className="mt-1 font-mono2 break-all text-[11px] text-white/50">{SUPABASE_URL}</p>
            <p className="mt-1.5 text-[12px] leading-relaxed text-white/60">
              Auth, profiles and projects are syncing to Postgres with Row Level Security. Local copies are kept as offline backup.
            </p>
          </div>
        ) : (
          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
            <div className="flex items-center gap-2 text-[13px] font-bold">
              <HardDrive size={15} className="text-amber-300" /> Running offline-first
            </div>
            <p className="mt-1 text-[12px] leading-relaxed text-white/55">
              Accounts & projects are stored in this browser (localStorage). Follow the 5 steps below to connect a free cloud backend — the app switches automatically, no code changes.
            </p>
            <div className="mt-2.5 grid grid-cols-3 gap-1.5 text-center">
              {[
                { icon: <Zap size={13} />, t: '2 min setup' },
                { icon: <ShieldCheck size={13} />, t: 'Free tier' },
                { icon: <Globe size={13} />, t: 'Any device' },
              ].map((b) => (
                <div key={b.t} className="flex items-center justify-center gap-1.5 rounded-lg bg-white/5 py-1.5 text-[11px] font-semibold text-white/65">
                  <span className="text-violet-300">{b.icon}</span>{b.t}
                </div>
              ))}
            </div>
          </div>
        )}
        <div className="mt-2 font-mono2 text-[10.5px] text-white/35">mode: {backendMode} · keys: {isCloud ? 'detected' : 'not set'}</div>
      </PanelSection>

      <PanelSection title="Connect cloud backend · 5 steps" right={<span className="text-[11px] text-white/40">Supabase</span>}>
        <div className="space-y-2">
          {BACKEND_STEPS.map((s, i) => (
            <motion.div
              key={s.title}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className={cn(
                'flex gap-2.5 rounded-xl border p-3 transition-all',
                doneSteps[i] ? 'border-emerald-300/30 bg-emerald-400/[0.05]' : 'border-white/10 bg-white/[0.02]'
              )}
            >
              <button
                onClick={() => setDoneSteps((d) => ({ ...d, [i]: !d[i] }))}
                className={cn(
                  'flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-[12px] font-bold',
                  doneSteps[i] ? 'border-emerald-300 bg-emerald-400 text-black' : 'border-white/20 text-white/50 hover:border-white/40'
                )}
              >
                {doneSteps[i] ? <Check size={13} strokeWidth={3} /> : i + 1}
              </button>
              <div className="min-w-0 flex-1">
                <div className={cn('text-[12.5px] font-bold', doneSteps[i] && 'text-emerald-200 line-through opacity-70')}>{s.title}</div>
                <div className="mt-0.5 text-[11.5px] leading-relaxed text-white/50">{s.desc}</div>
                {s.action && (
                  <a href={s.action} target="_blank" rel="noreferrer" className="mt-1.5 inline-flex items-center gap-1 rounded-lg bg-white/10 px-2 py-1 text-[11px] font-bold text-white hover:bg-white/15">
                    {s.actionLabel} <ExternalLink size={11} />
                  </a>
                )}
              </div>
            </motion.div>
          ))}
        </div>

        {/* env template */}
        <button onClick={() => setShowEnv((v) => !v)} className="mt-2.5 flex w-full items-center justify-between rounded-xl border border-white/10 bg-black/30 px-3 py-2.5 text-[12.5px] font-bold hover:border-white/25">
          <span className="flex items-center gap-2"><FileCode2 size={14} className="text-cyan-300" /> .env template</span>
          <ChevronDown size={15} className={cn('transition-transform', showEnv && 'rotate-180')} />
        </button>
        {showEnv && (
          <div className="mt-2 overflow-hidden rounded-xl border border-white/10">
            <pre className="overflow-x-auto bg-black/60 p-3 font-mono2 text-[11px] leading-relaxed text-cyan-100/90">{ENV_TEMPLATE}</pre>
            <div className="flex items-center justify-between border-t border-white/10 bg-white/[0.03] px-3 py-2">
              <span className="text-[11px] text-white/40">project root → .env → restart</span>
              <CopyBtn text={ENV_TEMPLATE} />
            </div>
          </div>
        )}

        {/* SQL schema */}
        <button onClick={() => setShowSql((v) => !v)} className="mt-2 flex w-full items-center justify-between rounded-xl border border-white/10 bg-black/30 px-3 py-2.5 text-[12.5px] font-bold hover:border-white/25">
          <span className="flex items-center gap-2"><Server size={14} className="text-violet-300" /> SQL schema (profiles + projects + RLS)</span>
          <ChevronDown size={15} className={cn('transition-transform', showSql && 'rotate-180')} />
        </button>
        {showSql && (
          <div className="mt-2 overflow-hidden rounded-xl border border-white/10">
            <pre className="max-h-64 overflow-auto bg-black/60 p-3 font-mono2 text-[10.5px] leading-relaxed text-white/75">{SUPABASE_SCHEMA}</pre>
            <div className="flex items-center justify-between border-t border-white/10 bg-white/[0.03] px-3 py-2">
              <span className="text-[11px] text-white/40">Supabase → SQL Editor → paste → Run</span>
              <CopyBtn text={SUPABASE_SCHEMA} label="Copy SQL" />
            </div>
          </div>
        )}
      </PanelSection>

      <PanelSection title="How it works">
        <div className="space-y-2 text-[12px] leading-relaxed text-white/55">
          <div className="flex gap-2">
            <KeyRound size={14} className="mt-0.5 shrink-0 text-amber-300" />
            <p><b className="text-white/85">Zero-config switch.</b> <span className="font-mono2 text-[11px] text-cyan-200">src/lib/backend.ts</span> detects <span className="font-mono2 text-[11px]">VITE_SUPABASE_URL</span> at boot. Keys present → cloud auth + Postgres. Absent → local demo mode.</p>
          </div>
          <div className="flex gap-2">
            <ShieldCheck size={14} className="mt-0.5 shrink-0 text-emerald-300" />
            <p><b className="text-white/85">Secure by default.</b> Row Level Security means users can only read/write their own rows — even with the public anon key.</p>
          </div>
          <div className="flex gap-2">
            <Database size={14} className="mt-0.5 shrink-0 text-violet-300" />
            <p><b className="text-white/85">Offline-first.</b> Every cloud save also mirrors to localStorage, so projects open instantly and survive network drops.</p>
          </div>
        </div>
        <div className="mt-3">
          <a href="https://supabase.com/docs" target="_blank" rel="noreferrer" className="flex items-center justify-center gap-1.5 rounded-xl border border-white/12 bg-white/5 py-2 text-[12px] font-bold text-white/75 hover:text-white">
            Supabase docs <ExternalLink size={12} />
          </a>
        </div>
      </PanelSection>
    </>
  );
}
