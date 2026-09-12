import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X, Mail, Lock, User as UserIcon, Eye, EyeOff, Check, Sparkles,
  Cloud, Zap, History, LogOut, FolderOpen, Trash2, ChevronRight,
  BadgeCheck, Crown, Database, HardDrive,
} from 'lucide-react';
import { cn } from '../utils/cn';
import { useAuth, AVATARS, initials, passwordStrength, isValidEmail } from '../lib/auth';
import { LogoMark } from './Logo';
import type { SavedProject } from '../lib/projects';

export function Avatar({ name, avatar, size = 36 }: { name: string; avatar: number; size?: number }) {
  const g = AVATARS[avatar] ?? AVATARS[0];
  return (
    <div
      className="flex shrink-0 items-center justify-center rounded-full font-display font-bold text-white shadow-lg ring-2 ring-white/20"
      style={{ width: size, height: size, background: g.css, fontSize: size * 0.36 }}
    >
      {initials(name || 'PX')}
    </div>
  );
}

export function BackendBadge({ className }: { className?: string }) {
  const { isCloud } = useAuth();
  return (
    <span
      title={isCloud ? 'Connected to Supabase cloud backend' : 'Local mode — add Supabase keys to go cloud'}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-widest',
        isCloud
          ? 'border-cyan-300/40 bg-cyan-400/10 text-cyan-200'
          : 'border-white/15 bg-white/5 text-white/55',
        className
      )}
    >
      {isCloud ? <Database size={11} /> : <HardDrive size={11} />}
      {isCloud ? 'Cloud' : 'Local'}
      <span className={cn('h-1.5 w-1.5 rounded-full', isCloud ? 'animate-pulse bg-cyan-300' : 'bg-white/30')} />
    </span>
  );
}

