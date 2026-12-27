/**
 * MUSUBI — real registration backend (Supabase project “MUSUBI HACKATHON”).
 *
 * Every registration is inserted into the `musubi_registrations` Postgres
 * table. There is no demo/local mode: if the backend env vars are missing
 * the form fails loudly instead of pretending to save anything.
 *
 * - Duplicate emails are rejected by a UNIQUE constraint in Postgres.
 * - RLS: the public key may only INSERT; organisers read rows in the
 *   Supabase dashboard (Table Editor → musubi_registrations).
 * - The “N hackers registered” badge uses the registration_count() RPC,
 *   which returns only a count — never anyone's personal data.
 *
 * Schema: supabase/schema.sql  ·  Setup guide: BACKEND.md
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export type RegistrationInput = {
  name: string;
  email: string;
  phone: string;
  track: string;
  teamSize: string;
  teamName: string;
  dietary: string;
  why: string;
};

export type RegistrationResult = {
  ticketCode: string;
};

const env = (key: string): string => {
  try {
    const v = (import.meta.env as unknown as Record<string, string | undefined>)[key];
    return (v || "").trim();
  } catch {
    return "";
  }
};

const SUPABASE_URL = env("VITE_SUPABASE_URL");
const SUPABASE_KEY =
  env("VITE_SUPABASE_ANON_KEY") || env("VITE_SUPABASE_PUBLISHABLE_KEY");

export const BACKEND_CONFIGURED =
  SUPABASE_URL.startsWith("https://") && SUPABASE_KEY.length > 20;

let client: SupabaseClient | null = null;
function supabase(): SupabaseClient | null {
  if (!BACKEND_CONFIGURED) return null;
  if (!client) {
    client = createClient(SUPABASE_URL, SUPABASE_KEY, {
      auth: { persistSession: false },
    });
  }
  return client;
}

export function makeTicketCode(): string {
  return `MUSUBI-2027-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
}

const DUPLICATE_MSG =
  "This email is already registered for MUSUBI. One ticket per hacker — check your inbox (and spam) for your ticket code.";

export async function registerHacker(
  input: RegistrationInput,
): Promise<RegistrationResult> {
  const db = supabase();
  if (!db) {
    throw new Error(
      "Registrations are temporarily unavailable. Please try again in a little while.",
    );
  }

  // NOTE: no .select() after insert on purpose. Reading the row back
  // (INSERT … RETURNING) requires a SELECT policy under RLS, which would
  // publicly expose everyone's email/name. The ticket code is generated
  // above, so we already know it — insert and done. (This was the cause
  // of the "new row violates row-level security policy" error.)
  const ticketCode = makeTicketCode();
  const email = input.email.trim().toLowerCase();
  const { error } = await db.from("musubi_registrations").insert({
    ticket_code: ticketCode,
    full_name: input.name.trim(),
    email,
    phone: input.phone.trim(),
    track: input.track,
    team_size: input.teamSize,
    team_name: input.teamName.trim(),
    dietary_preference: input.dietary,
    why: input.why.trim(),
  });

  if (error) {
    if ((error as { code?: string }).code === "23505") {
      throw new Error(DUPLICATE_MSG);
    }
    throw new Error(
      `We couldn't save your registration (${error.message}). Please try again in a moment.`,
    );
  }

  // Fire-and-forget confirmation email. The Edge Function re-verifies
  // ticket + email against the database server-side before sending, and
  // registration success never waits on (or fails because of) email.
  void db.functions
    .invoke("send-confirmation", { body: { ticket_code: ticketCode, email } })
    .catch(() => undefined);

  return { ticketCode };
}

/** Live “hackers registered” count via the registration_count() RPC. */
export async function fetchRegistrationCount(): Promise<number | null> {
  const db = supabase();
  if (!db) return null;
  try {
    const { data, error } = await db.rpc("registration_count");
    if (!error && typeof data === "number") return data;
    return null;
  } catch {
    return null;
  }
}
