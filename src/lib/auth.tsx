import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { BACKEND_MODE, IS_CLOUD, getSupabase } from './backend';

export interface User {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  avatar: number;
  plan: 'free' | 'pro';
  createdAt: number;
  lastLogin: number;
  exports: number;
  projects: number;
}

export interface PublicUser extends Omit<User, 'passwordHash'> {}

export type BackendMode = 'local' | 'supabase';

function uid() {
  return 'u_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
}

function hashPw(pw: string): string {
  const salt = 'pixora.v1';
  let h1 = 5381, h2 = 52711;
  const str = salt + pw;
  for (let i = 0; i < str.length; i++) {
    const c = str.charCodeAt(i);
    h1 = ((h1 << 5) + h1 + c) | 0;
    h2 = ((h2 << 5) + h2 + c * 31) | 0;
  }
  return `h${(h1 >>> 0).toString(36)}${(h2 >>> 0).toString(36)}`;
}

const USERS_KEY = 'px_users_v1';
const SESSION_KEY = 'px_session_v1';
const LEGACY_USERS = 'pf_users_v1';
const LEGACY_SESSION = 'pf_session_v1';

function loadUsers(): User[] {
  try {
    let raw = localStorage.getItem(USERS_KEY);
    if (!raw) {
      // migrate from old PixelForge keys so existing users keep accounts
      const legacy = localStorage.getItem(LEGACY_USERS);
      if (legacy) {
        localStorage.setItem(USERS_KEY, legacy);
        const ls = localStorage.getItem(LEGACY_SESSION);
        if (ls) localStorage.setItem(SESSION_KEY, ls);
        raw = legacy;
      }
    }
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr : [];
  } catch { return []; }
}
function saveUsers(users: User[]) {
  try { localStorage.setItem(USERS_KEY, JSON.stringify(users)); } catch {}
}

export const AVATARS = [
  { id: 0, name: 'Nebula', css: 'linear-gradient(135deg,#8b5cf6,#ec4899)' },
  { id: 1, name: 'Ocean', css: 'linear-gradient(135deg,#0ea5e9,#22d3ee)' },
  { id: 2, name: 'Sunset', css: 'linear-gradient(135deg,#f59e0b,#ef4444)' },
  { id: 3, name: 'Forest', css: 'linear-gradient(135deg,#10b981,#a3e635)' },
  { id: 4, name: 'Midnight', css: 'linear-gradient(135deg,#312e81,#0ea5e9)' },
  { id: 5, name: 'Candy', css: 'linear-gradient(135deg,#f472b6,#a78bfa)' },
  { id: 6, name: 'Ember', css: 'linear-gradient(135deg,#7c2d12,#fbbf24)' },
  { id: 7, name: 'Mono', css: 'linear-gradient(135deg,#334155,#94a3b8)' },
];

export function initials(name: string) {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
}

export function passwordStrength(pw: string): { score: number; label: string; color: string } {
  let s = 0;
  if (pw.length >= 6) s++;
  if (pw.length >= 10) s++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) s++;
  if (/\d/.test(pw)) s++;
  if (/[^A-Za-z0-9]/.test(pw)) s++;
  if (s <= 1) return { score: s, label: 'Weak', color: '#ef4444' };
  if (s <= 3) return { score: s, label: 'Good', color: '#f59e0b' };
  return { score: s, label: 'Strong', color: '#10b981' };
}

export type AuthResult = { ok: boolean; error?: string };

interface AuthCtx {
  user: PublicUser | null;
  usersCount: number;
  authLoading: boolean;
  backendMode: BackendMode;
  isCloud: boolean;
  signup: (name: string, email: string, password: string, avatar: number) => Promise<AuthResult>;
  login: (email: string, password: string) => Promise<AuthResult>;
  logout: () => Promise<void>;
  signInWithGoogle: () => Promise<AuthResult>;
  updateProfile: (patch: Partial<Pick<User, 'name' | 'avatar'>>) => void;
  bumpExports: () => void;
  bumpProjects: () => void;
}

const Ctx = createContext<AuthCtx | null>(null);

