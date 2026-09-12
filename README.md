# Pixora — Cinematic Photo Studio

**Final v1.0 · Option A finalized**

Pixora is a complete, browser-based photo editor with a live canvas engine:
pro color grading, creative effects, text, drawing, frames, cinematic animation
engines with video export, AI-style smart suggestions, free accounts, and
saveable cloud projects.

> No uploads required to start — everything runs locally in your browser.
> Add two Supabase keys and the same app switches to a real cloud backend.

![Version](https://img.shields.io/badge/version-1.0.0_Final-emerald)
![React](https://img.shields.io/badge/React-19-61dafb)
![Vite](https://img.shields.io/badge/Vite-7-a855f7)
![Tailwind](https://img.shields.io/badge/Tailwind-4-22d3ee)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6)
![License](https://img.shields.io/badge/license-MIT-green)

---

## Table of Contents

- [Features](#features)
- [Option A Spotlight — Cinematic Drift](#option-a-spotlight--cinematic-drift-final)
- [Screenshots](#screenshots)
- [Tech Stack](#tech-stack)
- [Getting Started](#getting-started)
- [Available Scripts](#available-scripts)
- [Project Structure](#project-structure)
- [Use Option A Standalone](#use-option-a-standalone)
- [Backend Setup (Optional Cloud)](#backend-setup-optional-cloud)
- [Deployment](#deployment)
- [Roadmap](#roadmap)
- [Contributing](#contributing)
- [License](#license)

---

## Features

### Photo Editor
- **Upload anything** — drag & drop or click to upload (PNG / JPG / WEBP), plus 8 built-in samples
- **Adjust tab** — brightness, exposure, contrast, saturation, hue, grayscale, sepia, invert, blur
- **12 one-click filters** — Vivid Pop, Noir, Vintage 76, Cyberpunk, Golden Hour, Street Raw, and more
- **Creative FX** — vignette, film grain, fade, clarity, pixelate, glitch, 7 duotones
- **Crop & Transform** — 90° rotate, flip H/V, straighten, 6 aspects (1:1, 4:5, 3:2, 16:9, 9:16, Free)
- **Text layers** — multi-layer, drag to move, fonts, bold/italic, outline, opacity, rotation
- **Draw mode** — brush + eraser with vector strokes baked into export
- **Frames** — gallery border, polaroid, film strip, rounded, neon glow
- **Pro tools** — live RGB histogram, hold-to-compare with original, zoom, PNG / JPG / WEBP export

### Animation Engines (Canvas-Live)
1. **Cinematic Drift — Final A** ⭐ — slow Ken Burns zoom + diagonal pan, 8s seamless loop
2. **Cyber Glitch** — RGB split, slice jitter, scanlines, 3.2s loop
3. **Prism Drift** — aurora gradient wash + 64 glowing particles, 6s loop

All render live on canvas with intensity control, play/pause, and **4-second WebM recording** for Reels, Shorts, and social posts.

### AI Suggestions
- One-click **Analyze** scans brightness, contrast, saturation, warmth, and mood
- Get tailored fixes like "Lift the shadows", "Cool the grade", "Add punch"
- Live mood badge (Moody, Airy, Vivid, Dramatic…) + pro tips

### Accounts & Projects
- **Free signup / login** with validation, password-strength meter, avatar picker, persistent sessions
- **My Projects library** — save full edit stacks with thumbnail snapshots, reopen or delete anytime
- **Export tracking** — per-user export and project counters
- **Local-first** — works fully offline; cloud sync activates automatically with Supabase keys

---

## Option A Spotlight — Cinematic Drift (Final)

**Cinematic Drift** is the finalized signature engine: a cosine-eased zoom
(0 → +18% → 0) over an 8-second loop with a slow diagonal pan.

The entire engine ships as a **self-contained folder** — `src/option-a/` —
with zero app dependencies. Copy it into any project.

| File | Purpose |
|---|---|
| `package.json` | Portable manifest (`pixora-option-a-cinematic-drift`) |
| `README.md` | Folder guide — quick start + API |
| `index.ts` | Public API barrel |
| `types.ts` | Config / Transform / Preset types |
| `cinematic-drift.ts` | Core engine — pure TypeScript, zero deps |
| `presets.ts` | 5 camera moves (`final-a` = the finalized look) |
| `useCinematicDrift.ts` | React hook — load + canvas + loop |
| `CinematicDrift.tsx` | Drop-in React component |
| `drift.css` | Styles + pure-CSS fallback (no JS) |
| `demo.html` | Standalone demo — double-click, no build step |

In the app: open the **Animate tab → Cinematic Drift card → Project folder**
to browse all 10 files, copy any file, preview it live, or download the
whole folder as a `.zip`.

---

## Screenshots

> Add screenshots here before publishing. Suggested shots:
> `docs/screenshot-home.png`, `docs/screenshot-editor.png`,
> `docs/screenshot-animate.png`, `docs/screenshot-option-a-folder.png`

```md
![Home](docs/screenshot-home.png)
![Editor](docs/screenshot-editor.png)
![Animate](docs/screenshot-animate.png)
```

---

## Tech Stack

| Layer | Technology |
|---|---|
| UI | React 19, TypeScript |
| Build | Vite 7 (single-file production build) |
| Styling | Tailwind CSS 4, custom slider/canvas styles |
| Motion | Framer Motion (UI transitions), canvas-confetti (celebrations) |
| Icons | Lucide |
| Rendering | Native Canvas 2D engine (filters, FX, animation, text, strokes) |
| Auth + Data | Local-first store, auto-upgrades to Supabase (Auth + Postgres) |
| Packaging | JSZip (Option A folder download) |

---

## Getting Started

### Prerequisites
- **Node.js LTS** (18 or newer) — download from https://nodejs.org
- A modern browser (Chrome, Edge, Firefox, or Safari)

Verify Node is installed:

```bash
node -v
npm -v
```

### Install & Run

```bash
# 1. Open a terminal inside the project folder (where package.json lives)

# 2. Install dependencies (first time only)
npm install

# 3. Start the dev server
npm run dev
```

Open the `Local:` URL it prints (usually http://localhost:5173).

To stop the server: press `Ctrl + C`.

> New to terminals? Full step-by-step instructions (Windows + Mac) are in
> [`HOW_TO_RUN.md`](./HOW_TO_RUN.md).

### Try It in 60 Seconds
1. Click a **sample photo** (or upload your own).
2. Open the **Animate** tab → **Preview** on **Cinematic Drift · Final A**.
3. Adjust **Intensity**, then **Record 4s** to export a `.webm` video.
4. Hit **Export** for a full-resolution PNG / JPG / WEBP.

---

## Available Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start dev server with hot reload |
| `npm run build` | Type-safe production build into `dist/` (single `index.html`) |
| `npm run preview` | Preview the production build locally |

---

## Project Structure

```
.
├── index.html                  # App shell, title, favicon, fonts
├── package.json                # Dependencies + scripts
├── vite.config.ts              # Vite + single-file build setup
├── tsconfig.json               # TypeScript config
├── README.md                   # This file (publish overview)
├── HOW_TO_RUN.md               # Beginner run guide
├── BACKEND_GUIDE.md            # Full cloud-backend guide
└── src/
    ├── main.tsx                # React entry point
    ├── App.tsx                 # Landing page + full studio
    ├── index.css               # Theme, sliders, animations
    ├── vite-env.d.ts           # Vite client types
    ├── utils/cn.ts             # Class-name helper
    ├── option-a/               # ⭐ FINAL Option A folder (10 files, standalone)
    │   ├── index.ts            # Public API
    │   ├── types.ts            # Types
    │   ├── cinematic-drift.ts  # Core engine (zero deps)
    │   ├── presets.ts          # 5 camera moves
    │   ├── useCinematicDrift.ts# React hook
    │   ├── CinematicDrift.tsx  # React component
    │   ├── drift.css           # Styles + CSS fallback
    │   ├── demo.html           # Standalone demo
    │   ├── package.json        # Folder manifest
    │   └── README.md           # Folder guide
    ├── lib/
    │   ├── data.ts             # Filters, presets, animations, roadmap, tips
    │   ├── canvasEngine.ts     # Main canvas renderer (uses option-a engine)
    │   ├── auth.tsx            # Dual-mode auth (local + Supabase)
    │   ├── backend.ts          # Backend detection, client, SQL schema, steps
    │   └── projects.ts         # Project save/load (local mirror + cloud)
    └── components/
        ├── ui.tsx              # Sliders, panels, buttons, rails
        ├── Logo.tsx            # Pixora brand mark + lockup
        ├── AuthModal.tsx       # Signup/login modal, avatar, user menu, projects drawer
        ├── BackendPanel.tsx    # In-app backend setup guide
        └── OptionAFolder.tsx   # Option A explorer (preview + code + .zip)
```

---

## Use Option A Standalone

The `src/option-a/` folder has no app dependencies. Four ways to use it:

**1. React component (easiest)**

```tsx
import { CinematicDrift } from './option-a';

<CinematicDrift imageSrc="/photo.jpg" preset="final-a" intensity={70} playing />
```

**2. React hook (custom UI)**

```tsx
import { useCinematicDrift } from './option-a';

const { canvasRef, status, progress } = useCinematicDrift({ imageSrc, intensity: 70 });
return <canvas ref={canvasRef} />;
```

**3. Vanilla JS (any site)**

```ts
import { renderDriftFrame, DRIFT_DEFAULTS } from './option-a/cinematic-drift';

function frame(now: number) {
  renderDriftFrame(ctx, img, W, H, now, 0.7, DRIFT_DEFAULTS);
  requestAnimationFrame(frame);
}
```

**4. No build step at all** — double-click `src/option-a/demo.html`, or use the
pure-CSS fallback:

```html
<link rel="stylesheet" href="./option-a/drift.css" />
<div class="px-drift-css"><img src="photo.jpg" /></div>
```

Presets: `final-a` · `slow-reel` · `punchy-zoom` · `gentle-float` · `story-rise`.
Full API + config reference: [`src/option-a/README.md`](./src/option-a/README.md).

---

## Backend Setup (Optional Cloud)

Out of the box, Pixora runs **100% locally** (accounts + projects in
`localStorage`). To enable real cloud auth + Postgres:

1. Create a free project at https://supabase.com → copy **Project URL** + **anon key**
2. Create `.env` in the project root:
   ```
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-public-key
   ```
3. In the app: **More tab → Backend → Copy SQL** → paste into Supabase **SQL Editor** → **Run**
4. Restart (`npm run dev`) — the header badge flips from **LOCAL** to **CLOUD**

The app detects keys automatically — no code changes needed. Every cloud save
is also mirrored locally for offline access.

Full guide (Supabase, Firebase alternative, custom API, RLS security notes):
[`BACKEND_GUIDE.md`](./BACKEND_GUIDE.md). The same guide is built into the app
under **More → Backend**.

---

## Deployment

The build outputs a single self-contained `dist/index.html` — host it anywhere:

**Vercel / Netlify (recommended)**
1. Push this folder to a Git repository
2. Import it in Vercel/Netlify → framework preset: **Vite**
3. Build command: `npm run build` · Output dir: `dist`
4. (Optional) Add `VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY` as environment variables for cloud mode

**Any static host** — upload the contents of `dist/` after `npm run build`.

### Uploading this project to GitHub
> **Don't drag the whole folder into github.com** — `node_modules/` holds
> 8,700+ files and GitHub's website will reject it with "too many files".

Pick one:
1. **In-app pack (easiest)** — run the app, click **GitHub Pack (.zip)**
   (home-page footer, or editor → More panel). You get one clean zip with
   ~37 files. Unzip → drag those into github.com → done.
2. **Git CLI (recommended)** — `.gitignore` already excludes the junk:
   ```bash
   git init -b main && git add -A
   git commit -m "Pixora Final v1.0"
   git remote add origin https://github.com/YOURNAME/pixora.git
   git push -u origin main
   ```

Never commit `node_modules/`, `dist/`, or `.env` — `npm install` rebuilds
dependencies from `package.json` on any machine.

---

## Roadmap

Votable in-app under **More → Roadmap**:
- AI Background Remover (in-browser)
- Upscale & Denoise (2x/4x)
- Layers + Masking
- Batch editing + shareable preset codes
- Face Retouch Lab
- Smart Captions & Hashtags
- Cloud project sharing
- Community effect plugin store

---

## Contributing

1. Fork the repo and create a feature branch.
2. Keep the `src/option-a/` folder dependency-free (React only for the component/hook).
3. Run `npm run build` before opening a pull request — it must pass with no type errors.

---

## License

MIT — free for personal and commercial use. See `LICENSE` (or add one before
publishing — a standard MIT text with your name and year).

---

## Pixora

**Pixora — Cinematic Photo Studio · Final v1.0 · Option A**

Made for creators who want cinema-grade photos without leaving the browser.
#   P I X O R A  
 