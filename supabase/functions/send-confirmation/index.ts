// MUSUBI DELHI — confirmation email edge function
// -------------------------------------------------
// Invoked by the website right after a successful registration insert.
// It re-checks the ticket_code + email pair against the database with the
// service-role key (so nobody can spam arbitrary inboxes), then sends a
// designed confirmation email via Resend.
//
// Secrets (Supabase Dashboard → MUSUBI HACKATHON → Settings → Edge
// Functions / Secrets, or `supabase secrets set`):
//   RESEND_API_KEY      required to actually send (https://resend.com)
//   MUSUBI_FROM_EMAIL   optional, default onboarding@resend.dev
//                       (use your verified domain sender when you add one)
//   MUSUBI_FROM_NAME    optional, default "MUSUBI DELHI Hackathon"
//
// If RESEND_API_KEY is missing the function returns { skipped: true } so
// registrations never break — add the key and emails start flowing with
// no code change.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#x27;");
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (req.method !== "POST") {
    return json({ error: "method not allowed" }, 405);
  }

  let ticketCode = "";
  let email = "";
  try {
    const payload = await req.json();
    ticketCode = String(payload?.ticket_code ?? "").trim().toUpperCase();
    email = String(payload?.email ?? "").trim().toLowerCase();
  } catch {
    return json({ error: "invalid JSON body" }, 400);
  }

  if (!/^MUSUBI-2027-[A-Z0-9]{5}$/.test(ticketCode) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return json({ error: "ticket_code and a valid email are required" }, 400);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  if (!supabaseUrl || !serviceKey) {
    return json({ error: "server not configured" }, 500);
  }

  const admin = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false },
  });

  // Verify this ticket/email pair really exists before sending anything.
  const { data: row, error: lookupError } = await admin
    .from("musubi_registrations")
    .select("ticket_code, full_name, email, track, team_size, team_name, dietary_preference")
    .eq("ticket_code", ticketCode)
    .eq("email", email)
    .maybeSingle();

  if (lookupError || !row) {
    return json({ error: "registration not found" }, 404);
  }

  const resendKey = Deno.env.get("RESEND_API_KEY") ?? "";
  if (!resendKey) {
    console.log("RESEND_API_KEY not configured — confirmation email skipped for", email);
    return json({ skipped: true, reason: "RESEND_API_KEY not configured" });
  }

  const fromName = Deno.env.get("MUSUBI_FROM_NAME") ?? "MUSUBI DELHI Hackathon";
  const fromEmail = Deno.env.get("MUSUBI_FROM_EMAIL") ?? "onboarding@resend.dev";
  const firstName = escapeHtml((row.full_name ?? "Hacker").split(" ")[0]);
  const teamLine = row.team_name ? `${escapeHtml(row.team_name)} · ` : "";
  const subject = `You're in! MUSUBI DELHI ticket ${row.ticket_code}`;

  const text = [
    `Kon'nichiwa ${firstName}!`,
    ``,
    `Your seat at MUSUBI DELHI Hackathon 2027 is confirmed.`,
    ``,
    `Ticket code: ${row.ticket_code}`,
    `Track (door): ${row.track}`,
    `Team: ${teamLine}${row.team_size}`,
    `Food: ${row.dietary_preference} (free, all day)`,
    ``,
    `When: Saturday, 30 January 2027 · 9:00 AM - 9:00 PM`,
    `Where: New Delhi — exact venue reveals soon (watch this inbox!)`,
    `Topic: revealed only at the venue, 10:00 AM sharp. Shh!`,
    ``,
    `Bring your laptop and charger. Breakfast, lunch, dinner and snacks are on us.`,
    ``,
    `See you through the door,`,
    `Team MUSUBI DELHI`,
  ].join("\n");

  const html = `<!doctype html>
<html lang="en"><body style="margin:0;padding:0;background:#0a0f2a;font-family:Arial,Helvetica,sans-serif;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#0a0f2a;padding:32px 16px;">
<tr><td align="center">
<table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px;width:100%;background:#fff6e9;border-radius:24px;overflow:hidden;">
<tr><td style="background:linear-gradient(135deg,#141b3d,#2b2a5e);padding:28px 32px;">
<p style="margin:0;color:#ffb37a;font-size:12px;letter-spacing:3px;font-weight:bold;">MUSUBI DELHI HACKATHON 2027</p>
<h1 style="margin:8px 0 0;color:#fff6e9;font-size:28px;line-height:1.2;">Kon'nichiwa, ${firstName}!</h1>
<p style="margin:10px 0 0;color:#ffc2d4;font-size:15px;">Your seat is confirmed. See you through the door.</p>
</td></tr>
<tr><td style="padding:28px 32px;">
<p style="margin:0 0 6px;color:#141b3d;font-size:13px;font-weight:bold;letter-spacing:2px;">YOUR TICKET CODE</p>
<p style="margin:0 0 20px;padding:16px;border:2px dashed #e63946;border-radius:14px;text-align:center;font-size:26px;font-weight:bold;letter-spacing:3px;color:#e63946;background:#fff;">${escapeHtml(row.ticket_code)}</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:15px;color:#141b3d;">
<tr><td style="padding:7px 0;color:#8a7f6a;">When</td><td style="padding:7px 0;text-align:right;font-weight:bold;">Sat, 30 Jan 2027 · 9 AM – 9 PM</td></tr>
<tr><td style="padding:7px 0;color:#8a7f6a;">Where</td><td style="padding:7px 0;text-align:right;font-weight:bold;">New Delhi — venue reveals soon</td></tr>
<tr><td style="padding:7px 0;color:#8a7f6a;">Your door</td><td style="padding:7px 0;text-align:right;font-weight:bold;">${escapeHtml(row.track)}</td></tr>
<tr><td style="padding:7px 0;color:#8a7f6a;">Team</td><td style="padding:7px 0;text-align:right;font-weight:bold;">${teamLine}${escapeHtml(row.team_size)}</td></tr>
<tr><td style="padding:7px 0;color:#8a7f6a;">Food</td><td style="padding:7px 0;text-align:right;font-weight:bold;">${escapeHtml(row.dietary_preference)} · free all day</td></tr>
<tr><td style="padding:7px 0;color:#8a7f6a;">Topic</td><td style="padding:7px 0;text-align:right;font-weight:bold;">Revealed at venue, 10:00 AM — shh!</td></tr>
</table>
<p style="margin:20px 0 0;color:#5c5344;font-size:14px;line-height:1.6;">Keep this email safe — your ticket code is your check-in pass in Delhi. The exact venue will be announced to registered hackers right here by email before the event. Bring a laptop and charger; breakfast, lunch, dinner and snacks are on us.</p>
</td></tr>
<tr><td style="background:#141b3d;padding:18px 32px;text-align:center;">
<p style="margin:0;color:#ffd166;font-size:13px;letter-spacing:2px;">結び — TIE YOUR IDEA TO THE STARS</p>
<p style="margin:8px 0 0;color:#9d97b8;font-size:12px;">Team MUSUBI DELHI · musubi-delhi.vercel.app</p>
</td></tr>
</table>
</td></tr>
</table>
</body></html>`;

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${resendKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: `${fromName} <${fromEmail}>`,
      to: [row.email],
      subject,
      html,
      text,
    }),
  });

  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    console.error("Resend send failed:", res.status, detail.slice(0, 300));
    return json({ error: "email provider rejected the send", detail: detail.slice(0, 300) }, 502);
  }

  const sent = await res.json().catch(() => ({}));
  // Mark the row so organisers can see who got their email (dashboard-only info).
  await admin
    .from("musubi_registrations")
    .update({ confirmation_email_sent_at: new Date().toISOString() })
    .eq("ticket_code", row.ticket_code);

  return json({ ok: true, id: (sent as { id?: string }).id ?? null });
});