async function fetchCloudProfile(userId: string): Promise<PublicUser | null> {
  const sb = getSupabase();
  if (!sb) return null;
  const { data, error } = await sb.from('profiles').select('*').eq('id', userId).single();
  if (error || !data) return null;
  return {
    id: data.id,
    name: data.name ?? 'Artist',
    email: data.email ?? '',
    avatar: data.avatar ?? 0,
    plan: (data.plan as 'free' | 'pro') ?? 'free',
    createdAt: data.created_at ? new Date(data.created_at).getTime() : Date.now(),
    lastLogin: data.last_login ? new Date(data.last_login).getTime() : Date.now(),
    exports: data.exports ?? 0,
    projects: data.projects ?? 0,
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [users, setUsers] = useState<User[]>([]);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [cloudUser, setCloudUser] = useState<PublicUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  // init: local always loads (fallback), cloud session restores if configured
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const u = loadUsers();
      if (!cancelled) {
        setUsers(u);
        try {
          const sid = localStorage.getItem(SESSION_KEY);
          if (sid && u.some((x) => x.id === sid)) {
            setSessionId(sid);
            const next = u.map((x) => (x.id === sid ? { ...x, lastLogin: Date.now() } : x));
            setUsers(next);
            saveUsers(next);
          }
        } catch {}
      }
      if (IS_CLOUD) {
        try {
          const sb = getSupabase();
          const { data } = await sb!.auth.getSession();
          const uidVal = data.session?.user?.id;
          if (uidVal && !cancelled) {
            const profile = await fetchCloudProfile(uidVal);
            if (profile) {
              setCloudUser(profile);
              // touch last_login
              await sb!.from('profiles').update({ last_login: new Date().toISOString() }).eq('id', uidVal);
            } else {
              // profile trigger may lag — build from auth metadata
              const meta = data.session!.user.user_metadata || {};
              setCloudUser({
                id: uidVal,
                name: meta.name || (data.session!.user.email || '').split('@')[0] || 'Artist',
                email: data.session!.user.email || '',
                avatar: meta.avatar ?? 0,
                plan: 'free',
                createdAt: Date.now(),
                lastLogin: Date.now(),
                exports: 0,
                projects: 0,
              });
            }
          }
          // listen for auth changes
          sb!.auth.onAuthStateChange(async (_evt, session) => {
            if (cancelled) return;
            if (session?.user) {
              const p = await fetchCloudProfile(session.user.id);
              if (p) setCloudUser(p);
            } else {
              setCloudUser(null);
            }
          });
        } catch {}
      }
      if (!cancelled) setAuthLoading(false);
    })();
    return () => { cancelled = true; };
  }, []);

  const persistSession = (id: string | null) => {
    setSessionId(id);
    try {
      if (id) localStorage.setItem(SESSION_KEY, id);
      else localStorage.removeItem(SESSION_KEY);
    } catch {}
  };

  const signup = async (name: string, email: string, password: string, avatar: number): Promise<AuthResult> => {
    name = name.trim();
    email = email.trim().toLowerCase();
    if (name.length < 2) return { ok: false, error: 'Please enter your name (2+ characters).' };
    if (!isValidEmail(email)) return { ok: false, error: 'That email address looks invalid.' };
    if (password.length < 6) return { ok: false, error: 'Password needs at least 6 characters.' };
    avatar = Math.max(0, Math.min(AVATARS.length - 1, avatar));

    if (IS_CLOUD) {
      const sb = getSupabase()!;
      const { data, error } = await sb.auth.signUp({
        email,
        password,
        options: { data: { name, avatar } },
      });
      if (error) return { ok: false, error: error.message };
      const id = data.user?.id || data.session?.user?.id;
      if (!id) {
        // email confirmation required — still a success, tell user to check inbox
        return { ok: true, error: 'Check your inbox to confirm your email, then log in.' };
      }
      // ensure profile exists (trigger usually handles it)
      await sb.from('profiles').upsert({ id, name, email, avatar }, { onConflict: 'id' });
      const profile = await fetchCloudProfile(id);
      setCloudUser(profile || {
        id, name, email, avatar, plan: 'free',
        createdAt: Date.now(), lastLogin: Date.now(), exports: 0, projects: 0,
      });
      return { ok: true };
    }

    if (users.some((u) => u.email === email)) {
      return { ok: false, error: 'An account with this email already exists. Try logging in.' };
    }
    const nu: User = {
      id: uid(), name, email, passwordHash: hashPw(password), avatar,
      plan: 'free', createdAt: Date.now(), lastLogin: Date.now(), exports: 0, projects: 0,
    };
    const next = [...users, nu];
    setUsers(next);
    saveUsers(next);
    persistSession(nu.id);
    return { ok: true };
  };

  const login = async (email: string, password: string): Promise<AuthResult> => {
    email = email.trim().toLowerCase();
    if (!isValidEmail(email)) return { ok: false, error: 'Enter a valid email address.' };
    if (!password) return { ok: false, error: 'Enter your password.' };

    if (IS_CLOUD) {
      const sb = getSupabase()!;
      const { data, error } = await sb.auth.signInWithPassword({ email, password });
      if (error) return { ok: false, error: error.message };
      const id = data.user?.id || data.session?.user?.id;
      if (!id) return { ok: false, error: 'Login failed. Try again.' };
      const profile = await fetchCloudProfile(id);
      if (profile) setCloudUser(profile);
      await sb.from('profiles').update({ last_login: new Date().toISOString() }).eq('id', id);
      return { ok: true };
    }

    const found = users.find((u) => u.email === email);
    if (!found) return { ok: false, error: 'No account found for this email. Sign up free first.' };
    if (found.passwordHash !== hashPw(password)) {
      return { ok: false, error: 'Wrong password. Try again.' };
    }
    const next = users.map((u) => (u.id === found.id ? { ...u, lastLogin: Date.now() } : u));
    setUsers(next);
    saveUsers(next);
    persistSession(found.id);
    return { ok: true };
  };

  const logout = async () => {
    if (IS_CLOUD) {
      try { await getSupabase()!.auth.signOut(); } catch {}
      setCloudUser(null);
    }
    persistSession(null);
  };

  const signInWithGoogle = async (): Promise<AuthResult> => {
    if (!IS_CLOUD) {
      return { ok: false, error: 'Google login requires Supabase cloud setup.' };
    }
    try {
      const sb = getSupabase()!;
      const { data, error } = await sb.auth.signInWithOAuth({
        provider: 'google',
        options: { 
          redirectTo: window.location.origin,
          queryParams: { prompt: 'select_account' },
        },
      });
      if (error) return { ok: false, error: error.message };
      return { ok: true };
    } catch (e) {
      return { ok: false, error: 'Failed to sign in with Google. Please try again.' };
    }
  };

  const updateProfile: AuthCtx['updateProfile'] = (patch) => {
    if (IS_CLOUD && cloudUser) {
      const sb = getSupabase();
      setCloudUser({ ...cloudUser, ...patch });
      sb?.from('profiles').update(patch).eq('id', cloudUser.id).then(() => {});
      return;
    }
    if (!sessionId) return;
    const next = users.map((u) => (u.id === sessionId ? { ...u, ...patch } : u));
    setUsers(next);
    saveUsers(next);
  };

  const bumpExports = () => {
    if (IS_CLOUD && cloudUser) {
      const v = cloudUser.exports + 1;
      setCloudUser({ ...cloudUser, exports: v });
      getSupabase()?.from('profiles').update({ exports: v }).eq('id', cloudUser.id).then(() => {});
      return;
    }
    if (!sessionId) return;
    const next = users.map((u) => (u.id === sessionId ? { ...u, exports: u.exports + 1 } : u));
    setUsers(next);
    saveUsers(next);
  };

  const bumpProjects = () => {
    if (IS_CLOUD && cloudUser) {
      const v = cloudUser.projects + 1;
      setCloudUser({ ...cloudUser, projects: v });
      getSupabase()?.from('profiles').update({ projects: v }).eq('id', cloudUser.id).then(() => {});
      return;
    }
    if (!sessionId) return;
    const next = users.map((u) => (u.id === sessionId ? { ...u, projects: u.projects + 1 } : u));
    setUsers(next);
    saveUsers(next);
  };

  const user = useMemo<PublicUser | null>(() => {
    if (IS_CLOUD) return cloudUser;
    const f = users.find((u) => u.id === sessionId);
    if (!f) return null;
    const { passwordHash: _ph, ...pub } = f;
    void _ph;
    return pub;
  }, [users, sessionId, cloudUser]);

  return (
    <Ctx.Provider value={{
      user, usersCount: IS_CLOUD ? -1 : users.length, authLoading,
      backendMode: BACKEND_MODE, isCloud: IS_CLOUD,
      signup, login, logout, signInWithGoogle, updateProfile, bumpExports, bumpProjects,
    }}>
      {children}
    </Ctx.Provider>
  );
}

export function useAuth(): AuthCtx {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
