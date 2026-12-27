import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import confetti from 'canvas-confetti';
import {
  Aperture, Upload, Download, RotateCw, RotateCcw, FlipHorizontal2, FlipVertical2,
  SlidersHorizontal, Wand2, Sparkles, Clapperboard, Crop, Type, Brush, Frame,
  BrainCircuit, Lightbulb, Play, Pause, Eye, Plus, Trash2, Undo2,
  ImagePlus, X, Check, ChevronRight, ChevronUp, Film, CircleDot, Eraser, MousePointer2,
  Maximize2, Info, Layers, RefreshCw, Video, FileImage, Zap, Star,
  Save, FolderOpen, Crown, ShieldCheck, Cloud,
} from 'lucide-react';
import { AuthProvider, useAuth } from './lib/auth';
import { AuthModal, UserMenu, Avatar, ProjectsDrawer, BackendBadge } from './components/AuthModal';
import { BackendPanel } from './components/BackendPanel';
import { LogoMark, LogoLockup, BRAND } from './components/Logo';
import { OptionAFolderModal } from './components/OptionAFolder';
import { downloadGithubPack, PACK_META } from './lib/githubPack';
import { listProjectsAsync, saveProjectAsync, deleteProjectAsync, thumbnailFromCanvas, uid as puid, type SavedProject } from './lib/projects';
import { cn } from './utils/cn';
import {
  DEFAULT_ADJUST, DEFAULT_FX, DEFAULT_TRANSFORM, PRESETS, DUOTONES, SAMPLES,
  FONTS, ANIMATIONS, ROADMAP, TIPS,
  type Adjustments, type FxState, type TransformState, type TextLayer, type AnimId,
} from './lib/data';
import {
  renderCanvas, analyzeCanvas, drawHistogram, type Stroke, type FrameId, type ImageStats,
} from './lib/canvasEngine';
import { PanelSection, SliderRow, ChipButton, IconBtn, ToolRailButton, StatBar, EmptyHint } from './components/ui';

type ToolId = 'adjust' | 'filters' | 'effects' | 'animate' | 'transform' | 'text' | 'draw' | 'frame' | 'ai' | 'more';

const TOOLS: { id: ToolId; label: string; icon: React.ReactNode }[] = [
  { id: 'adjust', label: 'Adjust', icon: <SlidersHorizontal size={19} /> },
  { id: 'filters', label: 'Filters', icon: <Wand2 size={19} /> },
  { id: 'effects', label: 'FX', icon: <Sparkles size={19} /> },
  { id: 'animate', label: 'Animate', icon: <Clapperboard size={19} /> },
  { id: 'transform', label: 'Crop', icon: <Crop size={19} /> },
  { id: 'text', label: 'Text', icon: <Type size={19} /> },
  { id: 'draw', label: 'Draw', icon: <Brush size={19} /> },
  { id: 'frame', label: 'Frame', icon: <Frame size={19} /> },
];

function uid() { return Math.random().toString(36).slice(2, 9); }

// mirror of engine layout math for pointer mapping
function computeLayout(img: HTMLImageElement, crop: string, t: TransformState, frame: FrameId) {
  const iw = img.naturalWidth, ih = img.naturalHeight;
  let target = iw / ih;
  if (crop === '1:1') target = 1;
  else if (crop === '4:5') target = 4 / 5;
  else if (crop === '16:9') target = 16 / 9;
  else if (crop === '9:16') target = 9 / 16;
  else if (crop === '3:2') target = 3 / 2;
  let sw = iw, sh = ih;
  if (crop !== 'free') {
    const cur = iw / ih;
    if (cur > target) sw = ih * target; else sh = iw / target;
  }
  const MAXD = 1600;
  const s = Math.min(1, MAXD / Math.max(sw, sh));
  let baseW = Math.round(sw * s), baseH = Math.round(sh * s);
  const rot = ((t.rotate % 360) + 360) % 360;
  const swapped = rot === 90 || rot === 270;
  const imgW = swapped ? baseH : baseW;
  const imgH = swapped ? baseW : baseH;
  let canvasW = imgW, canvasH = imgH, imgX = 0, imgY = 0;
  if (frame === 'polaroid') {
    const pad = Math.round(Math.min(imgW, imgH) * 0.07);
    const bottom = Math.round(Math.min(imgW, imgH) * 0.28);
    canvasW = imgW + pad * 2; canvasH = imgH + pad + bottom;
    imgX = pad; imgY = pad;
  } else if (frame === 'film') {
    const bar = Math.round(imgH * 0.12);
    canvasW = imgW; canvasH = imgH + bar * 2;
    imgX = 0; imgY = bar;
  }
  return { imgX, imgY, imgW, imgH, canvasW, canvasH };
}

