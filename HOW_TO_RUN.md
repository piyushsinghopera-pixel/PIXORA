# How to Run Pixora (Final v1.0 · Option A)

## 1. Install Node.js (one time only)
- Download **Node.js LTS** from https://nodejs.org and install it.
- Check it works — open a terminal and run:
  ```bash
  node -v
  npm -v
  ```
  Both should print a version number (e.g. `v20.x.x`).

## 2. Open the project folder
- Open a terminal **inside the project folder** (the folder that contains `package.json`).
- Windows tip: open the folder in Explorer → click the address bar → type `cmd` → Enter.
- Mac tip: right-click the folder → **New Terminal at Folder** (enable in System Settings → Keyboard → Shortcuts → Services first).

## 3. Install dependencies (first time only)
```bash
npm install
```
Wait until it finishes (~1–2 minutes).

## 4. Start the app
```bash
npm run dev
```
- You'll see something like: `Local: http://localhost:5173/`
- Open that link in your browser — **Pixora is now running.**
- To stop the server later, press `Ctrl + C` in the terminal.

## 5. Try Option A (your finalized pick)
1. On the home page, upload a photo or click a sample.
2. In the editor, open the **Animate** tab (left sidebar).
3. Click **Preview** on **Cinematic Drift · Final A**.
4. Hit **"Project folder · all 10 files + .zip"** to browse or download the `option-a/` folder code.

## Other useful commands
| Command | What it does |
|---|---|
| `npm run dev` | Start the app for development (with hot reload) |
| `npm run build` | Create an optimized production build in `dist/` |
| `npm run preview` | Preview the production build locally |

## Run Option A alone (no Node needed)
- Just **double-click `src/option-a/demo.html`** — it opens in any browser and plays the Cinematic Drift engine with zero setup.

## (Optional) Connect the cloud backend
1. Create a free project at https://supabase.com
2. Copy your **Project URL** + **anon key** (Project Settings → API)
3. Create a file named `.env` in the project root with:
   ```
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-public-key
   ```
4. In the app: **More tab → Backend → Copy SQL**, paste it into Supabase → SQL Editor → Run
5. Restart (`Ctrl + C`, then `npm run dev` again) — the badge flips from **LOCAL** to **CLOUD**

Full details are in `BACKEND_GUIDE.md`.

## Common problems
- **`'npm' is not recognized`** → Node.js isn't installed or the terminal was opened before installing. Install Node.js, then open a fresh terminal.
- **Port 5173 busy** → Vite automatically picks another port (e.g. 5174). Just open the link it prints.
- **Blank page** → Make sure you ran `npm install` first, then `npm run dev`, and open the exact `Local:` URL shown.

## GitHub says "too many files"? (Fix)
**Cause:** you dragged the whole project folder into github.com, which includes
`node_modules/` — 8,700+ files. GitHub's website can't accept that.

**Fix — pick ONE:**

**Option 1 — Download the clean pack (easiest, no terminal)**
1. In the running Pixora app, click **"GitHub Pack (.zip)"** (footer on the home page, or More panel in the editor).
2. You get ONE file: `pixora-github-pack.zip` (~37 clean files, no `node_modules`).
3. Unzip it → drag THOSE files into github.com → it uploads fine.

**Option 2 — Push with git (recommended, handles everything)**
```bash
git init -b main
git add -A          # .gitignore auto-skips node_modules
git commit -m "Pixora Final v1.0"
git remote add origin https://github.com/YOURNAME/pixora.git
git push -u origin main
```

**Rule:** NEVER upload `node_modules/`, `dist/`, or `.env` to GitHub.
`npm install` recreates `node_modules` on any machine from `package.json`.
