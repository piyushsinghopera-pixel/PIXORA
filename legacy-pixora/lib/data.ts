export interface Adjustments {
  brightness: number; // 0-200 (100 default)
  contrast: number;   // 0-200
  saturate: number;   // 0-200
  grayscale: number;  // 0-100
  sepia: number;      // 0-100
  hue: number;        // -180..180
  blur: number;       // 0-10
  invert: number;     // 0-100
  exposure: number;   // -100..100 (mapped to brightness overlay)
}

export interface FxState {
  vignette: number;   // 0-100
  grain: number;      // 0-100
  pixelate: number;   // 0-40
  glitch: number;     // 0-100
  fade: number;       // 0-100
  duotone: string;    // id or 'none'
  clarity: number;    // -100..100 mapped to contrast micro
}

export interface TransformState {
  rotate: number; // 0,90,180,270
  flipH: boolean;
  flipV: boolean;
  straighten: number; // -10..10 deg fine
}

export interface TextLayer {
  id: string;
  text: string;
  x: number; // percent 0-100
  y: number;
  size: number; // 12-160 px relative to 1000px width
  color: string;
  font: string;
  bold: boolean;
  italic: boolean;
  outline: boolean;
  opacity: number;
  rotation: number;
}

export const DEFAULT_ADJUST: Adjustments = {
  brightness: 100, contrast: 100, saturate: 100,
  grayscale: 0, sepia: 0, hue: 0, blur: 0, invert: 0, exposure: 0,
};

export const DEFAULT_FX: FxState = {
  vignette: 0, grain: 0, pixelate: 0, glitch: 0, fade: 0, duotone: 'none', clarity: 0,
};

export const DEFAULT_TRANSFORM: TransformState = {
  rotate: 0, flipH: false, flipV: false, straighten: 0,
};

export interface Preset {
  id: string;
  name: string;
  tag: string;
  desc: string;
  adjust: Partial<Adjustments>;
  fx?: Partial<FxState>;
  css: string; // for thumbnail preview
}

export const PRESETS: Preset[] = [
  { id: 'normal', name: 'Original', tag: 'Clean', desc: 'No changes', adjust: {}, css: 'none' },
  { id: 'vivid', name: 'Vivid Pop', tag: 'Color', desc: 'Punchy & saturated', adjust: { saturate: 145, contrast: 115, brightness: 104, exposure: 6 }, fx: { clarity: 30, vignette: 12 }, css: 'saturate(1.45) contrast(1.15) brightness(1.04)' },
  { id: 'noir', name: 'Noir', tag: 'B&W', desc: 'High contrast mono', adjust: { grayscale: 100, contrast: 130, brightness: 102 }, fx: { vignette: 35, grain: 18 }, css: 'grayscale(1) contrast(1.3)' },
  { id: 'vintage', name: 'Vintage 76', tag: 'Retro', desc: 'Warm faded film', adjust: { sepia: 38, contrast: 92, saturate: 82, brightness: 104 }, fx: { fade: 45, grain: 22, vignette: 28 }, css: 'sepia(0.38) contrast(0.92) saturate(0.82) brightness(1.04)' },
  { id: 'cyber', name: 'Cyberpunk', tag: 'Neon', desc: 'Teal-magenta grade', adjust: { hue: -18, saturate: 150, contrast: 122 }, fx: { vignette: 22 }, css: 'hue-rotate(-18deg) saturate(1.5) contrast(1.22)' },
  { id: 'sunset', name: 'Golden Hour', tag: 'Warm', desc: 'Sun-kissed glow', adjust: { sepia: 22, saturate: 128, contrast: 108, brightness: 106, exposure: 8 }, fx: { fade: 18 }, css: 'sepia(0.22) saturate(1.28) contrast(1.08) brightness(1.06)' },
  { id: 'aqua', name: 'Aqua Frost', tag: 'Cool', desc: 'Icy blue grade', adjust: { hue: 18, saturate: 112, contrast: 108, brightness: 103 }, fx: { fade: 12 }, css: 'hue-rotate(18deg) saturate(1.12) contrast(1.08)' },
  { id: 'mono-soft', name: 'Silver', tag: 'B&W', desc: 'Soft silver mono', adjust: { grayscale: 100, contrast: 105, brightness: 108 }, fx: { fade: 30, grain: 10 }, css: 'grayscale(1) contrast(1.05) brightness(1.08)' },
  { id: 'street', name: 'Street Raw', tag: 'Urban', desc: 'Gritty contrast', adjust: { contrast: 128, saturate: 88, brightness: 97 }, fx: { grain: 28, vignette: 30, clarity: 45 }, css: 'contrast(1.28) saturate(0.88) brightness(0.97)' },
  { id: 'dream', name: 'Dream Haze', tag: 'Soft', desc: 'Airy pastel haze', adjust: { brightness: 114, contrast: 88, saturate: 92 }, fx: { fade: 55, grain: 6 }, css: 'brightness(1.14) contrast(0.88) saturate(0.92)' },
  { id: 'invert-pop', name: 'X-Ray', tag: 'Wild', desc: 'Inverted punch', adjust: { invert: 88, hue: 40, saturate: 140, contrast: 115 }, css: 'invert(0.88) hue-rotate(40deg) saturate(1.4)' },
  { id: 'forest', name: 'Forest Mood', tag: 'Nature', desc: 'Deep green grade', adjust: { hue: -28, saturate: 118, contrast: 112, brightness: 96 }, fx: { vignette: 32 }, css: 'hue-rotate(-28deg) saturate(1.18) contrast(1.12)' },
];

