# MUSUBI Backend — real registrations (Supabase project: “MUSUBI HACKATHON”)

Every registration on the site is a real row in Postgres. There is **no
demo mode and no localStorage fallback** — if the backend env vars are not
configured, the form refuses to submit instead of pretending to save.

```
Browser form ──► src/hackathon/registrations.ts ──► Supabase REST API
                                                      │
                                   musubi_registrations table (Postgres)
                                   ticket_code · name · email · phone
                                   track · team_size (2–4 / solo-match)
                                   team_name · dietary_preference · why
```

## Where the data lives

- **Supabase project:** `MUSUBI HACKATHON` (region `ap-south-1`, Mumbai)
- **Table:** `public.musubi_registrations` — schema in
  [`supabase/schema.sql`](supabase/schema.sql)
- **View registrations:** Supabase Dashboard → MUSUBI HACKATHON →
  Table Editor → `musubi_registrations`

## Rules enforced by the database

- `email` is **UNIQUE** — one ticket per hacker, duplicates rejected by
  Postgres itself.
- `team_size` must be *Solo — match me*, *Team of 2*, *Team of 3* or
  *Team of 4* (checked in SQL).
- `dietary_preference` must be Vegetarian / Non-vegetarian / Vegan.
- **RLS on:** the public publishable key may only INSERT. Nobody can read
  names/emails through the API — organisers read them in the dashboard.
- `registration_count()` RPC returns only a number for the public
  “N hackers already registered” badge.

## Test the registration setup yourself

1. Open the preview link → scroll to **Register**.
2. Fill the form (use your own email) → **Register free**.
3. You should get a confetti burst + a ticket code `MUSUBI-2027-XXXXX`.
4. Open Supabase Dashboard → **MUSUBI HACKATHON** → Table Editor →
   `musubi_registrations` — your row is there.
5. Try registering again with the same email → the database rejects it
   with “This email is already registered…”.

## Environment variables

Local/preview (`.env`, never committed — see `.env.example`):

```
VITE_SUPABASE_URL=https://<project-ref>.supabase.co
VITE_SUPABASE_ANON_KEY=<publishable key from Project Settings → API>
```

**Vercel:** add the same two variables in Project Settings →
Environment Variables, then redeploy. (Do this when you ask to deploy.)

## Confirmation emails 📧

After every successful registration the site calls the
**`send-confirmation`** Supabase Edge Function
([`supabase/functions/send-confirmation/index.ts`](supabase/functions/send-confirmation/index.ts)).
It re-verifies the ticket + email pair in the database (service-role key,
server-side), then sends a designed confirmation email via **Resend** and
stamps `confirmation_email_sent_at` on the row so you can see in the
dashboard who was emailed. Email failure never blocks a registration.

**Status: LIVE** ✅ — `RESEND_API_KEY` is stored as a Supabase secret in
the MUSUBI HACKATHON project and a real confirmation email was sent and
accepted by Resend (HTTP 200) for the first registered hacker; the row is
stamped in `confirmation_email_sent_at`. New registrations are emailed
automatically.

Remaining Resend limitation: with the test sender
(`onboarding@resend.dev`) Resend only delivers to the Resend account
owner's email. To email *participants* at any address, verify your own
domain in Resend (Domains → Add, add the DNS records), then set
`MUSUBI_FROM_EMAIL = no-reply@yourdomain.com` as a Supabase secret —
no code change needed.

> Implementation note: the function uses plain `fetch()` (PostgREST +
> Resend) with zero imports. An earlier version importing
> `@supabase/supabase-js` from esm.sh failed to boot in the Edge
> runtime (`BOOT_ERROR`); the zero-import version is deployed+verified.

## Fresh-setup notes

The schema was applied to the MUSUBI HACKATHON project and smoke-tested
(insert → count → delete). To reproduce on another project, run
`supabase/schema.sql` in SQL Editor once.