function StudioApp() {
  const { user, bumpExports, bumpProjects } = useAuth();
  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [imageName, setImageName] = useState('untitled');
  const [loaded, setLoaded] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'signup' | 'login'>('signup');
  const [projectsOpen, setProjectsOpen] = useState(false);
  const [myProjects, setMyProjects] = useState<SavedProject[]>([]);
  const [toast, setToast] = useState<string | null>(null);
  const [moreTab, setMoreTab] = useState<'roadmap' | 'backend'>('roadmap');
  const [showOptionA, setShowOptionA] = useState(false);
  const [packBusy, setPackBusy] = useState(false);
  const [activeTool, setActiveTool] = useState<ToolId>('filters');
  const [adjust, setAdjust] = useState<Adjustments>({ ...DEFAULT_ADJUST });
  const [fx, setFx] = useState<FxState>({ ...DEFAULT_FX });
  const [transform, setTransform] = useState<TransformState>({ ...DEFAULT_TRANSFORM });
  const [frame, setFrame] = useState<FrameId>('none');
  const [crop, setCrop] = useState('free');
  const [presetId, setPresetId] = useState('normal');
  const [texts, setTexts] = useState<TextLayer[]>([]);
  const [selectedText, setSelectedText] = useState<string | null>(null);
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [brush, setBrush] = useState({ color: '#f472b6', size: 14, eraser: false });
  const [anim, setAnim] = useState<AnimId>('none');
  const [animIntensity, setAnimIntensity] = useState(70);
  const [isPlaying, setIsPlaying] = useState(true);
  const [zoom, setZoom] = useState(100);
  const [compare, setCompare] = useState(false);
  const [stats, setStats] = useState<ImageStats | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [votes, setVotes] = useState<Record<string, number>>({});
  const [voted, setVoted] = useState<Record<string, boolean>>({});
  const [showExport, setShowExport] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recProgress, setRecProgress] = useState(0);
  const [dragOver, setDragOver] = useState(false);
  const [tipIdx, setTipIdx] = useState(0);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const histRef = useRef<HTMLCanvasElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const frozenTime = useRef(1200);
  const drawingRef = useRef(false);
  const dragTextRef = useRef<{ id: string; dx: number; dy: number } | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);

  const layout = useMemo(() => {
    if (!imgRef.current?.naturalWidth) return null;
    return computeLayout(imgRef.current, crop, transform, frame);
  }, [crop, transform, frame, loaded, imageSrc]);

  // ---------- image loading ----------
  const loadImage = useCallback((src: string, name: string) => {
    setLoaded(false);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      imgRef.current = img;
      setImageSrc(src);
      setImageName(name);
      setLoaded(true);
      setStats(null);
      frozenTime.current = 1200;
    };
    img.onerror = () => {
      // retry without CORS for local blobs
      const img2 = new Image();
      img2.onload = () => {
        imgRef.current = img2;
        setImageSrc(src);
        setImageName(name);
        setLoaded(true);
        setStats(null);
      };
      img2.src = src;
    };
    img.src = src;
  }, []);

  const resetEdits = useCallback(() => {
    setAdjust({ ...DEFAULT_ADJUST });
    setFx({ ...DEFAULT_FX });
    setTransform({ ...DEFAULT_TRANSFORM });
    setFrame('none');
    setCrop('free');
    setPresetId('normal');
    setTexts([]);
    setStrokes([]);
    setAnim('none');
    setSelectedText(null);
    setStats(null);
  }, []);

  const handleFile = useCallback((f: File | undefined) => {
    if (!f) return;
    const url = URL.createObjectURL(f);
    resetEdits();
    loadImage(url, f.name.replace(/\.[^.]+$/, ''));
  }, [loadImage, resetEdits]);

  const handleSample = useCallback((s: { name: string; url: string }) => {
    resetEdits();
    loadImage(s.url, s.name);
  }, [loadImage, resetEdits]);

  // ---------- rendering ----------
  const doRender = useCallback((time: number) => {
    const canvas = canvasRef.current;
    const img = imgRef.current;
    if (!canvas || !img?.naturalWidth) return;
    renderCanvas({
      canvas, img,
      adjust, fx, transform, frame,
      texts, strokes, anim, animIntensity,
      time, crop, compare,
    });
  }, [adjust, fx, transform, frame, texts, strokes, anim, animIntensity, crop, compare]);

  // static render
  useEffect(() => {
    if (!loaded) return;
    if (anim === 'none' || !isPlaying) {
      doRender(frozenTime.current);
      const t = setTimeout(() => {
        if (histRef.current && canvasRef.current) drawHistogram(histRef.current, canvasRef.current);
      }, 60);
      return () => clearTimeout(t);
    }
  }, [loaded, doRender, anim, isPlaying]);

  // animated loop
  useEffect(() => {
    if (!loaded || anim === 'none' || !isPlaying) return;
    let raf = 0;
    let histTick = 0;
    const loop = (t: number) => {
      frozenTime.current = t;
      doRender(t);
      histTick++;
      if (histTick % 40 === 0 && histRef.current && canvasRef.current) {
        drawHistogram(histRef.current, canvasRef.current);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [loaded, anim, isPlaying, doRender]);

  // tips rotation
  useEffect(() => {
    const id = setInterval(() => setTipIdx((i) => (i + 1) % TIPS.length), 5000);
    return () => clearInterval(id);
  }, []);

  // ---------- helpers ----------
  const applyPreset = (id: string) => {
    const p = PRESETS.find((x) => x.id === id);
    if (!p) return;
    setPresetId(id);
    setAdjust({ ...DEFAULT_ADJUST, ...p.adjust });
    setFx((f) => ({ ...f, ...(p.fx ?? {}) }));
  };

  const updateAdjust = (k: keyof Adjustments, v: number) => {
    setAdjust((a) => ({ ...a, [k]: v }));
    setPresetId('custom');
  };
  const updateFx = (k: keyof FxState, v: number | string) => {
    setFx((f) => ({ ...f, [k]: v }));
    if (k !== 'duotone') setPresetId('custom');
  };

  const addText = () => {
    const layer: TextLayer = {
      id: uid(), text: 'Double-click to edit', x: 50, y: 50, size: 64,
      color: '#ffffff', font: 'Space Grotesk', bold: true, italic: false,
      outline: true, opacity: 100, rotation: 0,
    };
    setTexts((t) => [...t, layer]);
    setSelectedText(layer.id);
    setActiveTool('text');
  };

  const analyze = () => {
    if (!canvasRef.current) return;
    setAnalyzing(true);
    setTimeout(() => {
      const s = analyzeCanvas(canvasRef.current!);
      setStats(s);
      setAnalyzing(false);
      if (histRef.current && canvasRef.current) drawHistogram(histRef.current, canvasRef.current);
    }, 700);
  };

  const suggestions = useMemo(() => {
    if (!stats) return [];
    const out: { title: string; desc: string; adjust: Partial<Adjustments>; fx: Partial<FxState>; preset?: string; icon: React.ReactNode }[] = [];
    if (stats.brightness < 42) {
      out.push({
        title: 'Lift the shadows', desc: `Brightness is ${stats.brightness}/100 — rescue detail without washing out.`,
        adjust: { brightness: 112, exposure: 14, contrast: 108 }, fx: { fade: 8, vignette: 10 },
        icon: <Zap size={16} />,
      });
    }
    if (stats.brightness > 70) {
      out.push({
        title: 'Tame the highlights', desc: `Image is airy (${stats.brightness}/100) — add depth back.`,
        adjust: { brightness: 96, contrast: 114, exposure: -8 }, fx: { vignette: 24, clarity: 20 },
        icon: <CircleDot size={16} />,
      });
    }
    if (stats.saturation < 38) {
      out.push({
        title: 'Inject life', desc: `Saturation is low (${stats.saturation}/100) — make colors sing.`,
        adjust: { saturate: 138, contrast: 110 }, fx: { clarity: 18 }, preset: 'vivid',
        icon: <Sparkles size={16} />,
      });
    }
    if (stats.contrast < 45) {
      out.push({
        title: 'Add punch', desc: `Flat contrast (${stats.contrast}/100) — carve separation.`,
        adjust: { contrast: 124 }, fx: { clarity: 42, vignette: 18, grain: 10 },
        icon: <SlidersHorizontal size={16} />,
      });
    }
    if (stats.warmth > 18) {
      out.push({
        title: 'Cool the grade', desc: `Warm cast (+${stats.warmth}) — balance with aqua tones.`,
        adjust: { hue: 12, saturate: 108 }, fx: { fade: 10 }, preset: 'aqua',
        icon: <Wand2 size={16} />,
      });
    }
    if (stats.warmth < -12) {
      out.push({
        title: 'Warm it up', desc: `Cool cast (${stats.warmth}) — golden-hour rescue.`,
        adjust: { sepia: 18, saturate: 120, brightness: 104 }, fx: { fade: 14 }, preset: 'sunset',
        icon: <Star size={16} />,
      });
    }
    if (out.length === 0) {
      out.push(
        { title: 'Editorial finish', desc: 'Balanced already — add a magazine-grade vignette + grain.', adjust: {}, fx: { vignette: 30, grain: 16, clarity: 22 }, icon: <Aperture size={16} /> },
        { title: 'Try Noir', desc: 'This frame has strong shapes — it will sing in mono.', adjust: { grayscale: 100, contrast: 128 }, fx: { vignette: 32, grain: 18 }, preset: 'noir', icon: <Film size={16} /> },
      );
    }
    // mood-based extra
    if (stats.mood.includes('Moody')) {
      out.push({ title: 'Embrace the mood', desc: 'Lean into low-key with Street Raw + duotone.', adjust: { contrast: 128, saturate: 88 }, fx: { grain: 26, vignette: 34, clarity: 40 }, preset: 'street', icon: <Film size={16} /> });
    }
    return out.slice(0, 3);
  }, [stats]);

  const applySuggestion = (s: { adjust: Partial<Adjustments>; fx: Partial<FxState>; preset?: string }) => {
    if (s.preset) {
      const p = PRESETS.find((x) => x.id === s.preset);
      if (p) {
        setAdjust({ ...DEFAULT_ADJUST, ...p.adjust, ...s.adjust });
        setFx((f) => ({ ...f, ...(p.fx ?? {}), ...s.fx }));
        setPresetId(p.id);
        return;
      }
    }
    setAdjust((a) => ({ ...a, ...s.adjust }));
    setFx((f) => ({ ...f, ...s.fx }));
    setPresetId('custom');
  };

  // ---------- toast + projects + auth ----------
  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  }, []);

  const handleDownloadPack = useCallback(async () => {
    if (packBusy) return;
    setPackBusy(true);
    try {
      const r = await downloadGithubPack();
      showToast(`Downloaded ${PACK_META.name} — ${r.files} clean files, no node_modules.`);
    } catch {
      showToast('Pack failed — try again.');
    } finally {
      setPackBusy(false);
    }
  }, [packBusy, showToast]);

  const refreshProjects = useCallback(() => {
    if (!user) { setMyProjects([]); return; }
    listProjectsAsync(user.id).then(setMyProjects).catch(() => {});
  }, [user]);

  useEffect(() => { refreshProjects(); }, [refreshProjects]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  const handleAuthSuccess = (isSignup: boolean) => {
    setAuthOpen(false);
    refreshProjects();
    confetti({
      particleCount: isSignup ? 160 : 80,
      spread: 100,
      origin: { y: 0.5 },
      colors: ['#8b5cf6', '#22d3ee', '#e879f9', '#fbbf24', '#ffffff'],
    });
    showToast(isSignup ? 'Welcome to Pixora! Account created.' : 'Welcome back! Logged in.');
  };

  const handleSaveProject = async () => {
    if (!user) {
      setAuthMode('signup');
      setAuthOpen(true);
      showToast('Sign up free to save projects.');
      return;
    }
    if (!canvasRef.current || !imageSrc) { showToast('Load an image first.'); return; }
    doRender(frozenTime.current);
    const thumb = thumbnailFromCanvas(canvasRef.current, 480);
    const isHttp = imageSrc.startsWith('http');
    const proj: SavedProject = {
      id: puid(),
      userId: user.id,
      name: `${imageName || 'Untitled'} · ${presetId}`,
      imageName,
      imageSrc: isHttp ? imageSrc : thumb,
      thumb,
      adjust: { ...adjust },
      fx: { ...fx },
      transform: { ...transform },
      frame,
      crop,
      presetId,
      texts: JSON.parse(JSON.stringify(texts)),
      strokes: JSON.parse(JSON.stringify(strokes)),
      anim,
      animIntensity,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    const res = await saveProjectAsync(proj);
    if (!res.ok) { showToast(res.error || 'Could not save.'); return; }
    bumpProjects();
    refreshProjects();
    confetti({ particleCount: 70, spread: 70, origin: { y: 0.3 }, colors: ['#8b5cf6', '#22d3ee', '#ffffff'] });
    showToast(res.error || `Saved “${proj.name}” to My projects.`);
    setProjectsOpen(true);
  };

  const handleLoadProject = (p: SavedProject) => {
    setAdjust({ ...p.adjust });
    setFx({ ...p.fx });
    setTransform({ ...p.transform });
    setFrame(p.frame);
    setCrop(p.crop);
    setPresetId(p.presetId);
    setTexts(JSON.parse(JSON.stringify(p.texts)));
    setStrokes(JSON.parse(JSON.stringify(p.strokes)));
    setAnim(p.anim);
    setAnimIntensity(p.animIntensity);
    setSelectedText(null);
    setStats(null);
    setProjectsOpen(false);
    loadImage(p.imageSrc, p.imageName);
    showToast(`Opened “${p.name}”.`);
  };

  const handleDeleteProject = async (id: string) => {
    if (!user) return;
    await deleteProjectAsync(user.id, id);
    refreshProjects();
    showToast('Project deleted.');
  };

  // ---------- export ----------
  const download = (format: 'png' | 'jpeg' | 'webp') => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    doRender(frozenTime.current);
    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${imageName || 'pixora'}-edited.${format === 'jpeg' ? 'jpg' : format}`;
      a.click();
      URL.revokeObjectURL(url);
      confetti({ particleCount: 90, spread: 75, origin: { y: 0.7 }, colors: ['#8b5cf6', '#22d3ee', '#e879f9', '#ffffff'] });
      setShowExport(false);
      if (user) bumpExports();
      showToast(user ? `Exported! (${(user?.exports ?? 0) + 1} total)` : 'Exported! Sign up to track history.');
    }, `image/${format}`, 0.92);
  };

  const recordVideo = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (anim === 'none') {
      // still record a 3s still as video
    }
    try {
      const stream = canvas.captureStream(30);
      const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9') ? 'video/webm;codecs=vp9' : 'video/webm';
      const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 8_000_000 });
      const chunks: Blob[] = [];
      rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
      rec.onstop = () => {
        const blob = new Blob(chunks, { type: 'video/webm' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${imageName || 'pixora'}-animated.webm`;
        a.click();
        URL.revokeObjectURL(url);
        setIsRecording(false);
        setRecProgress(0);
        confetti({ particleCount: 130, spread: 100, origin: { y: 0.6 } });
      };
      recorderRef.current = rec;
      rec.start();
      setIsRecording(true);
      setIsPlaying(true);
      const started = Date.now();
      const dur = 4000;
      const tick = () => {
        const p = (Date.now() - started) / dur;
        setRecProgress(Math.min(100, p * 100));
        if (p >= 1) { rec.stop(); } else if (recorderRef.current === rec) { requestAnimationFrame(tick); }
      };
      requestAnimationFrame(tick);
    } catch (e) {
      console.error(e);
    }
  };

  // ---------- pointer: drawing ----------
  const canvasPoint = (clientX: number, clientY: number) => {
    const el = canvasRef.current;
    const img = imgRef.current;
    if (!el || !img) return null;
    const r = el.getBoundingClientRect();
    const L = computeLayout(img, crop, transform, frame);
    const sx = r.width / L.canvasW;
    const sy = r.height / L.canvasH;
    const ix = r.left + L.imgX * sx;
    const iy = r.top + L.imgY * sy;
    const iw = L.imgW * sx;
    const ih = L.imgH * sy;
    const nx = (clientX - ix) / iw;
    const ny = (clientY - iy) / ih;
    return { x: Math.min(1, Math.max(0, nx)), y: Math.min(1, Math.max(0, ny)) };
  };

  const onDrawDown = (e: React.PointerEvent) => {
    if (activeTool !== 'draw') return;
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    const p = canvasPoint(e.clientX, e.clientY);
    if (!p) return;
    drawingRef.current = true;
    const s: Stroke = { id: uid(), color: brush.color, size: brush.size, eraser: brush.eraser, points: [p] };
    setStrokes((arr) => [...arr, s]);
  };
  const onDrawMove = (e: React.PointerEvent) => {
    if (!drawingRef.current || activeTool !== 'draw') return;
    const p = canvasPoint(e.clientX, e.clientY);
    if (!p) return;
    setStrokes((arr) => {
      if (!arr.length) return arr;
      const last = arr[arr.length - 1];
      const prev = last.points[last.points.length - 1];
      if (Math.hypot(p.x - prev.x, p.y - prev.y) < 0.0015) return arr;
      const next = [...arr];
      next[next.length - 1] = { ...last, points: [...last.points, p] };
      return next;
    });
  };
  const onDrawUp = () => { drawingRef.current = false; };

  // ---------- text drag ----------
  const onTextDown = (e: React.PointerEvent, id: string) => {
    e.stopPropagation();
    setSelectedText(id);
    const t = texts.find((x) => x.id === id);
    if (!t) return;
    dragTextRef.current = { id, dx: e.clientX, dy: e.clientY };
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
  };
  const onTextMove = (e: React.PointerEvent) => {
    const d = dragTextRef.current;
    if (!d) return;
    const el = canvasRef.current;
    const img = imgRef.current;
    if (!el || !img) return;
    const r = el.getBoundingClientRect();
    const L = computeLayout(img, crop, transform, frame);
    const sx = r.width / L.canvasW;
    const sy = r.height / L.canvasH;
    const dxPct = ((e.clientX - d.dx) / (L.imgW * sx)) * 100;
    const dyPct = ((e.clientY - d.dy) / (L.imgH * sy)) * 100;
    d.dx = e.clientX; d.dy = e.clientY;
    setTexts((arr) => arr.map((t) => t.id === d.id ? { ...t, x: Math.min(100, Math.max(0, t.x + dxPct)), y: Math.min(100, Math.max(0, t.y + dyPct)) } : t));
  };
  const onTextUp = () => { dragTextRef.current = null; };

  const selectedLayer = texts.find((t) => t.id === selectedText) ?? null;

  // text overlay positions (percent of full canvas)
  const textPos = (t: TextLayer) => {
    if (!layout) return { left: `${t.x}%`, top: `${t.y}%` };
    const left = ((layout.imgX + (t.x / 100) * layout.imgW) / layout.canvasW) * 100;
    const top = ((layout.imgY + (t.y / 100) * layout.imgH) / layout.canvasH) * 100;
    return { left: `${left}%`, top: `${top}%` };
  };

  // ================= RENDER =================
  if (!imageSrc || !loaded) {
    return (
      <div className="studio-bg min-h-screen">
        <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => handleFile(e.target.files?.[0])} />
        {/* nav */}
        <header className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-5 py-5">
          <LogoLockup size={42} />
          <div className="flex items-center gap-2">
            <BackendBadge className="hidden sm:inline-flex" />
            <span className="hidden rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-[12px] text-white/60 lg:block">Signature cinematic engine · Final v1.0</span>
            <UserMenu onOpenProjects={() => { refreshProjects(); setProjectsOpen(true); }} onOpenAuth={() => { setAuthMode(user ? 'login' : 'signup'); setAuthOpen(true); }} />
          </div>
        </header>

        <main className="mx-auto max-w-7xl px-5 pb-16">
          <div className="grid gap-8 lg:grid-cols-[1.05fr_0.95fr] lg:items-center">
            <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
              <div className="mb-4 flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-2 rounded-full border border-violet-400/30 bg-violet-500/10 px-3 py-1.5 text-[12px] font-medium text-violet-200">
                  <Sparkles size={14} /> 3 signature animations · 12 pro filters · AI suggestions
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300/30 bg-emerald-400/10 px-3 py-1.5 text-[12px] font-bold text-emerald-200">
                  <Check size={13} /> Option A · Finalized
                </span>
              </div>
              <h1 className="font-display text-4xl font-bold leading-[1.05] tracking-tight md:text-6xl">
                Forge any photo into a{' '}
                <span className="bg-gradient-to-r from-violet-300 via-fuchsia-300 to-cyan-300 bg-clip-text text-transparent">cinematic masterpiece.</span>
              </h1>
              <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-white/60">
                A proper browser image editor with live canvas rendering, signature cinematic animation engines — plus smart suggestions that grade your photo in one click.
              </p>
              {user ? (
                <div className="mt-5 flex items-center gap-3 rounded-2xl border border-emerald-300/25 bg-emerald-400/[0.07] p-3.5">
                  <Avatar name={user.name} avatar={user.avatar} size={40} />
                  <div className="flex-1">
                    <div className="text-[13.5px] font-bold">Welcome back, {user.name.split(' ')[0]}!</div>
                    <div className="text-[12px] text-white/55">{user.projects} projects · {user.exports} exports · {myProjects.length} in library</div>
                  </div>
                  <button onClick={() => { refreshProjects(); setProjectsOpen(true); }} className="flex items-center gap-1.5 rounded-xl bg-white/10 px-3 py-2 text-[12.5px] font-bold hover:bg-white/15">
                    <FolderOpen size={14} /> Library
                  </button>
                </div>
              ) : (
                <div className="mt-5 flex flex-col gap-2.5 rounded-2xl border border-white/12 bg-white/[0.03] p-4 sm:flex-row sm:items-center">
                  <div className="flex-1">
                    <div className="flex items-center gap-1.5 text-[13.5px] font-bold"><Crown size={15} className="text-amber-300" /> Create a free account</div>
                    <div className="mt-0.5 text-[12.5px] text-white/55">Save projects, track exports & unlock the full studio.</div>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => { setAuthMode('login'); setAuthOpen(true); }} className="rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-[13px] font-bold text-white/80 hover:text-white">Log in</button>
                    <motion.button whileTap={{ scale: 0.96 }} onClick={() => { setAuthMode('signup'); setAuthOpen(true); }} className="rounded-xl bg-gradient-to-r from-violet-500 to-fuchsia-500 px-5 py-2.5 text-[13px] font-bold text-white shadow-[0_0_24px_rgba(139,92,246,0.5)] hover:brightness-110">
                      Sign up free
                    </motion.button>
                  </div>
                </div>
              )}

              <div
                onClick={() => fileRef.current?.click()}
                onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                onDragLeave={() => setDragOver(false)}
                onDrop={(e) => { e.preventDefault(); setDragOver(false); handleFile(e.dataTransfer.files?.[0]); }}
                className={cn(
                  'group mt-7 cursor-pointer rounded-3xl border-2 border-dashed p-6 transition-all',
                  dragOver ? 'border-violet-400 bg-violet-500/10 scale-[1.01]' : 'border-white/15 bg-white/[0.03] hover:border-violet-400/60 hover:bg-violet-500/[0.06]'
                )}
              >
                <div className="flex items-center gap-4">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-fuchsia-500 shadow-lg transition-transform group-hover:scale-110">
                    <Upload size={24} className="text-white" />
                  </div>
                  <div className="flex-1">
                    <div className="font-display font-semibold">Drop an image or click to upload</div>
                    <div className="text-[13px] text-white/50">PNG · JPG · WEBP — stays 100% in your browser, never uploaded</div>
                  </div>
                  <ChevronRight className="text-white/30 transition-transform group-hover:translate-x-1" />
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-2 text-[12px] text-white/50">
                <span className="mr-1">No image handy?</span>
                {SAMPLES.slice(0, 4).map((s) => (
                  <button key={s.name} onClick={() => handleSample(s)} className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-white/70 hover:border-violet-400/50 hover:text-white">
                    Try {s.name}
                  </button>
                ))}
              </div>
            </motion.div>

            {/* right: 3 animations showcase — Option A finalized */}
            <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.15 }} className="space-y-3">
              {ANIMATIONS.map((a, i) => (
                <motion.div
                  key={a.id}
                  initial={{ opacity: 0, x: 24 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.25 + i * 0.12 }}
                  className={cn(
                    'group relative overflow-hidden rounded-3xl border p-5 backdrop-blur',
                    i === 0 ? 'border-emerald-300/40 bg-emerald-400/[0.05] shadow-[0_0_32px_rgba(16,185,129,0.18)]' : 'border-white/10 bg-white/[0.03]'
                  )}
                >
                  <div className={cn('absolute inset-x-0 top-0 h-1 bg-gradient-to-r', a.gradient)} />
                  {i === 0 && (
                    <div className="absolute right-4 top-4 flex items-center gap-1 rounded-full bg-gradient-to-r from-emerald-400 to-teal-400 px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest text-black shadow-lg">
                      <Check size={11} strokeWidth={3} /> Final · Option A
                    </div>
                  )}
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/40">{a.badge} · {a.duration} {i === 0 && <span className="text-emerald-300">· your pick</span>}</div>
                      <div className="font-display mt-1 text-xl font-bold">{a.name}</div>
                      <div className="text-[13px] font-medium text-white/60">{a.tagline}</div>
                      <p className="mt-2 max-w-md text-[13px] leading-relaxed text-white/50">{a.desc}</p>
                      {i === 0 && (
                        <button onClick={() => setShowOptionA(true)} className="mt-3 flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-500 px-3.5 py-2 text-[12.5px] font-bold text-black shadow-lg transition-all hover:brightness-110">
                          <FolderOpen size={14} /> Open project folder · 10 files
                        </button>
                      )}
                    </div>
                    <div className={cn('hidden h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br text-white shadow-lg sm:flex', a.gradient)}>
                      {a.id === 'kenburns' ? <Maximize2 size={28} /> : a.id === 'glitch' ? <Zap size={28} /> : <Sparkles size={28} />}
                    </div>
                  </div>
                </motion.div>
              ))}
              <div className="flex items-center gap-2 rounded-2xl border border-amber-300/20 bg-amber-400/[0.06] px-4 py-3 text-[12.5px] text-amber-100/80">
                <Info size={15} className="shrink-0" />
                All three engines are rendered live on &lt;canvas&gt; — recordable as WebM video from the Animate tab.
              </div>
            </motion.div>
          </div>

          {/* samples */}
          <div className="mt-12">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold">Start from a sample</h3>
              <span className="text-[12px] text-white/40">Photos via Pexels</span>
            </div>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {SAMPLES.map((s, i) => (
                <motion.button
                  key={s.url}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 + i * 0.06 }}
                  onClick={() => handleSample(s)}
                  className="group relative overflow-hidden rounded-2xl border border-white/10 text-left"
                >
                  <img src={s.url} alt={s.name} className="h-36 w-full object-cover transition-transform duration-500 group-hover:scale-110 md:h-44" loading="lazy" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent opacity-80" />
                  <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between">
                    <span className="text-[13px] font-semibold text-white">{s.name}</span>
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/15 backdrop-blur transition-all group-hover:bg-violet-500"><ImagePlus size={14} /></span>
                  </div>
                </motion.button>
              ))}
            </div>
          </div>

          {/* why pixora */}
          <div className="mt-10 rounded-3xl border border-white/10 bg-white/[0.02] p-6">
            <div className="mb-4 flex items-center gap-2">
              <Sparkles size={18} className="text-violet-300" />
              <h3 className="font-display font-semibold">Why Pixora</h3>
            </div>
            <div className="grid gap-2.5 md:grid-cols-3">
              {[
                { icon: <Clapperboard size={16} />, title: 'Live canvas engine', desc: 'Every filter, effect and animation renders in real time — what you see is exactly what you export.' },
                { icon: <Wand2 size={16} />, title: 'Pro color lab', desc: '12 one-click grades plus full manual control over light, color, grain, duotone and frames.' },
                { icon: <ShieldCheck size={16} />, title: 'Private by design', desc: 'Your photos stay in your browser. Free accounts add project saving and export history.' },
              ].map((f) => (
                <div key={f.title} className="rounded-2xl border border-white/10 bg-black/20 p-3.5">
                  <div className="flex items-center gap-2">
                    <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-violet-500/20 text-violet-200">{f.icon}</span>
                    <span className="text-[13.5px] font-bold">{f.title}</span>
                  </div>
                  <p className="mt-2 line-clamp-2 text-[12px] leading-relaxed text-white/50">{f.desc}</p>
                </div>
              ))}
            </div>
          </div>

          {/* signup CTA banner */}
          {!user && (
            <div className="relative mt-10 overflow-hidden rounded-3xl border border-violet-400/30 bg-gradient-to-br from-violet-600/25 via-fuchsia-600/15 to-cyan-500/15 p-8 text-center">
              <div className="absolute -left-10 -top-10 h-40 w-40 rounded-full bg-violet-500/30 blur-3xl" />
              <div className="absolute -bottom-10 -right-10 h-40 w-40 rounded-full bg-cyan-400/25 blur-3xl" />
              <div className="relative">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-fuchsia-500 shadow-lg"><Cloud size={24} className="text-white" /></div>
                <h3 className="font-display mt-4 text-2xl font-bold">Save every masterpiece. Free forever.</h3>
                <p className="mx-auto mt-2 max-w-md text-[13.5px] text-white/60">Join Pixora to keep your projects, track exports and sync your signature looks.</p>
                <div className="mt-5 flex flex-col justify-center gap-2 sm:flex-row">
                  <motion.button whileTap={{ scale: 0.97 }} onClick={() => { setAuthMode('signup'); setAuthOpen(true); }} className="rounded-xl bg-gradient-to-r from-violet-500 to-fuchsia-500 px-8 py-3 text-[14px] font-bold shadow-[0_0_30px_rgba(139,92,246,0.5)] hover:brightness-110">
                    Sign up free — 20 seconds
                  </motion.button>
                  <button onClick={() => { setAuthMode('login'); setAuthOpen(true); }} className="rounded-xl border border-white/20 bg-white/5 px-8 py-3 text-[14px] font-bold text-white/80 hover:text-white">
                    Log in
                  </button>
                </div>
                <div className="mt-3 flex items-center justify-center gap-1.5 text-[11.5px] text-white/40">
                  <ShieldCheck size={13} /> No credit card · Local-first demo · Cancel anytime
                </div>
              </div>
            </div>
          )}

          {/* footer */}
          <footer className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-white/10 pt-6 text-[12px] text-white/40 md:flex-row">
            <div className="flex items-center gap-2">
              <LogoMark size={22} glow={false} />
              <span className="font-display font-bold text-white/60">{BRAND.name} {BRAND.version}</span>
              <span className="hidden sm:inline">· Crafted for creators</span>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <span className="flex items-center gap-1"><ShieldCheck size={13} /> Private by design</span>
              <button
                onClick={handleDownloadPack}
                disabled={packBusy}
                title="Download ONE clean .zip (37 files, no node_modules) — unzip and upload to GitHub"
                className="flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 font-bold text-white/75 hover:border-emerald-300/50 hover:text-white disabled:opacity-60"
              >
                {packBusy ? <span className="h-3 w-3 animate-spin rounded-full border-2 border-white/30 border-t-white" /> : <Download size={13} />}
                {packBusy ? 'Zipping…' : 'GitHub Pack (.zip)'}
              </button>
              {!user ? (
                <button onClick={() => { setAuthMode('signup'); setAuthOpen(true); }} className="font-bold text-violet-300 hover:text-violet-200">Create account →</button>
              ) : (
                <span className="font-semibold text-emerald-300">Signed in as {user.name}</span>
              )}
            </div>
          </footer>
        </main>

        <AuthModal open={authOpen} mode={authMode} onMode={setAuthMode} onClose={() => setAuthOpen(false)} onSuccess={handleAuthSuccess} />
        <ProjectsDrawer
          open={projectsOpen}
          onClose={() => setProjectsOpen(false)}
          projects={myProjects}
          onLoad={handleLoadProject}
          onDelete={handleDeleteProject}
          onSaveCurrent={() => { setProjectsOpen(false); showToast('Open an image first, then save.'); }}
        />
        <OptionAFolderModal open={showOptionA} onClose={() => setShowOptionA(false)} />
        <AnimatePresence>
          {toast && (
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }} className="fixed bottom-6 left-1/2 z-[80] -translate-x-1/2">
              <div className="flex items-center gap-2 rounded-2xl border border-white/15 bg-[#14141f]/95 px-4 py-2.5 text-[13px] font-semibold shadow-2xl backdrop-blur">
                <Check size={15} className="text-emerald-300" /> {toast}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  }

  // ================= EDITOR =================
  return (
    <div className="studio-bg flex h-screen flex-col overflow-hidden">
      <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => handleFile(e.target.files?.[0])} />

      {/* ===== header ===== */}
      <header className="z-30 flex shrink-0 items-center justify-between gap-3 border-b border-white/10 bg-black/40 px-3 py-2.5 backdrop-blur-xl md:px-5">
        <div className="flex items-center gap-2.5">
          <button onClick={() => { setImageSrc(null); setLoaded(false); }} title="Back to home" className="transition-transform hover:scale-105">
            <LogoMark size={36} />
          </button>
          <div className="hidden sm:block">
            <div className="font-display flex items-center gap-1.5 text-[15px] font-bold leading-none">
              <span className="bg-gradient-to-r from-white via-violet-100 to-cyan-100 bg-clip-text text-transparent">Pixora</span>
              <span className="rounded-full border border-emerald-300/30 bg-emerald-400/10 px-1.5 py-0.5 text-[8.5px] font-bold uppercase tracking-widest text-emerald-200">Final</span>
            </div>
            <div className="mt-0.5 max-w-[180px] truncate text-[11px] text-white/45">{imageName}</div>
          </div>
          <BackendBadge className="ml-1 hidden lg:inline-flex" />
        </div>

        <div className="flex items-center gap-1.5 md:gap-2">
          <button onClick={() => fileRef.current?.click()} className="hidden items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-[12.5px] font-medium text-white/75 hover:border-white/25 hover:text-white sm:flex">
            <Upload size={14} /> New
          </button>
          <button onClick={handleSaveProject} title={user ? 'Save to My projects' : 'Sign up to save projects'} className="hidden items-center gap-1.5 rounded-xl border border-cyan-300/30 bg-cyan-400/10 px-3 py-2 text-[12.5px] font-semibold text-cyan-100 hover:bg-cyan-400/20 sm:flex">
            <Save size={14} /> Save
          </button>
          <button onClick={() => { refreshProjects(); setProjectsOpen(true); }} title="My projects" className="relative hidden items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-[12.5px] font-medium text-white/75 hover:border-white/25 hover:text-white md:flex">
            <FolderOpen size={14} /> Library
            {myProjects.length > 0 && (
              <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-violet-500 px-1 text-[10px] font-bold text-white">{myProjects.length}</span>
            )}
          </button>
          <button onClick={() => setActiveTool('more')} className={cn('hidden items-center gap-1.5 rounded-xl border px-3 py-2 text-[12.5px] font-medium lg:flex', activeTool === 'more' ? 'border-violet-400/50 bg-violet-500/20 text-white' : 'border-white/10 bg-white/5 text-white/75 hover:text-white')}>
            <Layers size={14} /> Studio
          </button>
          <button onClick={() => setActiveTool('ai')} className={cn('hidden items-center gap-1.5 rounded-xl border px-3 py-2 text-[12.5px] font-medium sm:flex', activeTool === 'ai' ? 'border-amber-300/50 bg-amber-400/15 text-amber-100' : 'border-white/10 bg-white/5 text-white/75 hover:text-white')}>
            <Lightbulb size={14} /> Suggest
          </button>
          <button onClick={resetEdits} title="Reset all edits" className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-[12.5px] font-medium text-white/75 hover:border-red-400/40 hover:text-white">
            <RefreshCw size={14} /> <span className="hidden md:inline">Reset</span>
          </button>
          <motion.button
            whileTap={{ scale: 0.96 }}
            onClick={() => setShowExport(true)}
            className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-500 to-fuchsia-500 px-4 py-2 text-[13px] font-bold text-white shadow-[0_0_24px_rgba(139,92,246,0.5)] hover:brightness-110"
          >
            <Download size={15} /> Export
          </motion.button>
          <UserMenu onOpenProjects={() => { refreshProjects(); setProjectsOpen(true); }} onOpenAuth={() => { setAuthMode(user ? 'login' : 'signup'); setAuthOpen(true); }} />
        </div>
      </header>

      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        {/* ===== left rail ===== */}
        <nav className="z-20 flex shrink-0 gap-1 overflow-x-auto border-b border-white/10 bg-black/30 p-2 backdrop-blur-xl lg:w-[84px] lg:flex-col lg:overflow-visible lg:border-b-0 lg:border-r">
          {TOOLS.map((t) => (
            <ToolRailButton key={t.id} icon={t.icon} label={t.label} active={activeTool === t.id} onClick={() => setActiveTool(t.id)} />
          ))}
          <div className="mx-1 my-1 hidden border-t border-white/10 lg:block" />
          <ToolRailButton icon={<BrainCircuit size={19} />} label="AI Lab" active={activeTool === 'ai'} accent={!stats} onClick={() => setActiveTool('ai')} />
          <ToolRailButton icon={<Layers size={19} />} label="More" active={activeTool === 'more'} onClick={() => setActiveTool('more')} />
        </nav>

        {/* ===== center ===== */}
        <main className="relative flex min-h-[40vh] min-w-0 flex-1 flex-col lg:min-h-0">
          {/* toolbar */}
          <div className="flex shrink-0 items-center justify-between gap-2 border-b border-white/[0.07] bg-black/20 px-3 py-2 md:px-4">
            <div className="flex items-center gap-1.5">
              <IconBtn title="Zoom out" onClick={() => setZoom((z) => Math.max(40, z - 10))} className="h-8 w-8"><span className="text-lg leading-none">−</span></IconBtn>
              <span className="font-mono2 w-12 text-center text-[12px] text-white/70">{zoom}%</span>
              <IconBtn title="Zoom in" onClick={() => setZoom((z) => Math.min(160, z + 10))} className="h-8 w-8"><span className="text-lg leading-none">+</span></IconBtn>
              <div className="mx-1 hidden h-5 w-px bg-white/10 sm:block" />
              <button
                onPointerDown={() => setCompare(true)} onPointerUp={() => setCompare(false)} onPointerLeave={() => setCompare(false)}
                className={cn('hidden items-center gap-1.5 rounded-xl border px-3 py-1.5 text-[12px] font-medium transition-all sm:flex', compare ? 'border-cyan-300/60 bg-cyan-400/20 text-white' : 'border-white/10 bg-white/5 text-white/70 hover:text-white')}
              >
                <Eye size={14} /> {compare ? 'Original' : 'Compare'}
              </button>
            </div>
            <div className="flex items-center gap-1.5">
              {anim !== 'none' && (
                <button onClick={() => setIsPlaying((p) => !p)} className="flex items-center gap-1.5 rounded-xl border border-violet-400/40 bg-violet-500/15 px-3 py-1.5 text-[12px] font-semibold text-violet-100">
                  {isPlaying ? <Pause size={14} /> : <Play size={14} />} {isPlaying ? 'Pause' : 'Play'} {ANIMATIONS.find((a) => a.id === anim)?.name}
                </button>
              )}
              {isRecording && (
                <div className="flex items-center gap-2 rounded-xl border border-red-400/50 bg-red-500/15 px-3 py-1.5 text-[12px] font-bold text-red-200">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-red-400" /> REC {Math.round(recProgress)}%
                </div>
              )}
              <span className="hidden font-mono2 text-[11px] text-white/35 md:block">
                {imgRef.current ? `${imgRef.current.naturalWidth}×${imgRef.current.naturalHeight}` : ''} · canvas live
              </span>
            </div>
          </div>

          {/* canvas area */}
          <div
            ref={wrapRef}
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => { e.preventDefault(); setDragOver(false); handleFile(e.dataTransfer.files?.[0]); }}
            className="checker relative flex min-h-0 flex-1 items-center justify-center overflow-auto p-4 md:p-8"
          >
            {dragOver && (
              <div className="pointer-events-none absolute inset-3 z-40 flex items-center justify-center rounded-3xl border-2 border-dashed border-violet-400 bg-violet-950/60 backdrop-blur-sm">
                <div className="text-center">
                  <Upload size={36} className="mx-auto text-violet-300" />
                  <div className="font-display mt-2 text-xl font-bold">Drop to replace image</div>
                </div>
              </div>
            )}

            <motion.div
              key={imageSrc}
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              className="relative"
              style={{ width: `${Math.min(100, zoom)}%`, maxWidth: 980, minWidth: 260 }}
            >
              <div className="pointer-events-none absolute -inset-6 rounded-[32px] bg-gradient-to-br from-violet-600/15 via-transparent to-cyan-500/10 blur-2xl" />
              <div className="relative overflow-hidden rounded-2xl border border-white/15 bg-black/60 shadow-[0_30px_80px_rgba(0,0,0,0.6)]" style={{ containerType: 'inline-size' }}>
                <canvas ref={canvasRef} className="block h-auto w-full select-none" draggable={false} />
                {/* draw + text interaction layer */}
                <div
                  className={cn('absolute inset-0 select-none', activeTool === 'draw' ? 'cursor-crosshair touch-none' : activeTool === 'text' ? 'cursor-default' : 'pointer-events-none')}
                  onPointerDown={onDrawDown} onPointerMove={onDrawMove} onPointerUp={onDrawUp} onPointerLeave={onDrawUp}
                >
                  {/* text drag handles */}
                  {texts.map((t) => {
                    const pos = textPos(t);
                    return (
                      <div
                        key={t.id}
                        onPointerDown={(e) => activeTool === 'text' && onTextDown(e, t.id)}
                        onPointerMove={onTextMove}
                        onPointerUp={onTextUp}
                        onDoubleClick={() => { setSelectedText(t.id); }}
                        className={cn(
                          'absolute whitespace-pre rounded-lg px-2 py-1 leading-tight',
                          activeTool === 'text' ? 'pointer-events-auto cursor-move' : 'pointer-events-none',
                          selectedText === t.id && activeTool === 'text' ? 'bg-violet-500/10 ring-2 ring-violet-400' : ''
                        )}
                        style={{
                          left: pos.left, top: pos.top,
                          color: t.color,
                          fontFamily: `"${t.font}", sans-serif`,
                          fontWeight: t.bold ? 800 : 600,
                          fontStyle: t.italic ? 'italic' : 'normal',
                          fontSize: `clamp(8px, ${(t.size / 1000) * 100}cqw, 120px)`,
                          opacity: t.opacity / 100,
                          transform: `translate(-50%,-50%) rotate(${t.rotation}deg)`,
                          textShadow: t.outline ? '-1px -1px 0 #000,1px -1px 0 #000,-1px 1px 0 #000,1px 1px 0 #000,0 4px 18px rgba(0,0,0,0.5)' : '0 4px 18px rgba(0,0,0,0.5)',
                        }}
                        title={activeTool === 'text' ? 'Drag to move · double-click to select' : undefined}
                      >
                        {t.text.split('\n').slice(0, 3).join('\n')}
                      </div>
                    );
                  })}
                </div>

                {/* compare badge */}
                <AnimatePresence>
                  {compare && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="pointer-events-none absolute left-3 top-3 rounded-full border border-white/20 bg-black/70 px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-white backdrop-blur">
                      Original
                    </motion.div>
                  )}
                </AnimatePresence>
                {anim === 'glitch' && isPlaying && (
                  <div className="pointer-events-none absolute inset-x-0 h-10 bg-gradient-to-b from-transparent via-cyan-300/10 to-transparent" style={{ animation: 'scanline-move 3.2s linear infinite', position: 'absolute' }} />
                )}
              </div>

              {/* under-canvas meta */}
              <div className="mt-3 flex items-center justify-between text-[11.5px] text-white/40">
                <span className="flex items-center gap-1.5">
                  <MousePointer2 size={12} />
                  {activeTool === 'draw' ? 'Paint directly on the photo — strokes bake into export.' : activeTool === 'text' ? 'Drag text to reposition · edit in right panel.' : TIPS[tipIdx]}
                </span>
                <span className="hidden font-mono2 sm:block">{presetId !== 'custom' ? PRESETS.find((p) => p.id === presetId)?.name : 'Custom grade'} · {frame !== 'none' ? frame : 'no frame'}</span>
              </div>
            </motion.div>
          </div>

          {/* bottom filmstrip */}
          <div className="shrink-0 border-t border-white/[0.07] bg-black/30 px-3 py-2 backdrop-blur-xl">
            <div className="flex items-center gap-2 overflow-x-auto">
              <button onClick={() => fileRef.current?.click()} className="flex h-14 w-20 shrink-0 flex-col items-center justify-center gap-0.5 rounded-xl border border-dashed border-white/20 bg-white/[0.03] text-white/50 hover:border-violet-400/60 hover:text-white">
                <Plus size={16} /><span className="text-[10px] font-semibold">Upload</span>
              </button>
              {SAMPLES.map((s) => (
                <button key={s.name} onClick={() => handleSample(s)} title={s.name} className={cn('relative h-14 w-20 shrink-0 overflow-hidden rounded-xl border transition-all', imageName === s.name ? 'border-violet-400 shadow-[0_0_16px_rgba(139,92,246,0.5)]' : 'border-white/10 opacity-70 hover:opacity-100')}>
                  <img src={s.url} alt={s.name} className="h-full w-full object-cover" loading="lazy" />
                </button>
              ))}
              <div className="ml-auto hidden shrink-0 items-center gap-2 pl-3 md:flex">
                <span className="text-[11px] text-white/35">Quick grade:</span>
                {PRESETS.slice(1, 6).map((p) => (
                  <button key={p.id} onClick={() => applyPreset(p.id)} className={cn('rounded-lg border px-2.5 py-1.5 text-[11.5px] font-medium', presetId === p.id ? 'border-violet-400/60 bg-violet-500/20 text-white' : 'border-white/10 bg-white/5 text-white/60 hover:text-white')}>
                    {p.name}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </main>

        {/* ===== right panel ===== */}
        <aside className="z-20 flex max-h-[46vh] min-h-0 w-full shrink-0 flex-col border-t border-white/10 bg-[#0c0c16]/95 backdrop-blur-xl lg:max-h-none lg:w-[352px] lg:border-l lg:border-t-0">
          {/* histogram header */}
          <div className="shrink-0 border-b border-white/[0.07] p-3.5 pb-3">
            <div className="flex items-center gap-3">
              <canvas ref={histRef} width={220} height={64} className="h-14 w-[130px] shrink-0 rounded-xl border border-white/10 bg-black/40" />
              <div className="min-w-0 flex-1">
                <div className="truncate text-[13px] font-semibold">{imageName}</div>
                <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-white/45">
                  <span className={cn('h-1.5 w-1.5 rounded-full', anim !== 'none' && isPlaying ? 'animate-pulse bg-emerald-400' : 'bg-white/25')} />
                  {anim === 'none' ? 'Still mode' : `${ANIMATIONS.find((a) => a.id === anim)?.name} · ${isPlaying ? 'live' : 'paused'}`}
                </div>
                <div className="mt-1.5 flex gap-1">
                  <button onClick={analyze} className="flex items-center gap-1 rounded-lg bg-violet-500/20 px-2 py-1 text-[11px] font-semibold text-violet-100 hover:bg-violet-500/30">
                    <BrainCircuit size={12} /> {analyzing ? 'Analyzing…' : stats ? 'Re-analyze' : 'Analyze'}
                  </button>
                  <button onClick={() => setActiveTool('ai')} className="rounded-lg border border-white/10 px-2 py-1 text-[11px] text-white/60 hover:text-white">AI Lab</button>
                </div>
              </div>
            </div>
          </div>

          {/* scrollable controls */}
          <div className="min-h-0 flex-1 overflow-y-auto p-3.5">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTool}
                initial={{ opacity: 0, x: 14 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                transition={{ duration: 0.18 }}
                className="space-y-3 pb-4"
              >
                {activeTool === 'adjust' && (
                  <>
                    <PanelSection title="Light" right={<button onClick={() => setAdjust({ ...DEFAULT_ADJUST })} className="text-[11px] text-white/40 hover:text-white">Reset</button>}>
                      <SliderRow label="Brightness" value={adjust.brightness} min={0} max={200} onChange={(v) => updateAdjust('brightness', v)} />
                      <SliderRow label="Exposure" value={adjust.exposure} min={-100} max={100} onChange={(v) => updateAdjust('exposure', v)} format={(v) => `${v > 0 ? '+' : ''}${v}`} />
                      <SliderRow label="Contrast" value={adjust.contrast} min={0} max={200} onChange={(v) => updateAdjust('contrast', v)} />
                    </PanelSection>
                    <PanelSection title="Color">
                      <SliderRow label="Saturation" value={adjust.saturate} min={0} max={200} onChange={(v) => updateAdjust('saturate', v)} />
                      <SliderRow label="Hue shift" value={adjust.hue} min={-180} max={180} onChange={(v) => updateAdjust('hue', v)} format={(v) => `${v}°`} />
                      <SliderRow label="Grayscale" value={adjust.grayscale} min={0} max={100} onChange={(v) => updateAdjust('grayscale', v)} format={(v) => `${v}%`} />
                      <SliderRow label="Sepia" value={adjust.sepia} min={0} max={100} onChange={(v) => updateAdjust('sepia', v)} format={(v) => `${v}%`} />
                      <SliderRow label="Invert" value={adjust.invert} min={0} max={100} onChange={(v) => updateAdjust('invert', v)} format={(v) => `${v}%`} />
                    </PanelSection>
                    <PanelSection title="Optics">
                      <SliderRow label="Blur" value={adjust.blur} min={0} max={10} step={0.1} onChange={(v) => updateAdjust('blur', v)} format={(v) => `${v.toFixed(1)}px`} />
                    </PanelSection>
                  </>
                )}

                {activeTool === 'filters' && (
                  <PanelSection title={`Filters · ${PRESETS.length} looks`} right={<span className="text-[11px] text-white/40">1-click grades</span>}>
                    <div className="grid grid-cols-2 gap-2.5">
                      {PRESETS.map((p) => (
                        <motion.button
                          key={p.id}
                          whileTap={{ scale: 0.96 }}
                          onClick={() => applyPreset(p.id)}
                          className={cn(
                            'group overflow-hidden rounded-2xl border text-left transition-all',
                            presetId === p.id ? 'border-violet-400 shadow-[0_0_20px_rgba(139,92,246,0.4)]' : 'border-white/10 hover:border-white/30'
                          )}
                        >
                          <div className="relative h-20 overflow-hidden bg-black">
                            {imageSrc && <img src={imageSrc} alt="" className="h-full w-full object-cover" style={{ filter: p.css === 'none' ? undefined : p.css }} />}
                            {presetId === p.id && (
                              <span className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-violet-500"><Check size={12} /></span>
                            )}
                          </div>
                          <div className="bg-white/[0.04] px-2.5 py-2">
                            <div className="flex items-center justify-between">
                              <span className="text-[12.5px] font-semibold">{p.name}</span>
                              <span className="rounded-md bg-white/10 px-1.5 py-0.5 text-[9.5px] font-bold uppercase tracking-wider text-white/55">{p.tag}</span>
                            </div>
                            <div className="mt-0.5 text-[11px] text-white/45">{p.desc}</div>
                          </div>
                        </motion.button>
                      ))}
                    </div>
                  </PanelSection>
                )}

                {activeTool === 'effects' && (
                  <>
                    <PanelSection title="Atmosphere">
                      <SliderRow label="Vignette" value={fx.vignette} min={0} max={100} onChange={(v) => updateFx('vignette', v)} format={(v) => `${v}%`} />
                      <SliderRow label="Film grain" value={fx.grain} min={0} max={100} onChange={(v) => updateFx('grain', v)} format={(v) => `${v}%`} />
                      <SliderRow label="Fade" value={fx.fade} min={0} max={100} onChange={(v) => updateFx('fade', v)} format={(v) => `${v}%`} />
                      <SliderRow label="Clarity" value={fx.clarity} min={-100} max={100} onChange={(v) => updateFx('clarity', v)} format={(v) => `${v > 0 ? '+' : ''}${v}`} />
                    </PanelSection>
                    <PanelSection title="Distort">
                      <SliderRow label="Pixelate" value={fx.pixelate} min={0} max={40} onChange={(v) => updateFx('pixelate', v)} />
                      <SliderRow label="Glitch" value={fx.glitch} min={0} max={100} onChange={(v) => updateFx('glitch', v)} format={(v) => `${v}%`} />
                      <p className="mt-1 text-[11px] leading-relaxed text-white/40">Tip: Glitch pairs best with the animated <button className="text-fuchsia-300 underline" onClick={() => { setActiveTool('animate'); setAnim('glitch'); }}>Cyber Glitch engine</button>.</p>
                    </PanelSection>
                    <PanelSection title="Duotone">
                      <div className="grid grid-cols-4 gap-2">
                        {DUOTONES.map((d) => (
                          <button key={d.id} onClick={() => updateFx('duotone', d.id)} className={cn('group rounded-xl border p-1 transition-all', fx.duotone === d.id ? 'border-violet-400 shadow-[0_0_14px_rgba(139,92,246,0.5)]' : 'border-white/10 hover:border-white/30')}>
                            <span className="block h-9 rounded-lg" style={{ background: d.css }} />
                            <span className="mt-1 block text-center text-[10px] font-medium text-white/60">{d.name}</span>
                          </button>
                        ))}
                      </div>
                    </PanelSection>
                  </>
                )}

                {activeTool === 'animate' && (
                  <>
                    <PanelSection title="Signature engines · 3" right={<span className="rounded-full bg-emerald-400/15 px-2 py-0.5 text-[10px] font-bold text-emerald-200">CANVAS LIVE</span>}>
                      <div className="grid grid-cols-4 gap-1.5">
                        <ChipButton active={anim === 'none'} onClick={() => setAnim('none')} className="col-span-1">Still</ChipButton>
                        {ANIMATIONS.map((a) => (
                          <ChipButton key={a.id} active={anim === a.id} onClick={() => { setAnim(a.id); setIsPlaying(true); }}>{a.name.split(' ')[0]}</ChipButton>
                        ))}
                      </div>
                    </PanelSection>

                    {ANIMATIONS.map((a, ai) => (
                      <div key={a.id} className={cn('overflow-hidden rounded-2xl border transition-all', anim === a.id ? 'border-violet-400/60 bg-violet-500/[0.07] shadow-[0_0_28px_rgba(139,92,246,0.25)]' : ai === 0 ? 'border-emerald-300/30 bg-emerald-400/[0.04]' : 'border-white/10 bg-white/[0.03]')}>
                        <div className={cn('h-1 bg-gradient-to-r', a.gradient)} />
                        <div className="p-3.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-white/40">{a.badge} · {a.duration}</span>
                            <span className="flex items-center gap-1.5">
                              {ai === 0 && <span className="rounded-full bg-gradient-to-r from-emerald-400 to-teal-400 px-2 py-0.5 text-[9px] font-bold uppercase tracking-widest text-black">Final · A</span>}
                              {anim === a.id && <span className="flex items-center gap-1 text-[11px] font-bold text-emerald-300"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />ACTIVE</span>}
                            </span>
                          </div>
                          <div className="font-display mt-1 text-[16px] font-bold">{a.name} {ai === 0 && <span className="text-[11px] font-semibold text-emerald-300">— your finalized pick</span>}</div>
                          <div className="text-[12px] text-white/55">{a.tagline}</div>
                          <ul className="mt-2 space-y-1">
                            {a.howto.map((h) => (
                              <li key={h} className="flex items-start gap-1.5 text-[11.5px] text-white/50"><Check size={12} className="mt-0.5 shrink-0 text-emerald-300" />{h}</li>
                            ))}
                          </ul>
                          <button
                            onClick={() => { setAnim(anim === a.id ? 'none' : a.id); setIsPlaying(true); }}
                            className={cn('mt-3 w-full rounded-xl py-2 text-[12.5px] font-bold transition-all', anim === a.id ? 'bg-white/10 text-white hover:bg-white/15' : 'bg-gradient-to-r text-white hover:brightness-110', a.gradient)}
                          >
                            {anim === a.id ? 'Disable engine' : `Preview ${a.name}`}
                          </button>
                        </div>
                      </div>
                    ))}

                    <PanelSection title="Playback">
                      <SliderRow label="Intensity" value={animIntensity} min={0} max={100} onChange={setAnimIntensity} format={(v) => `${v}%`} />
                      <div className="mt-2 grid grid-cols-2 gap-2">
                        <button onClick={() => setIsPlaying((p) => !p)} disabled={anim === 'none'} className="flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/5 py-2.5 text-[12.5px] font-semibold disabled:opacity-40">
                          {isPlaying ? <Pause size={14} /> : <Play size={14} />} {isPlaying ? 'Pause' : 'Play'}
                        </button>
                        <button onClick={recordVideo} disabled={isRecording} className="flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-red-500 to-orange-500 py-2.5 text-[12.5px] font-bold text-white disabled:opacity-50">
                          <Video size={14} /> {isRecording ? `${Math.round(recProgress)}%` : 'Record 4s'}
                        </button>
                      </div>
                      {isRecording && (
                        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
                          <div className="h-full bg-gradient-to-r from-red-400 to-orange-400 transition-all" style={{ width: `${recProgress}%` }} />
                        </div>
                      )}
                      <p className="mt-2 text-[11px] text-white/40">Records the live canvas to <span className="font-mono2 text-white/70">.webm</span> — ready for Reels, X and Discord.</p>
                    </PanelSection>
                  </>
                )}

                {activeTool === 'transform' && (
                  <>
                    <PanelSection title="Rotate & flip">
                      <div className="flex gap-2">
                        <IconBtn onClick={() => setTransform((t) => ({ ...t, rotate: (t.rotate - 90 + 360) % 360 }))} title="Rotate left"><RotateCcw size={17} /></IconBtn>
                        <IconBtn onClick={() => setTransform((t) => ({ ...t, rotate: (t.rotate + 90) % 360 }))} title="Rotate right"><RotateCw size={17} /></IconBtn>
                        <IconBtn active={transform.flipH} onClick={() => setTransform((t) => ({ ...t, flipH: !t.flipH }))} title="Flip horizontal"><FlipHorizontal2 size={17} /></IconBtn>
                        <IconBtn active={transform.flipV} onClick={() => setTransform((t) => ({ ...t, flipV: !t.flipV }))} title="Flip vertical"><FlipVertical2 size={17} /></IconBtn>
                        <div className="ml-auto flex items-center rounded-xl border border-white/10 bg-white/5 px-2.5 font-mono2 text-[12px] text-white/60">{transform.rotate}°</div>
                      </div>
                      <div className="mt-2">
                        <SliderRow label="Straighten" value={transform.straighten} min={-10} max={10} step={0.1} onChange={(v) => setTransform((t) => ({ ...t, straighten: v }))} format={(v) => `${v.toFixed(1)}°`} />
                      </div>
                    </PanelSection>
                    <PanelSection title="Crop aspect">
                      <div className="grid grid-cols-3 gap-1.5">
                        {[
                          { id: 'free', label: 'Free' }, { id: '1:1', label: '1:1' }, { id: '4:5', label: '4:5' },
                          { id: '3:2', label: '3:2' }, { id: '16:9', label: '16:9' }, { id: '9:16', label: '9:16' },
                        ].map((c) => (
                          <ChipButton key={c.id} active={crop === c.id} onClick={() => setCrop(c.id)}>{c.label}</ChipButton>
                        ))}
                      </div>
                      <p className="mt-2 text-[11px] text-white/40">Center-crop is non-destructive — switch back to Free anytime.</p>
                    </PanelSection>
                  </>
                )}

                {activeTool === 'text' && (
                  <>
                    <button onClick={addText} className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-violet-500 to-fuchsia-500 py-3 text-[13.5px] font-bold shadow-[0_0_24px_rgba(139,92,246,0.4)] hover:brightness-110">
                      <Plus size={16} /> Add text layer
                    </button>
                    {texts.length === 0 && <EmptyHint>No text yet — add your first headline, watermark or meme caption.</EmptyHint>}
                    {texts.length > 0 && (
                      <PanelSection title={`Layers · ${texts.length}`}>
                        <div className="space-y-1.5">
                          {texts.map((t) => (
                            <div key={t.id} className={cn('flex items-center gap-2 rounded-xl border p-2', selectedText === t.id ? 'border-violet-400/60 bg-violet-500/10' : 'border-white/10 bg-white/[0.03]')}>
                              <button onClick={() => setSelectedText(t.id)} className="min-w-0 flex-1 truncate text-left text-[12.5px] font-medium">{t.text.split('\n')[0] || '(empty)'}</button>
                              <button onClick={() => { setTexts((arr) => arr.filter((x) => x.id !== t.id)); if (selectedText === t.id) setSelectedText(null); }} className="text-white/40 hover:text-red-300"><Trash2 size={14} /></button>
                            </div>
                          ))}
                        </div>
                      </PanelSection>
                    )}
                    {selectedLayer && (
                      <PanelSection title="Edit selected">
                        <textarea
                          value={selectedLayer.text}
                          onChange={(e) => setTexts((arr) => arr.map((t) => t.id === selectedLayer.id ? { ...t, text: e.target.value } : t))}
                          rows={2}
                          className="w-full rounded-xl border border-white/15 bg-black/40 p-2.5 text-[13px] outline-none focus:border-violet-400"
                        />
                        <div className="mt-2 grid grid-cols-2 gap-2">
                          <label className="text-[11px] text-white/50">Font
                            <select value={selectedLayer.font} onChange={(e) => setTexts((arr) => arr.map((t) => t.id === selectedLayer.id ? { ...t, font: e.target.value } : t))} className="mt-1 w-full rounded-lg border border-white/15 bg-black/50 p-2 text-[12px] text-white">
                              {FONTS.map((f) => <option key={f} value={f}>{f}</option>)}
                            </select>
                          </label>
                          <label className="text-[11px] text-white/50">Color
                            <div className="mt-1 flex items-center gap-2 rounded-lg border border-white/15 bg-black/50 p-1.5">
                              <input type="color" value={selectedLayer.color} onChange={(e) => setTexts((arr) => arr.map((t) => t.id === selectedLayer.id ? { ...t, color: e.target.value } : t))} className="h-7 w-10" />
                              <span className="font-mono2 text-[11px]">{selectedLayer.color}</span>
                            </div>
                          </label>
                        </div>
                        <div className="mt-2">
                          <SliderRow label="Size" value={selectedLayer.size} min={16} max={180} onChange={(v) => setTexts((arr) => arr.map((t) => t.id === selectedLayer.id ? { ...t, size: v } : t))} />
                          <SliderRow label="Opacity" value={selectedLayer.opacity} min={10} max={100} onChange={(v) => setTexts((arr) => arr.map((t) => t.id === selectedLayer.id ? { ...t, opacity: v } : t))} format={(v) => `${v}%`} />
                          <SliderRow label="Rotation" value={selectedLayer.rotation} min={-45} max={45} onChange={(v) => setTexts((arr) => arr.map((t) => t.id === selectedLayer.id ? { ...t, rotation: v } : t))} format={(v) => `${v}°`} />
                          <SliderRow label="Position X" value={selectedLayer.x} min={0} max={100} onChange={(v) => setTexts((arr) => arr.map((t) => t.id === selectedLayer.id ? { ...t, x: v } : t))} format={(v) => `${Math.round(v)}%`} />
                          <SliderRow label="Position Y" value={selectedLayer.y} min={0} max={100} onChange={(v) => setTexts((arr) => arr.map((t) => t.id === selectedLayer.id ? { ...t, y: v } : t))} format={(v) => `${Math.round(v)}%`} />
                        </div>
                        <div className="mt-1 flex gap-1.5">
                          <ChipButton active={selectedLayer.bold} onClick={() => setTexts((arr) => arr.map((t) => t.id === selectedLayer.id ? { ...t, bold: !t.bold } : t))} className="flex-1 font-extrabold">B</ChipButton>
                          <ChipButton active={selectedLayer.italic} onClick={() => setTexts((arr) => arr.map((t) => t.id === selectedLayer.id ? { ...t, italic: !t.italic } : t))} className="flex-1 italic">I</ChipButton>
                          <ChipButton active={selectedLayer.outline} onClick={() => setTexts((arr) => arr.map((t) => t.id === selectedLayer.id ? { ...t, outline: !t.outline } : t))} className="flex-1">Outline</ChipButton>
                        </div>
                      </PanelSection>
                    )}
                  </>
                )}

                {activeTool === 'draw' && (
                  <>
                    <PanelSection title="Brush" right={<span className="rounded-full bg-pink-400/15 px-2 py-0.5 text-[10px] font-bold text-pink-200">PAINT MODE</span>}>
                      <div className="flex flex-wrap gap-2">
                        {['#ffffff', '#000000', '#f472b6', '#8b5cf6', '#22d3ee', '#a3e635', '#fbbf24', '#ef4444'].map((c) => (
                          <button key={c} onClick={() => setBrush((b) => ({ ...b, color: c, eraser: false }))} className={cn('h-8 w-8 rounded-xl border-2 transition-all', brush.color === c && !brush.eraser ? 'scale-110 border-white shadow-lg' : 'border-white/15')} style={{ background: c }} />
                        ))}
                        <label className="flex h-8 w-12 items-center justify-center overflow-hidden rounded-xl border border-white/15 bg-white/5">
                          <input type="color" value={brush.color} onChange={(e) => setBrush((b) => ({ ...b, color: e.target.value, eraser: false }))} className="h-8 w-12 cursor-pointer" />
                        </label>
                      </div>
                      <div className="mt-2">
                        <SliderRow label="Brush size" value={brush.size} min={2} max={60} onChange={(v) => setBrush((b) => ({ ...b, size: v }))} format={(v) => `${v}px`} />
                      </div>
                      <div className="mt-1 grid grid-cols-3 gap-1.5">
                        <ChipButton active={!brush.eraser} onClick={() => setBrush((b) => ({ ...b, eraser: false }))}>Brush</ChipButton>
                        <ChipButton active={brush.eraser} onClick={() => setBrush((b) => ({ ...b, eraser: true }))}><span className="flex items-center gap-1"><Eraser size={12} />Erase</span></ChipButton>
                        <ChipButton onClick={() => setStrokes([])}>Clear</ChipButton>
                      </div>
                    </PanelSection>
                    <PanelSection title={`Strokes · ${strokes.length}`}>
                      <div className="flex gap-1.5">
                        <button onClick={() => setStrokes((s) => s.slice(0, -1))} disabled={!strokes.length} className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/5 py-2 text-[12px] font-semibold disabled:opacity-40">
                          <Undo2 size={14} /> Undo stroke
                        </button>
                        <button onClick={() => setStrokes([])} disabled={!strokes.length} className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/5 py-2 text-[12px] font-semibold disabled:opacity-40">
                          <Trash2 size={14} /> Clear all
                        </button>
                      </div>
                      <p className="mt-2 text-[11px] text-white/40">Strokes are vector-stored — they stay crisp at any export size.</p>
                    </PanelSection>
                  </>
                )}

                {activeTool === 'frame' && (
                  <PanelSection title="Frames">
                    <div className="grid grid-cols-2 gap-2">
                      {[
                        { id: 'none', name: 'No frame', swatch: 'bg-white/10' },
                        { id: 'border', name: 'Gallery border', swatch: 'bg-gradient-to-br from-white to-white/40' },
                        { id: 'polaroid', name: 'Polaroid', swatch: 'bg-[#f7f5ef]' },
                        { id: 'film', name: 'Film strip', swatch: 'bg-black border border-white/30' },
                        { id: 'rounded', name: 'Rounded', swatch: 'bg-gradient-to-br from-violet-500 to-cyan-400' },
                        { id: 'glow', name: 'Neon glow', swatch: 'bg-violet-600 shadow-[0_0_16px_#8b5cf6]' },
                      ].map((f) => (
                        <button key={f.id} onClick={() => setFrame(f.id as FrameId)} className={cn('rounded-2xl border p-2.5 text-left transition-all', frame === f.id ? 'border-violet-400 bg-violet-500/10 shadow-[0_0_18px_rgba(139,92,246,0.35)]' : 'border-white/10 bg-white/[0.03] hover:border-white/30')}>
                          <span className={cn('block h-12 rounded-xl', f.swatch)} />
                          <span className="mt-1.5 flex items-center justify-between text-[12px] font-semibold">{f.name}{frame === f.id && <Check size={13} className="text-violet-300" />}</span>
                        </button>
                      ))}
                    </div>
                  </PanelSection>
                )}

                {activeTool === 'ai' && (
                  <>
                    <PanelSection title="Image intelligence" right={stats ? <span className="rounded-full bg-emerald-400/15 px-2 py-0.5 text-[10px] font-bold text-emerald-200">{stats.mood}</span> : undefined}>
                      {!stats ? (
                        <div className="text-center">
                          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 shadow-lg">
                            <BrainCircuit size={26} className="text-white" />
                          </div>
                          <p className="mt-3 text-[13px] leading-relaxed text-white/60">Analyze tone, contrast and color cast — then get one-click fixes tuned to this exact photo.</p>
                          <button onClick={analyze} disabled={analyzing} className="mt-3 w-full rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 py-2.5 text-[13px] font-bold text-black hover:brightness-110 disabled:opacity-60">
                            {analyzing ? 'Scanning pixels…' : 'Analyze this photo'}
                          </button>
                        </div>
                      ) : (
                        <div className="space-y-2.5">
                          <div className="grid grid-cols-2 gap-2.5">
                            <StatBar label="Brightness" value={stats.brightness} color="#fbbf24" />
                            <StatBar label="Contrast" value={stats.contrast} color="#8b5cf6" />
                            <StatBar label="Saturation" value={stats.saturation} color="#22d3ee" />
                            <div>
                              <div className="mb-1 flex justify-between text-[11px]"><span className="text-white/55">Warmth</span><span className="font-mono2 text-white/85">{stats.warmth > 0 ? '+' : ''}{stats.warmth}</span></div>
                              <div className="relative h-1.5 overflow-hidden rounded-full bg-white/10">
                                <div className="absolute left-1/2 top-0 h-full w-px bg-white/40" />
                                <div className="absolute top-0 h-full rounded-full bg-gradient-to-r from-cyan-400 to-orange-400" style={{ left: `${50 + Math.min(50, Math.max(-50, stats.warmth / 2))}%`, width: `${Math.abs(stats.warmth) / 2}%`, transform: stats.warmth < 0 ? 'translateX(-100%)' : undefined }} />
                              </div>
                            </div>
                          </div>
                          <button onClick={analyze} className="w-full rounded-xl border border-white/15 bg-white/5 py-2 text-[12px] font-semibold hover:bg-white/10">
                            {analyzing ? 'Scanning…' : 'Re-scan after edits'}
                          </button>
                        </div>
                      )}
                    </PanelSection>

                    {suggestions.length > 0 && (
                      <PanelSection title={`Suggested fixes · ${suggestions.length}`}>
                        <div className="space-y-2">
                          {suggestions.map((s, i) => (
                            <motion.div key={s.title} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }} className="rounded-2xl border border-amber-200/15 bg-gradient-to-br from-amber-400/[0.07] to-orange-500/[0.05] p-3">
                              <div className="flex items-center gap-2">
                                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-400/20 text-amber-200">{s.icon}</span>
                                <span className="text-[13px] font-bold">{s.title}</span>
                              </div>
                              <p className="mt-1.5 text-[12px] leading-relaxed text-white/55">{s.desc}</p>
                              <button onClick={() => applySuggestion(s)} className="mt-2.5 w-full rounded-xl bg-white/10 py-2 text-[12px] font-bold hover:bg-amber-400 hover:text-black">
                                Apply fix
                              </button>
                            </motion.div>
                          ))}
                        </div>
                      </PanelSection>
                    )}

                    <PanelSection title="How to make it better">
                      <div className="space-y-2">
                        {[
                          { t: 'Remove the background', d: 'Next upgrade: one-click AI cutout. For now, use Duotone + Vignette to isolate subjects.', icon: <Crop size={14} /> },
                          { t: 'Batch your look', d: 'Love this grade? Screenshot your Adjust values — preset codes are on the roadmap.', icon: <Film size={14} /> },
                          { t: 'Animate for reach', d: 'Still posts get scrolled past. Record Cinematic Drift as WebM for 3x attention.', icon: <Clapperboard size={14} /> },
                        ].map((x) => (
                          <div key={x.t} className="flex gap-2.5 rounded-xl border border-white/10 bg-white/[0.03] p-2.5">
                            <span className="mt-0.5 text-violet-300">{x.icon}</span>
                            <div><div className="text-[12.5px] font-semibold">{x.t}</div><div className="text-[11.5px] leading-relaxed text-white/50">{x.d}</div></div>
                          </div>
                        ))}
                      </div>
                      <button onClick={() => setActiveTool('more')} className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-white/20 py-2.5 text-[12px] font-semibold text-white/70 hover:text-white">
                        See full roadmap <ChevronRight size={14} />
                      </button>
                    </PanelSection>
                  </>
                )}

                {activeTool === 'more' && (
                  <>
                    <div className="rounded-2xl border border-emerald-300/25 bg-emerald-400/[0.05] p-3.5">
                      <div className="flex items-center gap-2 text-[13px] font-bold text-emerald-200">
                        <FolderOpen size={15} /> Publishing to GitHub?
                      </div>
                      <p className="mt-1 text-[12px] leading-relaxed text-white/55">
                        GitHub's website rejects full project folders (8,700+ files in <span className="font-mono2 text-[11px]">node_modules/</span>).
                        Download one clean .zip instead — {PACK_META.fileCount} files, zero junk.
                      </p>
                      <button
                        onClick={handleDownloadPack}
                        disabled={packBusy}
                        className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-500 py-2.5 text-[12.5px] font-bold text-black hover:brightness-110 disabled:opacity-60"
                      >
                        {packBusy ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-black/30 border-t-black" /> : <Download size={14} />}
                        {packBusy ? 'Zipping…' : `Download ${PACK_META.name}`}
                      </button>
                      <p className="mt-1.5 text-center text-[11px] text-white/35">Unzip → drag into github.com, or push with git CLI</p>
                    </div>
                    <div className="grid grid-cols-2 gap-1 rounded-2xl border border-white/10 bg-black/40 p-1">
                      {([
                        { id: 'roadmap', label: 'Roadmap' },
                        { id: 'backend', label: 'Backend' },
                      ] as const).map((t) => (
                        <button
                          key={t.id}
                          onClick={() => setMoreTab(t.id)}
                          className={cn(
                            'rounded-xl py-2 text-[12.5px] font-bold transition-all',
                            moreTab === t.id
                              ? 'bg-gradient-to-r from-violet-500 to-fuchsia-500 text-white shadow-[0_0_16px_rgba(139,92,246,0.45)]'
                              : 'text-white/50 hover:text-white'
                          )}
                        >
                          {t.label}
                        </button>
                      ))}
                    </div>

                    {moreTab === 'roadmap' && (
                      <PanelSection title={`Roadmap · what to build next`} right={<span className="text-[11px] text-white/40">vote below</span>}>
                        <div className="space-y-2">
                          {ROADMAP.map((r) => {
                            const count = r.votes + (votes[r.id] ?? 0);
                            return (
                              <div key={r.id} className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
                                <div className="flex items-start justify-between gap-2">
                                  <div className="text-[13px] font-bold">{r.title}</div>
                                  <button
                                    onClick={() => {
                                      if (voted[r.id]) return;
                                      setVoted((v) => ({ ...v, [r.id]: true }));
                                      setVoted((v) => ({ ...v, [r.id]: true }));
                                      setVotes((v) => ({ ...v, [r.id]: (v[r.id] ?? 0) + 1 }));
                                    }}
                                    className={cn('flex shrink-0 items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-bold', voted[r.id] ? 'border-emerald-300/50 bg-emerald-400/15 text-emerald-200' : 'border-white/15 text-white/60 hover:text-white')}
                                  >
                                    <ChevronUp size={12} /> {count}
                                  </button>
                                </div>
                                <p className="mt-1 text-[12px] leading-relaxed text-white/55">{r.desc}</p>
                                <div className="mt-2 flex flex-wrap gap-1.5">
                                  <span className="font-mono2 rounded-md bg-cyan-400/10 px-1.5 py-0.5 text-[10px] text-cyan-200">{r.stack}</span>
                                  <span className={cn('rounded-md px-1.5 py-0.5 text-[10px] font-bold', r.impact === 'High' ? 'bg-emerald-400/15 text-emerald-200' : r.impact === 'Medium' ? 'bg-amber-400/15 text-amber-200' : 'bg-violet-400/15 text-violet-200')}>{r.impact} impact</span>
                                  <span className="rounded-md bg-white/10 px-1.5 py-0.5 text-[10px] text-white/55">{r.effort}</span>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </PanelSection>
                    )}

                    {moreTab === 'backend' && <BackendPanel />}
                  </>
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </aside>
      </div>

      {/* ===== export modal ===== */}
      <AnimatePresence>
        {showExport && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
            onClick={() => setShowExport(false)}
          >
            <motion.div
              initial={{ scale: 0.94, y: 16 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.96, y: 10 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md overflow-hidden rounded-3xl border border-white/15 bg-[#101018] shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-white/10 p-5 pb-4">
                <div>
                  <div className="font-display text-lg font-bold">Export masterpiece</div>
                  <div className="text-[12px] text-white/50">{canvasRef.current?.width} × {canvasRef.current?.height}px · {anim !== 'none' ? 'animation available' : 'still image'}</div>
                </div>
                <button onClick={() => setShowExport(false)} className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 hover:bg-white/20"><X size={16} /></button>
              </div>
              <div className="space-y-2.5 p-5">
                {[
                  { id: 'png', name: 'PNG — lossless', desc: 'Best quality, larger file. For print & portfolios.', icon: <FileImage size={18} /> },
                  { id: 'jpeg', name: 'JPG — balanced', desc: 'Small file, great for web & social uploads.', icon: <ImagePlus size={18} /> },
                  { id: 'webp', name: 'WEBP — modern', desc: 'Tiny + sharp. Best for sites and sharing.', icon: <Zap size={18} /> },
                ].map((f) => (
                  <button key={f.id} onClick={() => download(f.id as 'png' | 'jpeg' | 'webp')} className="group flex w-full items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-3.5 text-left hover:border-violet-400/50 hover:bg-violet-500/10">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-white/70 group-hover:bg-violet-500 group-hover:text-white">{f.icon}</span>
                    <span className="flex-1"><span className="block text-[13.5px] font-bold">{f.name}</span><span className="block text-[12px] text-white/50">{f.desc}</span></span>
                    <Download size={16} className="text-white/30 group-hover:text-white" />
                  </button>
                ))}
                <button onClick={() => { setShowExport(false); recordVideo(); }} className="group flex w-full items-center gap-3 rounded-2xl border border-red-400/30 bg-gradient-to-r from-red-500/10 to-orange-500/10 p-3.5 text-left hover:border-red-400/60">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-red-500 to-orange-500 text-white"><Video size={18} /></span>
                  <span className="flex-1"><span className="block text-[13.5px] font-bold">WEBM — animated {anim === 'none' ? '(pick an engine first)' : ''}</span><span className="block text-[12px] text-white/50">4-second capture of the live canvas animation.</span></span>
                </button>
                <p className="pt-1 text-center text-[11px] text-white/35">Renders at full canvas resolution with all text, strokes & frames baked in.</p>
                {!user && (
                  <button onClick={() => { setShowExport(false); setAuthMode('signup'); setAuthOpen(true); }} className="w-full rounded-xl border border-dashed border-violet-400/40 bg-violet-500/10 py-2.5 text-[12.5px] font-bold text-violet-200 hover:bg-violet-500/20">
                    Sign up free to track export history
                  </button>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ===== auth + projects + toast ===== */}
      <AuthModal open={authOpen} mode={authMode} onMode={setAuthMode} onClose={() => setAuthOpen(false)} onSuccess={handleAuthSuccess} />
      <ProjectsDrawer
        open={projectsOpen}
        onClose={() => setProjectsOpen(false)}
        projects={myProjects}
        onLoad={handleLoadProject}
        onDelete={handleDeleteProject}
        onSaveCurrent={handleSaveProject}
      />
      <OptionAFolderModal open={showOptionA} onClose={() => setShowOptionA(false)} />
      <AnimatePresence>
        {toast && (
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }} className="fixed bottom-6 left-1/2 z-[80] -translate-x-1/2">
            <div className="flex items-center gap-2 rounded-2xl border border-white/15 bg-[#14141f]/95 px-4 py-2.5 text-[13px] font-semibold shadow-2xl backdrop-blur">
              <Check size={15} className="text-emerald-300" /> {toast}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <StudioApp />
    </AuthProvider>
  );
}
