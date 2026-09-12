import type { Adjustments, FxState, TransformState, TextLayer, AnimId } from './data';
import { DUOTONES } from './data';
import { getDriftTransform } from '../option-a/cinematic-drift';

export interface Stroke {
  id: string;
  color: string;
  size: number; // 1-60
  eraser: boolean;
  points: { x: number; y: number }[]; // normalized 0-1 within image area
}

export function buildFilterString(a: Adjustments): string {
  const parts: string[] = [];
  // exposure folded into brightness
  const bright = a.brightness + a.exposure * 0.6;
  if (Math.abs(bright - 100) > 0.01) parts.push(`brightness(${bright / 100})`);
  if (Math.abs(a.contrast - 100) > 0.01) parts.push(`contrast(${a.contrast / 100})`);
  if (Math.abs(a.saturate - 100) > 0.01) parts.push(`saturate(${a.saturate / 100})`);
  if (a.grayscale > 0) parts.push(`grayscale(${a.grayscale / 100})`);
  if (a.sepia > 0) parts.push(`sepia(${a.sepia / 100})`);
  if (Math.abs(a.hue) > 0.01) parts.push(`hue-rotate(${a.hue}deg)`);
  if (a.invert > 0) parts.push(`invert(${a.invert / 100})`);
  if (a.blur > 0.01) parts.push(`blur(${a.blur}px)`);
  return parts.length ? parts.join(' ') : 'none';
}

