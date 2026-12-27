// MUSUBI DELHI — confirmation email edge function
// -------------------------------------------------
// Invoked by the website right after a successful registration insert.
// It re-checks the ticket_code + email pair against the database, then
// sends a designed confirmation email via Resend and stamps
// confirmation_email_sent_at on the row.
//
// Implementation note: this function deliberately uses plain fetch()
// against PostgREST + Resend instead of importing @supabase/supabase-js.
// An earlier version that imported the JS client from esm.sh failed to
// boot in the Edge runtime (BOOT_ERROR); the zero-import version is the
// deployed, verified one. Keep it that way unless you re-test the boot.
//
// Secrets (Supabase Dashboard → MUSUBI HACKATHON → Settings → Edge
// Functions, already set for RESEND_API_KEY):
//   RESEND_API_KEY      required to actually send (https://resend.com)
//   MUSUBI_FROM_EMAIL   optional, default onboarding@resend.dev
//                       (switch to your verified domain sender when added)
//   MUSUBI_FROM_NAME    optional, default "MUSUBI DELHI Hackathon"
//
// If RESEND_API_KEY is missing the function returns { skipped: true } so
// registrations never break.

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function esc(s: string): string {
  return String(s || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#x27;");
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "method not allowed" }, 405);

  let ticket = "";
  let email = "";
  try {
    const p = await req.json();
    ticket = String(p.ticket_code || "").trim().toUpperCase();
    email = String(p.email || "").trim().toLowerCase();
  } catch {
    return json({ error: "invalid JSON" }, 400);
  }

  if (
    !ticket.startsWith("MUSUBI-2027-") ||
    ticket.length !== 17 ||
    email.indexOf("@") < 1 ||
    email.indexOf(".") < 3
  ) {
    return json({ error: "ticket_code and valid email required" }, 400);
  }

  const base = Deno.env.get("SUPABASE_URL") || "";
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
  if (!base || !serviceKey) return json({ error: "server not configured" }, 500);

  const headers = {
    apikey: serviceKey,
    Authorization: "Bearer " + serviceKey,
    "Content-Type": "application/json",
  };

  // Verify this ticket/email pair really exists before sending anything.
  const lookupUrl =
    base +
    "/rest/v1/musubi_registrations?select=ticket_code,full_name,email,track,team_size,team_name,dietary_preference" +
    "&ticket_code=eq." + encodeURIComponent(ticket) +
    "&email=eq." + encodeURIComponent(email);
  const lookupRes = await fetch(lookupUrl, { headers });
  if (!lookupRes.ok) return json({ error: "lookup failed" }, 502);
  const rows = await lookupRes.json().catch(() => []);
  if (!Array.isArray(rows) || rows.length === 0) {
    return json({ error: "registration not found" }, 404);
  }
  const row = rows[0];

  const resendKey = Deno.env.get("RESEND_API_KEY") || "";
  if (!resendKey) {
    console.log("RESEND_API_KEY not configured — confirmation email skipped for", email);
    return json({ skipped: true, reason: "RESEND_API_KEY not configured" });
  }

  const fromName = Deno.env.get("MUSUBI_FROM_NAME") || "MUSUBI DELHI Hackathon";
  const fromEmail = Deno.env.get("MUSUBI_FROM_EMAIL") || "onboarding@resend.dev";
  const first = esc(String(row.full_name || "Hacker").split(" ")[0]);
  const teamLine = row.team_name ? esc(row.team_name) + " · " : "";
  const NL = String.fromCharCode(10);

  const text = [
    "Kon'nichiwa " + first + "!",
    "",
    "Your seat at MUSUBI DELHI Hackathon 2027 is confirmed.",
    "",
    "Ticket code: " + row.ticket_code,
    "Track (door): " + row.track,
    "Team: " + teamLine + row.team_size,
    "Food: " + row.dietary_preference + " (free, all day)",
    "",
    "When: Saturday, 30 January 2027 - 9:00 AM to 9:00 PM",
    "Where: New Delhi — exact venue reveals soon (watch this inbox!)",
    "Topic: revealed only at the venue, 10:00 AM sharp. Shh!",
    "",
    "Bring your laptop and charger. Breakfast, lunch, dinner and snacks are on us.",
    "",
    "See you through the door,",
    "Team MUSUBI DELHI",
  ].join(NL);

  const html = `<!doctype html><html><body style="margin:0;background:#0a0f2a;font-family:Arial,Helvetica,sans-serif;padding:32px 16px;"><div style="max-width:560px;margin:0 auto;background:#fff6e9;border-radius:24px;overflow:hidden;"><div style="background:#141b3d;padding:28px 32px;"><p style="margin:0;color:#ffb37a;font-size:12px;letter-spacing:3px;font-weight:bold;">MUSUBI DELHI HACKATHON 2027</p><h1 style="margin:8px 0 0;color:#fff6e9;font-size:28px;">Kon'nichiwa, ${first}!</h1><p style="margin:10px 0 0;color:#ffc2d4;">Your seat is confirmed. See you through the door.</p></div><div style="padding:28px 32px;"><p style="margin:0 0 6px;color:#141b3d;font-size:13px;font-weight:bold;letter-spacing:2px;">YOUR TICKET CODE</p><p style="margin:0 0 20px;padding:16px;border:2px dashed #e63946;border-radius:14px;text-align:center;font-size:26px;font-weight:bold;letter-spacing:3px;color:#e63946;background:#ffffff;">${esc(row.ticket_code)}</p><p style="margin:0;color:#141b3d;font-size:15px;line-height:1.7;"><b>When:</b> Sat, 30 Jan 2027 · 9 AM – 9 PM<br><b>Where:</b> New Delhi — exact venue reveals soon<br><b>Your door:</b> ${esc(row.track)}<br><b>Team:</b> ${teamLine}${esc(row.team_size)}<br><b>Food:</b> ${esc(row.dietary_preference)} · free all day<br><b>Topic:</b> Revealed at the venue, 10:00 AM — shh!</p><p style="margin:20px 0 0;color:#5c5344;font-size:14px;line-height:1.6;">Keep this email safe — your ticket code is your check-in pass in Delhi. The exact venue will be announced to registered hackers by email before the event. Bring a laptop and charger; breakfast, lunch, dinner and snacks are on us.</p></div><div style="background:#141b3d;padding:18px 32px;text-align:center;"><p style="margin:0;color:#ffd166;font-size:13px;letter-spacing:2px;">TIE YOUR IDEA TO THE STARS</p><p style="margin:8px 0 0;color:#9d97b8;font-size:12px;">Team MUSUBI DELHI · musubi-delhi.vercel.app</p></div></div></body></html>`;

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: "Bearer " + resendKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: fromName + " <" + fromEmail + ">",
      to: [row.email],
      subject: "You're in! MUSUBI DELHI ticket " + row.ticket_code,
      html,
      text,
    }),
  });

  if (!res.ok) {
    const d = await res.text().catch(() => "");
    console.error("Resend send failed:", res.status, d.slice(0, 300));
    return json({ error: "email provider rejected", detail: d.slice(0, 300) }, 502);
  }

  const sent = await res.json().catch(() => ({}));
  await fetch(
    base + "/rest/v1/musubi_registrations?ticket_code=eq." + encodeURIComponent(ticket),
    {
      method: "PATCH",
      headers: { ...headers, Prefer: "return=minimal" },
      body: JSON.stringify({
        confirmation_email_sent_at: new Date().toISOString(),
      }),
    },
  );

  return json({ ok: true, id: sent.id || null });
});
