/**
 * MUSUBI — real registration backend (Supabase).
 *
 * - With VITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY set (see .env.example),
 *   registrations are inserted into the `musubi_registrations` Postgres
 *   table in Supabase (RLS: anyone may INSERT, only organisers can read —
 *   via the Supabase dashboard). Duplicate emails are rejected by a
 *   UNIQUE constraint in the database itself, not just in the UI.
 * - Without those env vars the site falls back to browser localStorage
 *   so local previews still work ("demo mode" is shown clearly in the UI).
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
  mode: "supabase" | "local";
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

export const BACKEND_MODE: "supabase" | "local" =
  SUPABASE_URL.startsWith("https://") && SUPABASE_KEY.length > 20
    ? "supabase"
    : "local";

let client: SupabaseClient | null = null;
function supabase(): SupabaseClient | null {
  if (BACKEND_MODE !== "supabase") return null;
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

const LOCAL_KEY = "musubi-registrations";

function readLocal(): RegistrationInput[] {
  try {
    return JSON.parse(localStorage.getItem(LOCAL_KEY) || "[]") as RegistrationInput[];
  } catch {
    return [];
  }
}

function saveLocalReceipt(record: RegistrationInput & { ticketCode: string }) {
  try {
    const prev = readLocal() as (RegistrationInput & { ticketCode: string })[];
    localStorage.setItem(LOCAL_KEY, JSON.stringify([...prev, record]));
  } catch {
    /* storage unavailable — the DB row is the source of truth */
  }
}

const DUPLICATE_MSG =
  "This email is already registered for MUSUBI. One ticket per hacker — check your inbox (and spam) for your ticket code.";

export async function registerHacker(
  input: RegistrationInput,
): Promise<RegistrationResult> {
  const ticketCode = makeTicketCode();
  const payload = {
    ticket_code: ticketCode,
    full_name: input.name.trim(),
    email: input.email.trim().toLowerCase(),
    phone: input.phone.trim(),
    track: input.track,
    team_size: input.teamSize,
    team_name: input.teamName.trim(),
    dietary_preference: input.dietary,
    why: input.why.trim(),
  };

  const db = supabase();
  if (db) {
    const { error } = await db.from("musubi_registrations").insert(payload);
    if (error) {
      if ((error as { code?: string }).code === "23505") {
        throw new Error(DUPLICATE_MSG);
      }
      throw new Error(
        `We couldn't save your registration (${error.message}). Please try again in a moment.`,
      );
    }
    saveLocalReceipt({ ...input, ticketCode });
    return { ticketCode, mode: "supabase" };
  }

  // Demo fallback (no backend env configured yet).
  const existing = readLocal();
  if (existing.some((r) => r.email.trim().toLowerCase() === payload.email)) {
    throw new Error(DUPLICATE_MSG);
  }
  saveLocalReceipt({ ...input, ticketCode });
  return { ticketCode, mode: "local" };
}

/** Live "hackers registered" count via the registration_count() RPC. */
export async function fetchRegistrationCount(): Promise<number | null> {
  const db = supabase();
  if (db) {
    try {
      const { data, error } = await db.rpc("registration_count");
      if (!error && typeof data === "number") return data;
    } catch {
      /* fall through to local count */
    }
  }
  return readLocal().length;
}