export function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  const v = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  const n = parseInt(v, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

// deterministic pseudo random
export function seededRand(seed: number): number {
  let t = seed + 0x6d2b79f5;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export type FrameId = 'none' | 'border' | 'polaroid' | 'film' | 'rounded' | 'glow';

export interface RenderOpts {
  canvas: HTMLCanvasElement;
  img: HTMLImageElement;
  adjust: Adjustments;
  fx: FxState;
  transform: TransformState;
  frame: FrameId;
  texts: TextLayer[];
  strokes: Stroke[];
  anim: AnimId;
  animIntensity: number; // 0-100
  time: number; // ms
  crop: string; // 'free' | '1:1' | '4:5' | '16:9' | '9:16'
  compare: boolean;
}

function cropSourceRect(img: HTMLImageElement, crop: string) {
  const iw = img.naturalWidth, ih = img.naturalHeight;
  let target = iw / ih;
  if (crop === '1:1') target = 1;
  else if (crop === '4:5') target = 4 / 5;
  else if (crop === '16:9') target = 16 / 9;
  else if (crop === '9:16') target = 9 / 16;
  else if (crop === '3:2') target = 3 / 2;
  else return { sx: 0, sy: 0, sw: iw, sh: ih };
  const current = iw / ih;
  let sw = iw, sh = ih, sx = 0, sy = 0;
  if (current > target) { sw = ih * target; sx = (iw - sw) / 2; }
  else { sh = iw / target; sy = (ih - sh) / 2; }
  return { sx, sy, sw, sh };
}

function roundRectPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function renderCanvas(o: RenderOpts) {
  const { canvas, img } = o;
  if (!img.naturalWidth) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const { sx, sy, sw, sh } = cropSourceRect(img, o.crop);

  // base size with cap
  const MAXD = 1600;
  let baseW = sw, baseH = sh;
  const scaleDown = Math.min(1, MAXD / Math.max(sw, sh));
  baseW = Math.round(sw * scaleDown);
  baseH = Math.round(sh * scaleDown);

  const rot = ((o.transform.rotate % 360) + 360) % 360;
  const swapped = rot === 90 || rot === 270;
  let imgW = swapped ? baseH : baseW;
  let imgH = swapped ? baseW : baseH;

  // frame expansion
  let canvasW = imgW, canvasH = imgH, imgX = 0, imgY = 0;
  if (o.frame === 'polaroid') {
    const pad = Math.round(Math.min(imgW, imgH) * 0.07);
    const bottom = Math.round(Math.min(imgW, imgH) * 0.28);
    canvasW = imgW + pad * 2;
    canvasH = imgH + pad + bottom;
    imgX = pad; imgY = pad;
  } else if (o.frame === 'film') {
    const bar = Math.round(imgH * 0.12);
    canvasW = imgW; canvasH = imgH + bar * 2;
    imgX = 0; imgY = bar;
  }

  if (canvas.width !== canvasW || canvas.height !== canvasH) {
    canvas.width = canvasW; canvas.height = canvasH;
  }

  // background
  ctx.save();
  ctx.filter = 'none';
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
  if (o.frame === 'polaroid') {
    ctx.fillStyle = '#f7f5ef';
    ctx.fillRect(0, 0, canvasW, canvasH);
  } else if (o.frame === 'film') {
    ctx.fillStyle = '#0a0a0a';
    ctx.fillRect(0, 0, canvasW, canvasH);
  } else {
    ctx.clearRect(0, 0, canvasW, canvasH);
  }
  ctx.restore();

  const compare = o.compare;
  const animT = o.time;
  const intensity = o.animIntensity / 100;

  // ---- draw base image into image rect ----
  ctx.save();
  if (o.frame === 'rounded') {
    roundRectPath(ctx, imgX, imgY, imgW, imgH, Math.min(imgW, imgH) * 0.06);
    ctx.clip();
  } else {
    ctx.beginPath();
    ctx.rect(imgX, imgY, imgW, imgH);
    ctx.clip();
  }

  // translate to center of image rect
  ctx.translate(imgX + imgW / 2, imgY + imgH / 2);
  const totalRot = (rot + o.transform.straighten) * Math.PI / 180;
  ctx.rotate(totalRot);
  ctx.scale(o.transform.flipH ? -1 : 1, o.transform.flipV ? -1 : 1);

  // Option A — Cinematic Drift (single source of truth: src/option-a/)
  if (o.anim === 'kenburns' && !compare) {
    const tr = getDriftTransform(animT, imgW, imgH, intensity);
    ctx.translate(tr.x, tr.y);
    ctx.scale(tr.scale, tr.scale);
  }

  ctx.filter = compare ? 'none' : buildFilterString(o.adjust);
  ctx.imageSmoothingQuality = 'high';
  // draw: need w/h before rotation swap compensation
  const dw = swapped ? imgH : imgW;
  const dh = swapped ? imgW : imgH;
  try {
    ctx.drawImage(img, sx, sy, sw, sh, -dw / 2, -dh / 2, dw, dh);
  } catch { /* ignore */ }
  ctx.restore();

  if (compare) {
    drawFrameDecor(ctx, o, canvasW, canvasH, imgX, imgY, imgW, imgH);
    return;
  }

  // ---- clip to image area for effects ----
  ctx.save();
  ctx.beginPath();
  if (o.frame === 'rounded') roundRectPath(ctx, imgX, imgY, imgW, imgH, Math.min(imgW, imgH) * 0.06);
  else ctx.rect(imgX, imgY, imgW, imgH);
  ctx.clip();

  // clarity
  if (Math.abs(o.fx.clarity) > 1) {
    ctx.save();
    ctx.globalAlpha = Math.min(0.55, Math.abs(o.fx.clarity) / 100 * 0.55);
    ctx.globalCompositeOperation = o.fx.clarity > 0 ? 'overlay' : 'soft-light';
    ctx.filter = 'contrast(1.5) saturate(1.25)';
    ctx.drawImage(canvas, imgX, imgY, imgW, imgH, imgX, imgY, imgW, imgH);
    ctx.restore();
  }

  // fade
  if (o.fx.fade > 0) {
    ctx.save();
    ctx.fillStyle = `rgba(235,230,220,${(o.fx.fade / 100) * 0.55})`;
    ctx.fillRect(imgX, imgY, imgW, imgH);
    ctx.fillStyle = `rgba(10,10,20,${(o.fx.fade / 100) * 0.12})`;
    ctx.fillRect(imgX, imgY, imgW, imgH);
    ctx.restore();
  }

  // duotone
  if (o.fx.duotone !== 'none') {
    applyDuotone(ctx, imgX, imgY, imgW, imgH, o.fx.duotone);
  }

  // pixelate
  if (o.fx.pixelate > 0) {
    applyPixelate(canvas, ctx, imgX, imgY, imgW, imgH, o.fx.pixelate);
  }

  // glitch (static slider + animated)
  const glitchAmt = o.anim === 'glitch' ? Math.max(o.fx.glitch, 22 * intensity + 18) : o.fx.glitch;
  if (glitchAmt > 1) {
    const animated = o.anim === 'glitch';
    applyGlitch(canvas, ctx, imgX, imgY, imgW, imgH, glitchAmt, animated, animT);
  }

  // prism / aurora animated overlay
  if (o.anim === 'prism') {
    applyPrism(ctx, imgX, imgY, imgW, imgH, animT, intensity);
  }

  // grain
  if (o.fx.grain > 0 || o.anim === 'glitch') {
    const g = o.anim === 'glitch' ? Math.max(o.fx.grain, 18 * intensity) : o.fx.grain;
    if (g > 0) applyGrain(ctx, imgX, imgY, imgW, imgH, g, animT);
  }

  // vignette
  if (o.fx.vignette > 0) {
    applyVignette(ctx, imgX, imgY, imgW, imgH, o.fx.vignette);
  }

  // scanlines for glitch anim
  if (o.anim === 'glitch') {
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.10)';
    for (let y = imgY; y < imgY + imgH; y += 4) {
      ctx.fillRect(imgX, y, imgW, 1);
    }
    // moving scan beam
    const p = (animT % 3200) / 3200;
    const by = imgY + p * imgH;
    const grad = ctx.createLinearGradient(0, by - 30, 0, by + 30);
    grad.addColorStop(0, 'rgba(34,211,238,0)');
    grad.addColorStop(0.5, `rgba(34,211,238,${0.14 * intensity + 0.04})`);
    grad.addColorStop(1, 'rgba(34,211,238,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(imgX, by - 30, imgW, 60);
    ctx.restore();
  }

  // strokes (drawing)
  if (o.strokes.length) {
    ctx.save();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const s of o.strokes) {
      if (s.points.length < 1) continue;
      ctx.save();
      if (s.eraser) ctx.globalCompositeOperation = 'destination-out';
      ctx.strokeStyle = s.color;
      // size relative to image width
      ctx.lineWidth = Math.max(1, (s.size / 1000) * imgW);
      ctx.globalAlpha = s.eraser ? 1 : 0.95;
      ctx.beginPath();
      s.points.forEach((p, i) => {
        const px = imgX + p.x * imgW;
        const py = imgY + p.y * imgH;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      if (s.points.length === 1) {
        const p = s.points[0];
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(imgX + p.x * imgW, imgY + p.y * imgH, Math.max(1, (s.size / 1000) * imgW) / 2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.stroke();
      }
      ctx.restore();
    }
    ctx.restore();
  }

  // text layers
  for (const t of o.texts) {
    ctx.save();
    ctx.globalAlpha = t.opacity / 100;
    const px = imgX + (t.x / 100) * imgW;
    const py = imgY + (t.y / 100) * imgH;
    ctx.translate(px, py);
    ctx.rotate((t.rotation * Math.PI) / 180);
    const fontSize = (t.size / 1000) * imgW;
    ctx.font = `${t.italic ? 'italic ' : ''}${t.bold ? '800' : '600'} ${fontSize}px "${t.font}", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (t.outline) {
      ctx.lineWidth = Math.max(2, fontSize * 0.08);
      ctx.strokeStyle = 'rgba(0,0,0,0.85)';
      ctx.strokeText(t.text, 0, 0);
    }
    // shadow for legibility
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = fontSize * 0.15;
    ctx.fillStyle = t.color;
    // multiline
    const lines = t.text.split('\n');
    const lh = fontSize * 1.15;
    lines.forEach((line, i) => {
      const oy = (i - (lines.length - 1) / 2) * lh;
      if (t.outline) ctx.strokeText(line, 0, oy);
      ctx.fillText(line, 0, oy);
    });
    ctx.restore();
  }

  ctx.restore(); // unclip

  drawFrameDecor(ctx, o, canvasW, canvasH, imgX, imgY, imgW, imgH);
}

function drawFrameDecor(
  ctx: CanvasRenderingContext2D, o: RenderOpts,
  canvasW: number, canvasH: number, imgX: number, imgY: number, imgW: number, imgH: number
) {
  ctx.save();
  if (o.frame === 'border') {
    ctx.strokeStyle = 'rgba(255,255,255,0.95)';
    ctx.lineWidth = Math.max(4, imgW * 0.015);
    ctx.strokeRect(imgX + ctx.lineWidth / 2, imgY + ctx.lineWidth / 2, imgW - ctx.lineWidth, imgH - ctx.lineWidth);
    ctx.strokeStyle = 'rgba(0,0,0,0.6)';
    ctx.lineWidth = 2;
    ctx.strokeRect(imgX + 1, imgY + 1, imgW - 2, imgH - 2);
  } else if (o.frame === 'glow') {
    ctx.strokeStyle = 'rgba(139,92,246,0.9)';
    ctx.lineWidth = Math.max(3, imgW * 0.008);
    ctx.shadowColor = 'rgba(139,92,246,0.9)';
    ctx.shadowBlur = 30;
    ctx.strokeRect(imgX + 6, imgY + 6, imgW - 12, imgH - 12);
  } else if (o.frame === 'polaroid') {
    // caption line + shadow
    ctx.fillStyle = 'rgba(0,0,0,0.08)';
    ctx.fillRect(imgX, imgY + imgH, imgW, 3);
    ctx.fillStyle = '#9a958c';
    ctx.font = `${Math.max(12, canvasW * 0.022)}px "Comic Sans MS", cursive`;
    ctx.textAlign = 'center';
    // date stamp
    const d = new Date();
    ctx.fillText(`pixora · ${d.getFullYear()}`, canvasW / 2, canvasH - (canvasH - (imgY + imgH)) / 2.4);
  } else if (o.frame === 'film') {
    // sprockets
    const bar = imgY;
    const holeW = Math.max(10, canvasW * 0.035);
    const holeH = Math.max(8, bar * 0.42);
    const gap = holeW * 0.9;
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let x = gap; x < canvasW - holeW; x += holeW + gap) {
      roundRectPath(ctx, x, (bar - holeH) / 2, holeW, holeH, 3);
      ctx.fill();
      roundRectPath(ctx, x, canvasH - bar + (bar - holeH) / 2, holeW, holeH, 3);
      ctx.fill();
    }
  } else if (o.frame === 'rounded') {
    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 2;
    roundRectPath(ctx, imgX + 1, imgY + 1, imgW - 2, imgH - 2, Math.min(imgW, imgH) * 0.06);
    ctx.stroke();
  }
  ctx.restore();
}

function applyVignette(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, amt: number) {
  const g = ctx.createRadialGradient(x + w / 2, y + h / 2, Math.min(w, h) * 0.32, x + w / 2, y + h / 2, Math.max(w, h) * 0.72);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, `rgba(0,0,0,${(amt / 100) * 0.85})`);
  ctx.save();
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
  ctx.restore();
}

function applyGrain(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, amt: number, time: number) {
  const n = Math.min(9000, Math.floor((amt / 100) * 7000 + 200));
  ctx.save();
  const bucket = Math.floor(time / 90);
  for (let i = 0; i < n; i++) {
    const r1 = seededRand(bucket * 100003 + i * 2);
    const r2 = seededRand(bucket * 100003 + i * 2 + 1);
    const r3 = seededRand(i * 7 + bucket);
    const px = x + r1 * w;
    const py = y + r2 * h;
    const v = r3 > 0.5 ? 255 : 0;
    ctx.fillStyle = `rgba(${v},${v},${v},${0.05 + (amt / 100) * 0.16})`;
    const s = r3 > 0.85 ? 2 : 1;
    ctx.fillRect(px, py, s, s);
  }
  ctx.restore();
}

function applyPixelate(canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, amt: number) {
  const block = Math.max(2, Math.round(2 + amt * 0.9));
  const tw = Math.max(1, Math.floor(w / block));
  const th = Math.max(1, Math.floor(h / block));
  const tmp = document.createElement('canvas');
  tmp.width = tw; tmp.height = th;
  const tctx = tmp.getContext('2d');
  if (!tctx) return;
  tctx.imageSmoothingEnabled = true;
  tctx.drawImage(canvas, x, y, w, h, 0, 0, tw, th);
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(tmp, 0, 0, tw, th, x, y, w, h);
  ctx.restore();
}

function applyDuotone(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, id: string) {
  const d = DUOTONES.find((v) => v.id === id);
  if (!d) return;
  try {
    // sample down for perf if huge
    const maxPx = 1400;
    const s = Math.min(1, maxPx / Math.max(w, h));
    const cw = Math.max(1, Math.floor(w * s));
    const ch = Math.max(1, Math.floor(h * s));
    const img = ctx.getImageData(x, y, w, h);
    // if too big, process at lower res then scale? keep full but LUT optimized
    const [r1, g1, b1] = hexToRgb(d.a);
    const [r2, g2, b2] = hexToRgb(d.b);
    const data = img.data;
    // LUT
    const lutR = new Uint8ClampedArray(256);
    const lutG = new Uint8ClampedArray(256);
    const lutB = new Uint8ClampedArray(256);
    for (let i = 0; i < 256; i++) {
      const t = i / 255;
      lutR[i] = r1 + (r2 - r1) * t;
      lutG[i] = g1 + (g2 - g1) * t;
      lutB[i] = b1 + (b2 - b1) * t;
    }
    for (let i = 0; i < data.length; i += 4) {
      const gray = (data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114) | 0;
      data[i] = lutR[gray];
      data[i + 1] = lutG[gray];
      data[i + 2] = lutB[gray];
    }
    ctx.putImageData(img, x, y);
    void cw; void ch;
  } catch { /* tainted canvas */ }
}

function applyGlitch(
  canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D,
  x: number, y: number, w: number, h: number,
  amt: number, animated: boolean, time: number
) {
  const bucket = animated ? Math.floor(time / 130) : 7;
  const slices = Math.min(26, 3 + Math.floor(amt / 5));
  ctx.save();
  for (let i = 0; i < slices; i++) {
    const r1 = seededRand(bucket * 31 + i * 17);
    const r2 = seededRand(bucket * 57 + i * 29);
    // only shift some slices per bucket for flicker
    if (animated && r2 < 0.35) continue;
    const sh = 3 + r1 * (4 + amt * 0.35);
    const sy = y + r2 * (h - sh);
    const dx = (seededRand(bucket * 91 + i * 13) - 0.5) * (amt * 0.35) * (w / 500 + 0.5);
    if (Math.abs(dx) < 1) continue;
    try {
      ctx.drawImage(canvas, x, sy, w, sh, x + dx, sy, w, sh);
    } catch { /* noop */ }
  }
  ctx.restore();

  // RGB split tint copies
  if (amt > 6) {
    const off = (amt / 100) * w * 0.022 * (animated ? (0.6 + seededRand(bucket) * 0.8) : 1);
    const tmp = document.createElement('canvas');
    tmp.width = Math.max(2, Math.floor(w / 2));
    tmp.height = Math.max(2, Math.floor(h / 2));
    const tctx = tmp.getContext('2d');
    if (!tctx) return;
    try {
      tctx.drawImage(canvas, x, y, w, h, 0, 0, tmp.width, tmp.height);
    } catch { return; }
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = Math.min(0.5, 0.14 + amt / 100 * 0.35);
    ctx.filter = 'saturate(3) hue-rotate(-55deg) brightness(1.1)';
    try { ctx.drawImage(tmp, 0, 0, tmp.width, tmp.height, x - off, y, w, h); } catch { /* noop */ }
    ctx.filter = 'saturate(3) hue-rotate(140deg) brightness(1.1)';
    try { ctx.drawImage(tmp, 0, 0, tmp.width, tmp.height, x + off, y, w, h); } catch { /* noop */ }
    ctx.restore();
    ctx.filter = 'none';
  }
}

function applyPrism(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, time: number, intensity: number) {
  ctx.save();
  // aurora wash
  const hue = (time * 0.02) % 360;
  const g = ctx.createLinearGradient(x, y, x + w, y + h);
  g.addColorStop(0, `hsla(${hue},90%,60%,${0.16 * intensity + 0.05})`);
  g.addColorStop(0.5, `hsla(${(hue + 90) % 360},90%,62%,${0.12 * intensity + 0.04})`);
  g.addColorStop(1, `hsla(${(hue + 180) % 360},90%,60%,${0.16 * intensity + 0.05})`);
  ctx.globalCompositeOperation = 'overlay';
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
  ctx.globalCompositeOperation = 'lighter';

  const N = 64;
  const palette = ['34,211,238', '232,121,249', '163,230,53', '251,191,36', '139,92,246'];
  for (let i = 0; i < N; i++) {
    const x0 = seededRand(i * 3 + 11);
    const y0 = seededRand(i * 5 + 77);
    const sp = 0.02 + seededRand(i * 7) * 0.06;
    const ph = seededRand(i * 13) * Math.PI * 2;
    const yy = ((y0 - (time * 0.00003 * sp * 10) % 1) + 1) % 1;
    const xx = x0 + Math.sin(time * 0.0009 + ph) * 0.025;
    const px = x + xx * w;
    const py = y + yy * h;
    const r = (1.5 + seededRand(i * 17) * 4) * (Math.min(w, h) / 700 + 0.6);
    const c = palette[i % palette.length];
    const tw = 0.35 + 0.65 * Math.abs(Math.sin(time * 0.002 + ph));
    const alpha = (0.25 + 0.55 * tw) * (0.35 + 0.65 * intensity);
    const rg = ctx.createRadialGradient(px, py, 0, px, py, r * 3);
    rg.addColorStop(0, `rgba(${c},${alpha})`);
    rg.addColorStop(0.4, `rgba(${c},${alpha * 0.35})`);
    rg.addColorStop(1, `rgba(${c},0)`);
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.arc(px, py, r * 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = `rgba(255,255,255,${alpha * 0.9})`;
    ctx.beginPath();
    ctx.arc(px, py, Math.max(0.8, r * 0.45), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// ---------- analysis ----------
export interface ImageStats {
  brightness: number; // 0-100
  contrast: number;   // 0-100
  warmth: number;     // -100..100
  saturation: number; // 0-100
  mood: string;
}

export function analyzeCanvas(canvas: HTMLCanvasElement): ImageStats {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const w = canvas.width, h = canvas.height;
  if (!ctx || !w || !h) return { brightness: 50, contrast: 50, warmth: 0, saturation: 50, mood: 'Balanced' };
  try {
    const sw = 120;
    const sh = Math.max(1, Math.round((h / w) * sw));
    const tmp = document.createElement('canvas');
    tmp.width = sw; tmp.height = sh;
    const tctx = tmp.getContext('2d', { willReadFrequently: true });
    if (!tctx) throw new Error('no ctx');
    tctx.drawImage(canvas, 0, 0, sw, sh);
    const d = tctx.getImageData(0, 0, sw, sh).data;
    let sum = 0, sumSq = 0, n = 0, warm = 0, sat = 0;
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i], g = d[i + 1], b = d[i + 2];
      const l = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
      sum += l; sumSq += l * l; n++;
      warm += (r - b) / 255;
      const mx = Math.max(r, g, b) / 255, mn = Math.min(r, g, b) / 255;
      sat += mx === 0 ? 0 : (mx - mn) / mx;
    }
    const mean = sum / n;
    const variance = Math.max(0, sumSq / n - mean * mean);
    const std = Math.sqrt(variance);
    const brightness = Math.round(mean * 100);
    const contrast = Math.round(Math.min(100, (std / 0.32) * 100));
    const warmth = Math.round((warm / n) * 160);
    const saturation = Math.round((sat / n) * 100);
    let mood = 'Balanced';
    if (brightness < 32) mood = 'Moody / Low-key';
    else if (brightness > 72) mood = 'Airy / High-key';
    else if (saturation > 62) mood = 'Vivid / Punchy';
    else if (saturation < 22) mood = 'Muted / Soft';
    else if (contrast > 68) mood = 'Dramatic';
    return { brightness, contrast, warmth, saturation, mood };
  } catch {
    return { brightness: 52, contrast: 55, warmth: 6, saturation: 48, mood: 'Balanced' };
  }
}

export function drawHistogram(canvas: HTMLCanvasElement, source: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const W = canvas.width, H = canvas.height;
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(255,255,255,0.04)';
  ctx.fillRect(0, 0, W, H);
  try {
    const sctx = source.getContext('2d', { willReadFrequently: true });
    if (!sctx || !source.width) return;
    const tw = 160;
    const th = Math.max(1, Math.round((source.height / source.width) * tw));
    const tmp = document.createElement('canvas');
    tmp.width = tw; tmp.height = th;
    const tctx = tmp.getContext('2d', { willReadFrequently: true });
    if (!tctx) return;
    tctx.drawImage(source, 0, 0, tw, th);
    const d = tctx.getImageData(0, 0, tw, th).data;
    const bins = 64;
    const rH = new Array<number>(bins).fill(0);
    const gH = new Array<number>(bins).fill(0);
    const bH = new Array<number>(bins).fill(0);
    for (let i = 0; i < d.length; i += 4) {
      rH[Math.min(bins - 1, (d[i] / 256 * bins) | 0)]++;
      gH[Math.min(bins - 1, (d[i + 1] / 256 * bins) | 0)]++;
      bH[Math.min(bins - 1, (d[i + 2] / 256 * bins) | 0)]++;
    }
    const mx = Math.max(...rH, ...gH, ...bH, 1);
    const draw = (arr: number[], color: string) => {
      ctx.beginPath();
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.4;
      arr.forEach((v, i) => {
        const x = (i / (bins - 1)) * W;
        const y = H - (v / mx) * (H - 4) - 2;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      });
      ctx.stroke();
      ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath();
      ctx.save();
      ctx.globalAlpha = 0.14;
      ctx.fillStyle = color;
      ctx.fill();
      ctx.restore();
    };
    draw(rH, '#f87171');
    draw(gH, '#4ade80');
    draw(bH, '#60a5fa');
  } catch { /* ignore */ }
}