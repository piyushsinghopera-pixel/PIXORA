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

**One-time setup to switch emails on** (free Resend account):

1. Create a free account at https://resend.com → API Keys → create a key.
2. Give me the key (or set it yourself: Supabase Dashboard →
   MUSUBI HACKATHON → Settings → Edge Functions → Secrets):
   `RESEND_API_KEY = re_...`
3. Optional: verify your own domain in Resend and set
   `MUSUBI_FROM_EMAIL = you@yourdomain.com` (otherwise emails come from
   `onboarding@resend.dev`, which Resend only delivers to your own
   account email — that's Resend's test mode).

No code change is needed when the key is added — emails start flowing.

## Fresh-setup notes

The schema was applied to the MUSUBI HACKATHON project and smoke-tested
(insert → count → delete). To reproduce on another project, run
`supabase/schema.sql` in SQL Editor once.
