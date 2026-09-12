# Pixora — Backend Connection Guide

Pixora ships **offline-first**: without any setup, accounts + projects live in the
browser (localStorage). Add two Supabase keys and the app **automatically switches
to a real cloud backend** — no code changes needed.

---

## Option 1: Supabase (recommended, free, ~2 minutes)

### 1. Create a project
1. Go to **https://supabase.com** → Sign up / Log in → **New project**
2. Pick a name (e.g. `pixora`), a database password, and a region near you
3. Wait ~1 minute for provisioning

### 2. Copy your keys
1. Open **Project Settings → API**
2. Copy:
   - **Project URL** → e.g. `https://xyzcompany.supabase.co`
   - **anon / public key** → long `eyJhbGci...` token
3. ⚠️ Never use the `service_role` (secret) key in frontend code

### 3. Add `.env` in the project root

```bash
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-public-key
```

Then restart the dev server (`npm run dev`) or rebuild (`npm run build`).

### 4. Run the SQL schema
1. Open **Supabase → SQL Editor → New query**
2. Paste the schema from `src/lib/backend.ts` (`SUPABASE_SCHEMA`) — or copy it
   from inside the app: **More tab → Backend → SQL schema → Copy SQL**
3. Press **Run**

This creates:
- `profiles` — one row per user (name, avatar, plan, export/project counts)
- `projects` — saved edit stacks (`data` JSONB + thumbnails)
- **Row Level Security** policies so users only access their own rows
- A trigger that auto-creates a profile on every signup

### 5. Verify
- Reload Pixora — the header badge flips from **LOCAL** to **CLOUD**
- Sign up with a new email → check **Supabase → Authentication → Users**
- Save a project → check **Supabase → Table Editor → projects**

### (Optional) Email confirmations
By default Supabase may require email confirmation. For quick testing:
**Authentication → Providers → Email → Confirm email: OFF**.
Turn it back ON for production.

---

## Option 2: Firebase (alternative)

If you prefer Firebase:
1. Create a project at https://console.firebase.google.com
2. Enable **Authentication → Email/Password** + **Firestore**
3. `npm install firebase`
4. Replace `getSupabase()` calls in `src/lib/backend.ts` with Firebase Auth +
   Firestore equivalents (same interface: signup/login/logout/list/save/delete)

The `BackendMode` pattern in `src/lib/backend.ts` is designed for this swap.

## Option 3: Custom backend (Node + Postgres)

1. Build a small Express/Fastify API with endpoints:
   `POST /auth/signup`, `POST /auth/login`, `GET/POST/DELETE /projects`
2. Use Postgres (`profiles`, `projects` tables mirroring the Supabase schema)
3. Add `VITE_API_URL` to `.env` and implement a `rest` mode in
   `src/lib/backend.ts` using `fetch` with JWT in `Authorization` headers

---

## How the code is organized

| File | Role |
|---|---|
| `src/lib/backend.ts` | Detects cloud keys, creates Supabase client, holds SQL + steps |
| `src/lib/auth.tsx` | Dual-mode auth: Supabase Auth when cloud, localStorage fallback |
| `src/lib/projects.ts` | `list/save/deleteProjectAsync` — cloud-first, local mirror for offline |
| `src/components/BackendPanel.tsx` | In-app guide: status, 5 steps, copyable `.env` + SQL |
| `src/components/AuthModal.tsx` | Signup/login UI + `BackendBadge` (Local/Cloud pill) |

## Deploying with the backend

- **Vercel / Netlify**: add the two `VITE_*` variables in
  Project Settings → Environment Variables, then redeploy
- **Any static host**: set the env vars at build time
  (`VITE_SUPABASE_URL=... npm run build`)

Without the variables the build still works — it just runs in Local mode.
