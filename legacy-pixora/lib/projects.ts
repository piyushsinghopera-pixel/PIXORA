import type { Adjustments, FxState, TransformState, TextLayer, AnimId } from './data';
import type { Stroke, FrameId } from './canvasEngine';
import { IS_CLOUD, getSupabase } from './backend';

export interface SavedProject {
  id: string;
  userId: string;
  name: string;
  imageName: string;
  imageSrc: string;
  thumb: string;
  adjust: Adjustments;
  fx: FxState;
  transform: TransformState;
  frame: FrameId;
  crop: string;
  presetId: string;
  texts: TextLayer[];
  strokes: Stroke[];
  anim: AnimId;
  animIntensity: number;
  createdAt: number;
  updatedAt: number;
}

const KEY = 'px_projects_v1';
const LEGACY_KEY = 'pf_projects_v1';
const MAX_PROJECTS_PER_USER = 24;

function loadAll(): SavedProject[] {
  try {
    let raw = localStorage.getItem(KEY);
    if (!raw) {
      const legacy = localStorage.getItem(LEGACY_KEY);
      if (legacy) { localStorage.setItem(KEY, legacy); raw = legacy; }
    }
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr : [];
  } catch { return []; }
}

function saveAll(list: SavedProject[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    try {
      const slim = [...list].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 12);
      localStorage.setItem(KEY, JSON.stringify(slim));
    } catch {}
  }
}

// ---------- local (sync) ----------
export function listProjects(userId: string): SavedProject[] {
  return loadAll().filter((p) => p.userId === userId).sort((a, b) => b.updatedAt - a.updatedAt);
}

export function saveProject(p: SavedProject): { ok: boolean; error?: string } {
  const all = loadAll();
  const mine = all.filter((x) => x.userId === p.userId);
  if (mine.length >= MAX_PROJECTS_PER_USER) {
    return { ok: false, error: `Project limit reached (${MAX_PROJECTS_PER_USER}). Delete an old one to save.` };
  }
  saveAll([p, ...all]);
  return { ok: true };
}

export function deleteProject(userId: string, id: string) {
  const all = loadAll().filter((p) => !(p.userId === userId && p.id === id));
  saveAll(all);
}

// ---------- cloud-aware (async) — use these in the app ----------
function toRow(p: SavedProject) {
  return {
    id: p.id,
    user_id: p.userId,
    name: p.name,
    image_name: p.imageName,
    image_src: p.imageSrc.slice(0, 20000),
    thumb: p.thumb.slice(0, 600000),
    data: {
      adjust: p.adjust, fx: p.fx, transform: p.transform, frame: p.frame,
      crop: p.crop, presetId: p.presetId, texts: p.texts, strokes: p.strokes,
      anim: p.anim, animIntensity: p.animIntensity,
    },
    updated_at: new Date().toISOString(),
  };
}

function fromRow(r: Record<string, unknown>): SavedProject {
  const d = (r.data as Record<string, unknown>) || {};
  return {
    id: String(r.id),
    userId: String(r.user_id),
    name: String(r.name ?? 'Untitled'),
    imageName: String(r.image_name ?? 'untitled'),
    imageSrc: String(r.image_src ?? ''),
    thumb: String(r.thumb ?? ''),
    adjust: d.adjust as SavedProject['adjust'],
    fx: d.fx as SavedProject['fx'],
    transform: d.transform as SavedProject['transform'],
    frame: (d.frame as FrameId) ?? 'none',
    crop: String(d.crop ?? 'free'),
    presetId: String(d.presetId ?? 'normal'),
    texts: (d.texts as TextLayer[]) ?? [],
    strokes: (d.strokes as Stroke[]) ?? [],
    anim: (d.anim as AnimId) ?? 'none',
    animIntensity: Number(d.animIntensity ?? 70),
    createdAt: r.created_at ? new Date(String(r.created_at)).getTime() : Date.now(),
    updatedAt: r.updated_at ? new Date(String(r.updated_at)).getTime() : Date.now(),
  };
}

export async function listProjectsAsync(userId: string): Promise<SavedProject[]> {
  if (!IS_CLOUD) return listProjects(userId);
  try {
    const sb = getSupabase()!;
    const { data, error } = await sb
      .from('projects')
      .select('*')
      .eq('user_id', userId)
      .order('updated_at', { ascending: false })
      .limit(60);
    if (error || !data) return listProjects(userId);
    return data.map(fromRow);
  } catch {
    return listProjects(userId);
  }
}

export async function saveProjectAsync(p: SavedProject): Promise<{ ok: boolean; error?: string }> {
  // always mirror locally for offline access
  const local = saveProject(p);
  if (!local.ok) return local;
  if (!IS_CLOUD) return { ok: true };
  try {
    const sb = getSupabase()!;
    const { error } = await sb.from('projects').upsert(toRow(p), { onConflict: 'id' });
    if (error) return { ok: true, error: 'Saved locally (cloud sync failed: ' + error.message + ')' };
    return { ok: true };
  } catch (e) {
    return { ok: true, error: 'Saved locally (cloud sync failed).' };
  }
}

export async function deleteProjectAsync(userId: string, id: string): Promise<void> {
  deleteProject(userId, id);
  if (!IS_CLOUD) return;
  try {
    await getSupabase()!.from('projects').delete().eq('id', id).eq('user_id', userId);
  } catch {}
}

export function thumbnailFromCanvas(canvas: HTMLCanvasElement, maxW = 420): string {
  try {
    const scale = Math.min(1, maxW / canvas.width);
    const w = Math.max(2, Math.round(canvas.width * scale));
    const h = Math.max(2, Math.round(canvas.height * scale));
    const tmp = document.createElement('canvas');
    tmp.width = w; tmp.height = h;
    const ctx = tmp.getContext('2d');
    if (!ctx) return '';
    ctx.drawImage(canvas, 0, 0, w, h);
    return tmp.toDataURL('image/jpeg', 0.72);
  } catch { return ''; }
}

export function uid() {
  return 'p_' + Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
}
