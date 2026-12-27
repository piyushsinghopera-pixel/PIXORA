import { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import JSZip from 'jszip';
import {
  X, FolderOpen, Copy, Check, Download, FolderDown,
  Play, Pause, FileCode2, Zap,
} from 'lucide-react';
import { cn } from '../utils/cn';
import { CinematicDrift, OPTION_A_META } from '../option-a';
import { SAMPLES } from '../lib/data';

import indexRaw from '../option-a/index.ts?raw';
import typesRaw from '../option-a/types.ts?raw';
import engineRaw from '../option-a/cinematic-drift.ts?raw';
import presetsRaw from '../option-a/presets.ts?raw';
import hookRaw from '../option-a/useCinematicDrift.ts?raw';
import compRaw from '../option-a/CinematicDrift.tsx?raw';
import cssRaw from '../option-a/drift.css?raw';
import demoRaw from '../option-a/demo.html?raw';
import readmeRaw from '../option-a/README.md?raw';
import pkgRaw from '../option-a/package.json?raw';

interface FolderFile {
  name: string;
  lang: string;
  desc: string;
  code: string;
}

const FILES: FolderFile[] = [
  { name: 'package.json', lang: 'json', desc: 'Portable package manifest', code: pkgRaw },
  { name: 'README.md', lang: 'md', desc: 'Guide — quick start + API', code: readmeRaw },
  { name: 'index.ts', lang: 'ts', desc: 'Public API barrel', code: indexRaw },
  { name: 'types.ts', lang: 'ts', desc: 'Config / Transform / Preset types', code: typesRaw },
  { name: 'cinematic-drift.ts', lang: 'ts', desc: 'Core engine — pure TS, zero deps', code: engineRaw },
  { name: 'presets.ts', lang: 'ts', desc: '5 curated camera moves', code: presetsRaw },
  { name: 'useCinematicDrift.ts', lang: 'ts', desc: 'React hook — load + rAF loop', code: hookRaw },
  { name: 'CinematicDrift.tsx', lang: 'tsx', desc: 'Drop-in React component', code: compRaw },
  { name: 'drift.css', lang: 'css', desc: 'Styles + pure-CSS fallback', code: cssRaw },
  { name: 'demo.html', lang: 'html', desc: 'Standalone demo — no build needed', code: demoRaw },
];

const LANG_COLORS: Record<string, string> = {
  ts: 'bg-cyan-400/15 text-cyan-200',
  tsx: 'bg-violet-400/15 text-violet-200',
  css: 'bg-pink-400/15 text-pink-200',
  html: 'bg-orange-400/15 text-orange-200',
  json: 'bg-amber-400/15 text-amber-200',
  md: 'bg-emerald-400/15 text-emerald-200',
};

function downloadBlob(name: string, content: string) {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

export function OptionAFolderModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [active, setActive] = useState('cinematic-drift.ts');
  const [copied, setCopied] = useState(false);
  const [zipping, setZipping] = useState(false);
  const [playing, setPlaying] = useState(true);

  const file = useMemo(() => FILES.find((f) => f.name === active) ?? FILES[4], [active]);
  const stats = useMemo(() => {
    const lines = FILES.reduce((n, f) => n + f.code.split('\n').length, 0);
    const bytes = FILES.reduce((n, f) => n + new Blob([f.code]).size, 0);
    return { files: FILES.length, lines, kb: (bytes / 1024).toFixed(1) };
  }, []);
  const lines = useMemo(() => file.code.split('\n'), [file]);

  const copyActive = async () => {
    try {
      await navigator.clipboard.writeText(file.code);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = file.code;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const downloadZip = async () => {
    setZipping(true);
    try {
      const zip = new JSZip();
      const folder = zip.folder('pixora-option-a');
      FILES.forEach((f) => folder?.file(f.name, f.code));
      const blob = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'pixora-option-a.zip';
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setZipping(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          className="fixed inset-0 z-[75] flex items-center justify-center bg-black/75 p-3 backdrop-blur-md md:p-6"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.95, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.96, y: 12 }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border border-white/15 bg-[#0d0d17] shadow-2xl"
          >
            {/* header */}
            <div className="flex items-center gap-3 border-b border-white/10 p-4 md:p-5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-500 shadow-lg">
                <FolderOpen size={22} className="text-black" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="font-display flex flex-wrap items-center gap-2 text-[17px] font-bold">
                  <span className="font-mono2 text-emerald-300">option-a/</span> Cinematic Drift
                  <span className="rounded-full bg-gradient-to-r from-emerald-400 to-teal-400 px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-widest text-black">
                    Final · v{OPTION_A_META.version}
                  </span>
                </div>
                <div className="mt-0.5 text-[12px] text-white/50">
                  {stats.files} files · {stats.lines} lines · {stats.kb} KB · zero app dependencies
                </div>
              </div>
              <button
                onClick={downloadZip}
                disabled={zipping}
                className="hidden items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-500 px-4 py-2.5 text-[13px] font-bold text-black shadow-lg hover:brightness-110 disabled:opacity-60 sm:flex"
              >
                {zipping ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-black/30 border-t-black" /> : <FolderDown size={15} />}
                {zipping ? 'Zipping…' : 'Download folder (.zip)'}
              </button>
              <button onClick={onClose} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/10 hover:bg-white/20">
                <X size={17} />
              </button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto p-4 md:p-5">
              {/* live preview — rendered by the actual folder component */}
              <div className="grid gap-3 md:grid-cols-[1.2fr_0.8fr]">
                <div className="overflow-hidden rounded-2xl border border-white/10">
                  <CinematicDrift
                    imageSrc={SAMPLES[0].url}
                    preset="final-a"
                    intensity={70}
                    playing={playing}
                    showBadge
                    resolution={900}
                  />
                </div>
                <div className="flex flex-col justify-between rounded-2xl border border-emerald-300/25 bg-emerald-400/[0.05] p-4">
                  <div>
                    <div className="flex items-center gap-1.5 text-[13px] font-bold text-emerald-200">
                      <Zap size={14} /> Live preview — straight from the folder
                    </div>
                    <p className="mt-1.5 text-[12.5px] leading-relaxed text-white/60">
                      This preview is rendered by <span className="font-mono2 text-[11.5px] text-white/85">CinematicDrift.tsx</span> from
                      the <span className="font-mono2 text-[11.5px] text-white/85">option-a/</span> folder itself —
                      proof the folder works standalone.
                    </p>
                    <div className="mt-3 space-y-1.5 font-mono2 text-[11px] text-white/50">
                      <div>import {'{ CinematicDrift }'} from './option-a';</div>
                      <div className="text-white/35">{'<CinematicDrift imageSrc="…" preset="final-a" />'}</div>
                    </div>
                  </div>
                  <div className="mt-3 flex gap-2">
                    <button onClick={() => setPlaying((p) => !p)} className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/5 py-2 text-[12.5px] font-bold hover:bg-white/10">
                      {playing ? <Pause size={14} /> : <Play size={14} />} {playing ? 'Pause' : 'Play'}
                    </button>
                    <button onClick={downloadZip} disabled={zipping} className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-500 py-2 text-[12.5px] font-bold text-black sm:hidden">
                      <FolderDown size={14} /> .zip
                    </button>
                  </div>
                </div>
              </div>

              {/* file explorer */}
              <div className="mt-3 grid gap-3 lg:grid-cols-[240px_1fr]">
                <div className="overflow-hidden rounded-2xl border border-white/10 bg-black/30">
                  <div className="border-b border-white/10 px-3 py-2 font-mono2 text-[11px] font-bold uppercase tracking-widest text-white/40">
                    pixora-option-a/
                  </div>
                  <div className="max-h-56 overflow-y-auto p-1.5 lg:max-h-[380px]">
                    {FILES.map((f) => (
                      <button
                        key={f.name}
                        onClick={() => setActive(f.name)}
                        className={cn(
                          'flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-left transition-all',
                          active === f.name ? 'bg-emerald-400/15 ring-1 ring-emerald-300/40' : 'hover:bg-white/[0.05]'
                        )}
                      >
                        <FileCode2 size={15} className={active === f.name ? 'text-emerald-300' : 'text-white/35'} />
                        <span className="min-w-0 flex-1">
                          <span className={cn('block truncate font-mono2 text-[12px]', active === f.name ? 'text-white' : 'text-white/70')}>{f.name}</span>
                          <span className="block truncate text-[10.5px] text-white/35">{f.desc}</span>
                        </span>
                        <span className={cn('rounded-md px-1.5 py-0.5 font-mono2 text-[9.5px] font-bold', LANG_COLORS[f.lang])}>{f.lang}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="overflow-hidden rounded-2xl border border-white/10 bg-black/50">
                  <div className="flex items-center justify-between border-b border-white/10 px-3 py-2">
                    <span className="truncate font-mono2 text-[12px] font-bold text-emerald-200">{file.name}</span>
                    <span className="flex items-center gap-1.5">
                      <button onClick={copyActive} className="flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2 py-1 text-[11px] font-bold text-white/70 hover:text-white">
                        {copied ? <Check size={12} className="text-emerald-300" /> : <Copy size={12} />} {copied ? 'Copied' : 'Copy'}
                      </button>
                      <button onClick={() => downloadBlob(file.name, file.code)} className="flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2 py-1 text-[11px] font-bold text-white/70 hover:text-white">
                        <Download size={12} /> File
                      </button>
                    </span>
                  </div>
                  <pre className="max-h-64 overflow-auto p-3 font-mono2 text-[11px] leading-[1.65] text-white/80 lg:max-h-[340px]">
                    {lines.map((line, i) => (
                      <div key={i} className="flex">
                        <span className="w-9 shrink-0 select-none pr-3 text-right text-white/20">{i + 1}</span>
                        <code className="whitespace-pre">{line || ' '}</code>
                      </div>
                    ))}
                  </pre>
                </div>
              </div>

              <p className="mt-3 text-center text-[11.5px] text-white/40">
                Copy the folder into any project — engine + presets work in vanilla JS, component + hook need React 18+.
                Open <span className="font-mono2 text-white/65">demo.html</span> with no build step.
              </p>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
