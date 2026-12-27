# MUSUBI Backend — real registrations (Supabase)

The registration form is wired to a real Postgres database via Supabase.
No mock data: submitting the form inserts a row into
`public.musubi_registrations`.

## How it works

```
Browser form ──► src/hackathon/registrations.ts ──► Supabase REST API
                                                      │
                                   musubi_registrations table (Postgres)
                                   ticket_code · name · email · phone
                                   track · team_size (2–4 / solo-match)
                                   team_name · dietary_preference · why
```

- **Duplicates are rejected by the database** itself (`email` is UNIQUE) —
  one ticket per hacker.
- **RLS is on:** the public (anon) key may only INSERT. Nobody can read
  emails/names through the API — organisers read registrations in the
  Supabase dashboard (Table Editor → `musubi_registrations`) or with the
  service-role key.
- **Live counter:** the RPC `registration_count()` returns only a number,
  used for the "N hackers already registered" badge.
- **Ticket codes** (`MUSUBI-2027-XXXXX`) are generated on submit and stored
  with the row; check-in on the day = match name/email/ticket.
- **Fallback:** if the env vars below are missing, the site runs in
  *demo mode* (localStorage) and the UI badge says so. Production must
  always set the env vars.

## Setup (already done for the preview project)

The schema in [`supabase/schema.sql`](supabase/schema.sql) has been applied
to the project's Supabase project (the `PIXORA` project, restored from pause).
To reproduce on a fresh project: create a project at supabase.com, then run
`supabase/schema.sql` in SQL Editor.

## Environment variables

Copy `.env.example` → `.env` (never commit `.env`):

```
VITE_SUPABASE_URL=https://<project-ref>.supabase.co
VITE_SUPABASE_ANON_KEY=<publishable/anon key from Project Settings → API>
```

## Deploying (Vercel)

When the site is deployed to Vercel, add the **same two variables** in
Vercel → Project → Settings → Environment Variables, then redeploy.
The preview link in Arena reads the local `.env` automatically.

## Next backend steps (when you're ready)

- Email the ticket + venue reveal to the registrant (Resend / SMTP)
- Organiser admin view (list/search registrations, export CSV)
- Team-matching board for solo hackers