export const DUOTONES: { id: string; name: string; a: string; b: string; css: string }[] = [
  { id: 'none', name: 'None', a: '#000000', b: '#ffffff', css: 'linear-gradient(135deg,#222,#555)' },
  { id: 'midnight', name: 'Midnight', a: '#0b0b2a', b: '#22d3ee', css: 'linear-gradient(135deg,#0b0b2a,#22d3ee)' },
  { id: 'ember', name: 'Ember', a: '#1a0a0a', b: '#fb923c', css: 'linear-gradient(135deg,#1a0a0a,#fb923c)' },
  { id: 'orchid', name: 'Orchid', a: '#1e0a2e', b: '#e879f9', css: 'linear-gradient(135deg,#1e0a2e,#e879f9)' },
  { id: 'lime', name: 'Acid Lime', a: '#07130a', b: '#a3e635', css: 'linear-gradient(135deg,#07130a,#a3e635)' },
  { id: 'paper', name: 'Paper Ink', a: '#111111', b: '#f5f0e6', css: 'linear-gradient(135deg,#111,#f5f0e6)' },
  { id: 'ocean', name: 'Deep Ocean', a: '#020617', b: '#38bdf8', css: 'linear-gradient(135deg,#020617,#38bdf8)' },
];

export const SAMPLES = [
  { name: 'Holi Portrait', url: 'https://images.pexels.com/photos/7447713/pexels-photo-7447713.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200' },
  { name: 'Red Hat Muse', url: 'https://images.pexels.com/photos/12424406/pexels-photo-12424406.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200' },
  { name: 'Painted Muse', url: 'https://images.pexels.com/photos/32061934/pexels-photo-32061934.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200' },
  { name: 'Neon Alley', url: 'https://images.pexels.com/photos/1718758/pexels-photo-1718758.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200' },
  { name: 'Night City', url: 'https://images.pexels.com/photos/9272327/pexels-photo-9272327.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200' },
  { name: 'Festival Face', url: 'https://images.pexels.com/photos/13807935/pexels-photo-13807935.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200' },
  { name: 'Tribal Paint', url: 'https://images.pexels.com/photos/17332977/pexels-photo-17332977.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200' },
  { name: 'Wet Street', url: 'https://images.pexels.com/photos/16158304/pexels-photo-16158304.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200' },
];

export const FONTS = [
  'Space Grotesk', 'Inter', 'Impact', 'Georgia', 'Courier New', 'Trebuchet MS', 'Arial Black', 'Comic Sans MS',
];

export type AnimId = 'none' | 'kenburns' | 'glitch' | 'prism';

export interface AnimDef {
  id: AnimId;
  name: string;
  tagline: string;
  desc: string;
  duration: string;
  badge: string;
  gradient: string;
  howto: string[];
}