// ---------------- Auth Modal ----------------
export function AuthModal({ open, mode, onMode, onClose, onSuccess }: {
  open: boolean;
  mode: 'signup' | 'login';
  onMode: (m: 'signup' | 'login') => void;
  onClose: () => void;
  onSuccess: (isSignup: boolean) => void;
}) {
  const { signup, login, signInWithGoogle } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [avatar, setAvatar] = useState(0);
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const pw = passwordStrength(password);
  const canSubmit = mode === 'login'
    ? isValidEmail(email) && password.length >= 1 && !busy
    : name.trim().length >= 2 && isValidEmail(email) && password.length >= 6 && !busy;

  const submit = async () => {
    if (!canSubmit) return;
    setBusy(true);
    setError('');
    try {
      const res = mode === 'signup' ? await signup(name, email, password, avatar) : await login(email, password);
      setBusy(false);
      if (!res.ok) { setError(res.error || 'Something went wrong.'); return; }
      const wasSignup = mode === 'signup';
      const notice = res.error;
      setName(''); setEmail(''); setPassword(''); setAvatar(0); setError('');
      onSuccess(wasSignup);
      if (notice) setTimeout(() => setError(''), 0);
    } catch (e) {
      setBusy(false);
      setError('Connection failed. Check your network and try again.');
    }
  };

  const demoFill = () => {
    setError('');
    if (mode === 'signup') {
      setName('Demo Artist');
      setEmail(`artist${Math.floor(Math.random() * 9000) + 1000}@pixora.studio`);
      setPassword('demo1234');
      setAvatar(Math.floor(Math.random() * AVATARS.length));
    } else {
      setEmail('demo@pixora.studio');
      setPassword('demo1234');
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.94, y: 20, opacity: 0 }} animate={{ scale: 1, y: 0, opacity: 1 }} exit={{ scale: 0.96, y: 12, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 320, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            className="grid max-h-[92vh] w-full max-w-[860px] overflow-hidden overflow-y-auto rounded-3xl border border-white/15 bg-[#0e0e18] shadow-2xl md:grid-cols-[0.9fr_1.1fr]"
          >
            {/* left pitch */}
            <div className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-violet-600 via-fuchsia-600 to-indigo-700 p-7 md:flex">
              <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-white/15 blur-2xl" />
              <div className="absolute -bottom-20 -left-10 h-64 w-64 rounded-full bg-cyan-300/20 blur-2xl" />
              <div className="relative">
                <div className="flex items-center gap-2.5">
                  <LogoMark size={40} glow={false} />
                  <div>
                    <div className="font-display text-lg font-bold leading-none text-white">Pixora</div>
                    <div className="mt-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-white/70">Cinematic Photo Studio</div>
                  </div>
                </div>
                <h2 className="font-display mt-8 text-3xl font-bold leading-tight text-white">
                  Your edits,<br />saved forever.
                </h2>
                <p className="mt-3 text-[13.5px] leading-relaxed text-white/80">
                  Free account unlocks cloud-style projects, export history and your personal grade library.
                </p>
              </div>
              <div className="relative mt-8 space-y-3">
                {[
                  { icon: <Cloud size={16} />, t: 'Save & resume projects', d: 'Never lose a grade — pick up on any device session.' },
                  { icon: <Zap size={16} />, t: 'Faster exports', d: 'Members get priority render queue + 4K-ready canvas.' },
                  { icon: <History size={16} />, t: 'Version history', d: 'Every save keeps a thumbnail snapshot.' },
                ].map((b) => (
                  <div key={b.t} className="flex gap-3 rounded-2xl border border-white/20 bg-white/10 p-3 backdrop-blur">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/20 text-white">{b.icon}</span>
                    <div>
                      <div className="text-[13px] font-bold text-white">{b.t}</div>
                      <div className="text-[12px] text-white/70">{b.d}</div>
                    </div>
                  </div>
                ))}
                <div className="flex items-center gap-1.5 pt-1 text-[11.5px] text-white/70">
                  <Sparkles size={13} /> 100% free · No credit card · 20 second signup
                </div>
              </div>
            </div>

            {/* right form */}
            <div className="relative p-6 md:p-8">
              <button onClick={onClose} className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white/70 hover:bg-white/20 hover:text-white"><X size={16} /></button>

              <div className="flex rounded-2xl border border-white/10 bg-black/40 p-1">
                {(['signup', 'login'] as const).map((m) => (
                  <button
                    key={m}
                    onClick={() => { onMode(m); setError(''); }}
                    className={cn(
                      'relative flex-1 rounded-xl py-2.5 text-[13.5px] font-bold transition-all',
                      mode === m ? 'text-white' : 'text-white/45 hover:text-white/80'
                    )}
                  >
                    {mode === m && (
                      <motion.span layoutId="auth-tab" className="absolute inset-0 rounded-xl bg-gradient-to-r from-violet-500 to-fuchsia-500 shadow-[0_0_20px_rgba(139,92,246,0.5)]" />
                    )}
                    <span className="relative z-10">{m === 'signup' ? 'Sign up free' : 'Log in'}</span>
                  </button>
                ))}
              </div>

              <div className="mt-5">
                <h3 className="font-display text-xl font-bold">
                  {mode === 'signup' ? 'Create your studio account' : 'Welcome back, artist'}
                </h3>
                <p className="mt-1 text-[13px] text-white/50">
                  {mode === 'signup' ? 'Start saving projects and building your look library.' : 'Pick up right where you left off.'}
                </p>
              </div>

              <div className="mt-5 space-y-3">
                {mode === 'signup' && (
                  <>
                    <label className="block">
                      <span className="mb-1.5 flex items-center gap-1.5 text-[12px] font-semibold text-white/60"><UserIcon size={13} /> Display name</span>
                      <input
                        value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Nova Edits"
                        onKeyDown={(e) => e.key === 'Enter' && submit()}
                        className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-[14px] outline-none placeholder:text-white/25 focus:border-violet-400 focus:ring-2 focus:ring-violet-500/30"
                      />
                    </label>
                    <div>
                      <span className="mb-1.5 block text-[12px] font-semibold text-white/60">Pick your avatar color</span>
                      <div className="flex flex-wrap gap-2">
                        {AVATARS.map((a) => (
                          <button
                            key={a.id}
                            onClick={() => setAvatar(a.id)}
                            title={a.name}
                            className={cn(
                              'flex h-10 w-10 items-center justify-center rounded-full text-[12px] font-bold text-white transition-all',
                              avatar === a.id ? 'scale-110 ring-2 ring-white ring-offset-2 ring-offset-[#0e0e18]' : 'opacity-70 hover:opacity-100 hover:scale-105'
                            )}
                            style={{ background: a.css }}
                          >
                            {initials(name || 'PF')}
                          </button>
                        ))}
                      </div>
                    </div>
                  </>
                )}

                <label className="block">
                  <span className="mb-1.5 flex items-center gap-1.5 text-[12px] font-semibold text-white/60"><Mail size={13} /> Email</span>
                  <input
                    value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@studio.com" inputMode="email"
                    onKeyDown={(e) => e.key === 'Enter' && submit()}
                    className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-[14px] outline-none placeholder:text-white/25 focus:border-violet-400 focus:ring-2 focus:ring-violet-500/30"
                  />
                </label>

                <label className="block">
                  <span className="mb-1.5 flex items-center justify-between text-[12px] font-semibold text-white/60">
                    <span className="flex items-center gap-1.5"><Lock size={13} /> Password</span>
                    {mode === 'signup' && password.length > 0 && (
                      <span className="text-[11px] font-bold" style={{ color: pw.color }}>{pw.label}</span>
                    )}
                  </span>
                  <div className="relative">
                    <input
                      value={password} onChange={(e) => setPassword(e.target.value)} placeholder={mode === 'signup' ? 'Min 6 characters' : 'Your password'}
                      type={showPw ? 'text' : 'password'}
                      onKeyDown={(e) => e.key === 'Enter' && submit()}
                      className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 pr-11 text-[14px] outline-none placeholder:text-white/25 focus:border-violet-400 focus:ring-2 focus:ring-violet-500/30"
                    />
                    <button onClick={() => setShowPw((s) => !s)} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-white/40 hover:text-white">
                      {showPw ? <EyeOff size={17} /> : <Eye size={17} />}
                    </button>
                  </div>
                  {mode === 'signup' && password.length > 0 && (
                    <div className="mt-2 flex gap-1">
                      {[0, 1, 2, 3, 4].map((i) => (
                        <div key={i} className="h-1 flex-1 rounded-full bg-white/10">
                          <div className="h-full rounded-full transition-all" style={{ width: i < pw.score ? '100%' : '0%', background: pw.color }} />
                        </div>
                      ))}
                    </div>
                  )}
                </label>

                <AnimatePresence>
                  {error && (
                    <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="rounded-xl border border-red-400/40 bg-red-500/10 px-3.5 py-2.5 text-[12.5px] font-medium text-red-200">
                      {error}
                    </motion.div>
                  )}
                </AnimatePresence>

                <motion.button
                  whileTap={{ scale: 0.98 }}
                  onClick={submit}
                  disabled={!canSubmit}
                  className={cn(
                    'flex w-full items-center justify-center gap-2 rounded-xl py-3 text-[14px] font-bold transition-all',
                    canSubmit
                      ? 'bg-gradient-to-r from-violet-500 to-fuchsia-500 text-white shadow-[0_0_28px_rgba(139,92,246,0.5)] hover:brightness-110'
                      : 'cursor-not-allowed bg-white/10 text-white/35'
                  )}
                >
                  {busy ? (
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                  ) : mode === 'signup' ? (
                    <>Create free account <ChevronRight size={16} /></>
                  ) : (
                    <>Log in to studio <ChevronRight size={16} /></>
                  )}
                </motion.button>

                <div className="flex items-center gap-2">
                  <div className="h-px flex-1 bg-white/10" />
                  <span className="text-[11px] text-white/35">or</span>
                  <div className="h-px flex-1 bg-white/10" />
                </div>

                <button onClick={demoFill} className="w-full rounded-xl border border-dashed border-white/20 bg-white/[0.03] py-2.5 text-[12.5px] font-semibold text-white/60 hover:border-violet-400/50 hover:text-white">
                  {mode === 'signup' ? 'Autofill a demo account' : 'Use demo credentials'}
                </button>

                <motion.button
                  whileTap={{ scale: 0.98 }}
                  onClick={async () => {
                    setBusy(true);
                    setError('');
                    try {
                      const res = await signInWithGoogle();
                      if (!res.ok) {
                        setError(res.error || 'Failed to sign in with Google.');
                      }
                    } catch (e) {
                      setError('An error occurred. Please try again.');
                    } finally {
                      setBusy(false);
                    }
                  }}
                  disabled={busy}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/12 bg-white/[0.04] py-2.5 text-[12.5px] font-semibold text-white/70 hover:bg-white/[0.08] hover:text-white disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {busy ? (
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                  ) : (
                    <>
                      <svg width={15} height={15} viewBox="0 0 24 24"><path fill="#4285F4" d="M23.5 12.3c0-.9-.1-1.5-.3-2.3H12v4.1h6.5c-.1 1.1-.8 2.7-2.4 3.8l-.1.1 3.4 2.7.3.1c2.1-2 3.3-4.9 3.3-8.5z" /><path fill="#34A853" d="M12 24c3.2 0 6-1.1 7.9-2.9l-3.8-2.9c-1 .7-2.4 1.2-4.1 1.2-3.2 0-5.9-2.1-6.8-5.1l-.1.1-3.5 2.7v.1C3.6 21.3 7.5 24 12 24z" /><path fill="#FBBC05" d="M5.2 14.3c-.2-.7-.4-1.5-.4-2.3s.1-1.6.4-2.3l-.1-.1-3.4-2.7-.1.1C.6 9.1 0 10.5 0 12s.6 2.9 1.6 4.1l3.6-2.8z" /><path fill="#EA4335" d="M12 4.7c1.8 0 3 .8 3.7 1.4l3.3-3.2C17.9 1.1 15.2 0 12 0 7.5 0 3.6 2.7 1.6 6.8l3.6 2.8c.9-3 3.6-4.9 6.8-4.9z" /></svg>
                      Continue with Google
                    </>
                  )}
                </motion.button>

                <p className="text-center text-[11px] leading-relaxed text-white/35">
                  {mode === 'signup' ? (
                    <>By signing up you agree to the Terms & Privacy.<br />Stored locally in your browser — your data never leaves this device in the demo.</>
                  ) : (
                    <>Demo build: accounts live in your browser localStorage.<br />Use any email you signed up with on this device.</>
                  )}
                </p>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// ---------------- User menu dropdown ----------------
export function UserMenu({ onOpenProjects, onOpenAuth }: { onOpenProjects: () => void; onOpenAuth: () => void }) {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);

  if (!user) {
    return (
      <div className="flex items-center gap-1.5">
        <button onClick={onOpenAuth} className="hidden rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-[12.5px] font-semibold text-white/80 hover:border-white/30 hover:text-white sm:block">
          Log in
        </button>
        <motion.button
          whileTap={{ scale: 0.96 }}
          onClick={onOpenAuth}
          className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-500 to-fuchsia-500 px-3.5 py-2 text-[12.5px] font-bold text-white shadow-[0_0_20px_rgba(139,92,246,0.5)] hover:brightness-110"
        >
          <Sparkles size={14} /> Sign up free
        </motion.button>
      </div>
    );
  }

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 py-1.5 pl-1.5 pr-2.5 hover:border-violet-400/50"
      >
        <Avatar name={user.name} avatar={user.avatar} size={28} />
        <span className="hidden max-w-[110px] truncate text-[13px] font-semibold md:block">{user.name.split(' ')[0]}</span>
        <span className="hidden items-center gap-1 rounded-full bg-gradient-to-r from-amber-400/20 to-orange-400/20 px-1.5 py-0.5 text-[9.5px] font-bold uppercase tracking-wider text-amber-200 lg:flex">
          <Crown size={10} /> {user.plan}
        </span>
      </button>
      <AnimatePresence>
        {open && (
          <>
            <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
            <motion.div
              initial={{ opacity: 0, y: 6, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 6, scale: 0.98 }}
              className="absolute right-0 z-50 mt-2 w-72 overflow-hidden rounded-2xl border border-white/15 bg-[#12121e] shadow-2xl"
            >
              <div className="flex items-center gap-3 border-b border-white/10 p-4">
                <Avatar name={user.name} avatar={user.avatar} size={44} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 truncate text-[14px] font-bold">{user.name} <BadgeCheck size={14} className="shrink-0 text-cyan-300" /></div>
                  <div className="truncate text-[12px] text-white/50">{user.email}</div>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2 p-3">
                {[
                  { v: String(user.projects), l: 'Projects' },
                  { v: String(user.exports), l: 'Exports' },
                  { v: user.plan.toUpperCase(), l: 'Plan' },
                ].map((s) => (
                  <div key={s.l} className="rounded-xl border border-white/10 bg-white/[0.04] py-2 text-center">
                    <div className="font-display text-[15px] font-bold">{s.v}</div>
                    <div className="text-[10px] uppercase tracking-wider text-white/45">{s.l}</div>
                  </div>
                ))}
              </div>
              <div className="space-y-1 p-2">
                <button onClick={() => { setOpen(false); onOpenProjects(); }} className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13px] font-semibold text-white/80 hover:bg-white/[0.06] hover:text-white">
                  <FolderOpen size={16} className="text-violet-300" /> My projects
                </button>
                <button onClick={() => { logout(); setOpen(false); }} className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13px] font-semibold text-red-300/90 hover:bg-red-500/10">
                  <LogOut size={16} /> Log out
                </button>
              </div>
              <div className="border-t border-white/10 bg-white/[0.02] p-3 text-[11px] text-white/40">
                Member since {new Date(user.createdAt).toLocaleDateString(undefined, { month: 'short', year: 'numeric' })}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

// ---------------- Projects drawer ----------------
export function ProjectsDrawer({ open, onClose, projects, onLoad, onDelete, onSaveCurrent }: {
  open: boolean;
  onClose: () => void;
  projects: SavedProject[];
  onLoad: (p: SavedProject) => void;
  onDelete: (id: string) => void;
  onSaveCurrent: () => void;
}) {
  const { user } = useAuth();
  return (
    <AnimatePresence>
      {open && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[65] bg-black/70 backdrop-blur-sm" onClick={onClose}>
          <motion.div
            initial={{ x: 380 }} animate={{ x: 0 }} exit={{ x: 380 }}
            transition={{ type: 'spring', stiffness: 300, damping: 32 }}
            onClick={(e) => e.stopPropagation()}
            className="absolute right-0 top-0 flex h-full w-full max-w-[400px] flex-col border-l border-white/15 bg-[#0d0d17]"
          >
            <div className="flex items-center justify-between border-b border-white/10 p-5">
              <div>
                <div className="font-display text-lg font-bold">My projects</div>
                <div className="text-[12px] text-white/50">{user ? `${projects.length} saved · ${user.name}` : 'Sign in to sync'}</div>
              </div>
              <button onClick={onClose} className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 hover:bg-white/20"><X size={16} /></button>
            </div>
            <div className="border-b border-white/10 p-4">
              <button onClick={onSaveCurrent} className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-500 to-fuchsia-500 py-2.5 text-[13px] font-bold shadow-[0_0_20px_rgba(139,92,246,0.4)] hover:brightness-110">
                <Check size={15} /> Save current edit
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto p-4">
              {projects.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-white/15 bg-white/[0.02] p-8 text-center">
                  <FolderOpen size={28} className="mx-auto text-white/25" />
                  <div className="mt-3 text-[13.5px] font-semibold text-white/70">No projects yet</div>
                  <div className="mt-1 text-[12px] text-white/40">Edit a photo, then hit “Save current edit” to keep it here with a snapshot.</div>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  {projects.map((p) => (
                    <div key={p.id} className="group overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03] hover:border-violet-400/50">
                      <div className="relative aspect-[4/3] overflow-hidden bg-black">
                        {p.thumb ? <img src={p.thumb} alt={p.name} className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center text-white/20">No preview</div>}
                        <button onClick={() => onDelete(p.id)} title="Delete" className="absolute right-1.5 top-1.5 flex h-7 w-7 items-center justify-center rounded-lg bg-black/70 text-white/60 opacity-0 backdrop-blur transition-all hover:text-red-300 group-hover:opacity-100"><Trash2 size={13} /></button>
                      </div>
                      <div className="p-2.5">
                        <div className="truncate text-[12.5px] font-bold">{p.name}</div>
                        <div className="text-[11px] text-white/45">{new Date(p.updatedAt).toLocaleDateString()} · {p.presetId}</div>
                        <button onClick={() => onLoad(p)} className="mt-2 w-full rounded-lg bg-white/10 py-1.5 text-[12px] font-bold hover:bg-violet-500">Open</button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