export const ANIMATIONS: AnimDef[] = [
  {
    id: 'kenburns',
    name: 'Cinematic Drift',
    tagline: 'Slow Ken Burns zoom + pan',
    desc: 'Buttery camera move baked into canvas. Perfect for reels, slideshows and thumbnails that feel alive.',
    duration: '8s loop',
    badge: 'Animation 01',
    gradient: 'from-violet-500 to-cyan-400',
    howto: ['Canvas scales 1.00 → 1.18 with sine easing', 'Diagonal pan follows the same clock', 'Export as WebM video or PNG still'],
  },
  {
    id: 'glitch',
    name: 'Cyber Glitch',
    tagline: 'RGB split + slice jitter + scanlines',
    desc: 'Datamosh-style slices and channel splits that flicker on a randomized clock. Intensity is fully controllable.',
    duration: '3.2s loop',
    badge: 'Animation 02',
    gradient: 'from-fuchsia-500 to-amber-400',
    howto: ['Slices shift X on random time buckets', 'Red/cyan channels offset by intensity', 'Scanline + noise overlay each frame'],
  },
  {
    id: 'prism',
    name: 'Prism Drift',
    tagline: 'Aurora gradient + light particles',
    desc: 'Floating bokeh particles over an animated aurora wash, rendered natively on canvas.',
    duration: '6s loop',
    badge: 'Animation 03',
    gradient: 'from-emerald-400 to-violet-500',
    howto: ['60 seeded particles float upward', 'Aurora gradient pans with hue cycle', 'Additive blending for glow feel'],
  },
];

export interface RoadmapItem {
  id: string;
  title: string;
  desc: string;
  impact: 'High' | 'Medium' | 'Experimental';
  effort: 'Easy' | 'Medium' | 'Hard';
  stack: string;
  votes: number;
}

export const ROADMAP: RoadmapItem[] = [
  { id: 'bg', title: 'AI Background Remover', desc: 'One-click cutout with @imgly/background-removal running fully in-browser via ONNX.', stack: '@imgly/background-removal', impact: 'High', effort: 'Medium', votes: 214 },
  { id: 'upscale', title: 'Upscale & Denoise', desc: 'Enhance to 2x/4x with Real-ESRGAN ONNX + bilateral denoise before export.', stack: 'onnxruntime-web', impact: 'High', effort: 'Hard', votes: 186 },
  { id: 'layers', title: 'Layers + Masking', desc: 'Photoshop-style layer stack with blend modes, masks and per-layer opacity.', stack: 'custom canvas graph', impact: 'High', effort: 'Hard', votes: 172 },
  { id: 'batch', title: 'Batch + Preset Codes', desc: 'Apply current grade to 50 photos at once, share looks as copy-paste codes.', stack: 'web workers', impact: 'Medium', effort: 'Easy', votes: 149 },
  { id: 'retouch', title: 'Face Retouch Lab', desc: 'Skin smoothing, teeth whiten, eye enhance with face-api.js landmarks.', stack: 'face-api.js', impact: 'Medium', effort: 'Medium', votes: 131 },
  { id: 'textai', title: 'Smart Captions & Hashtags', desc: 'Vision-language model suggests captions, alt-text and palette names.', stack: 'transformers.js', impact: 'Medium', effort: 'Medium', votes: 118 },
  { id: 'collab', title: 'Cloud Projects', desc: 'Autosave edit stacks to IndexedDB + share links with live preview.', stack: 'dexie + supabase', impact: 'Experimental', effort: 'Hard', votes: 96 },
  { id: 'plugins', title: 'Effect Plugin Store', desc: 'Community GLSL / WASM filters installable from shared links.', stack: 'webgl2 + wasm', impact: 'Experimental', effort: 'Hard', votes: 88 },
];

export const TIPS = [
  'Hold COMPARE to flip between original and edited.',
  'Duotone + Grain + Vignette = instant editorial poster.',
  'Use Straighten ±2° to fix horizons without a full rotate.',
  'Record Cinematic Drift as WebM for animated posts.',
  'Pixelate 12–20 with Vivid Pop makes great pixel-art thumbs.',
];
