import { NextResponse } from "next/server";
import nodemailer from "nodemailer";
import { createSupabaseAdminClient } from "../../../../../utils/supabase/client";

/**
 * Tar imot leads fra skjemaene på nettsidene og fra ladekalkulatoren
 * (pvdepot), lagrer dem i Soleklart-dashbordet og varsler på e-post.
 *
 * - Kilde (lead_source): oppref → "openai", gclid → "google",
 *   fbclid → "facebook", ellers "organic". Nettsiden tar bare vare på den
 *   siste klikk-ID-en, så det finnes høyst én.
 * - Type (lead_type): "lading" for bedriftslading, ellers "sol". Alle leads
 *   kommer inn under Kontakter (status 6) i dashbordet. Ladekontakter har
 *   merket «Lading» og flyttes til ladekolonnen i pipelinen med «Opprett avtale».
 * - Varsel: e-post til LEAD_NOTIFY_TO (kommaseparert) via SMTP_* i .env.
 *   En feil i varslingen stopper aldri lagringen.
 */

// Kontakter i dashbordet. Gjelder både sol og lading (Asbjørn, 30.11.2026).
const CONTACT_STATUS = 6;

const SOURCE_LABEL = {
  openai: "OpenAI (ChatGPT-annonse)",
  google: "Google Ads",
  facebook: "Meta (Facebook/Instagram)",
  organic: "Organisk / direkte",
};

const clean = (v, max = 500) => (typeof v === "string" ? v.trim().slice(0, max) : "");

function sourceFor({ oppref, gclid, fbclid }) {
  if (oppref) return "openai";
  if (gclid) return "google";
  if (fbclid) return "facebook";
  return "organic";
}

export async function POST(req) {
  try {
    const body = await req.json();
    const site = clean(body.site, 60);
    const user_address = clean(body.user_address, 300);
    const user_name = clean(body.user_name, 200);
    // Firma (ladeskjemaet) lagres i eget felt i dashbordet
    const user_company = clean(body.user_company, 200);
    const user_phone = clean(body.user_phone, 40);
    const user_email = clean(body.user_email, 200);
    const user_equipment = clean(body.user_equipment, 200);
    const user_comment = clean(body.user_comment, 8000);
    const gclid = clean(body.gclid, 300);
    const fbclid = clean(body.fbclid, 400);
    const oppref = clean(body.oppref, 600);
    const utmCampaign = clean(body.utmCampaign, 200);

    if (!site || !user_address || !user_name || !user_phone || !user_email) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const lead_type = body.lead_type === "lading" ? "lading" : "sol";
    const lead_source = sourceFor({ oppref, gclid, fbclid });

    const client = createSupabaseAdminClient();

    const { data: installerGroup, error: installerError } = await client
      .from("installer_groups")
      .select("id, team_id")
      .eq("site", site.toLowerCase())
      .single();

    if (installerError || !installerGroup) {
      return NextResponse.json({ error: "Installer group not found" }, { status: 404 });
    }

    const { id: installer_group_id, team_id } = installerGroup;

    // Dashbordet leser «Tracking:»-blokken for gamle leads uten lead_source.
    const note = `
Type: ${lead_type === "lading" ? "Lading (bedriftslading)" : "Sol"}
Equipment: ${user_equipment}
Comment: ${user_comment}

Tracking:
kilde: ${lead_source}
gclid: ${gclid}
fbclid: ${fbclid}
oppref: ${oppref}
utmCampaign: ${utmCampaign}
`;

    const row = {
      team_id,
      installer_group_id,
      person_info: user_name,
      ...(user_company && { company: user_company }),
      address: user_address,
      phone: user_phone,
      email: user_email,
      status: CONTACT_STATUS,
      lead_source,
      lead_type,
      note,
    };

    let { data: lead, error: leadError } = await client.from("leads").insert(row).select().single();

    // Til migreringen for lead_type er kjørt i Supabase: lagre uten kolonnen,
    // så ingen leads går tapt. Typen står fortsatt i notatet («Type: Lading»).
    if (leadError && /lead_type/.test(leadError.message || "")) {
      console.warn("[leads/create] lead_type mangler i databasen, lagrer uten kolonnen");
      const { lead_type: _omit, ...withoutType } = row;
      ({ data: lead, error: leadError } = await client.from("leads").insert(withoutType).select().single());
    }

    if (leadError) throw leadError;

    await notify({ lead, site, lead_type, lead_source, user_name, user_company, user_phone, user_email, user_address, user_equipment, user_comment, utmCampaign });

    return NextResponse.json({ success: true, lead });
  } catch (err) {
    console.error("POST /api/leads/create error:", err);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

const esc = (s) =>
  String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

/** E-post om nytt lead til alle i LEAD_NOTIFY_TO. Feiler stille (logges). */
async function notify(d) {
  const to = (process.env.LEAD_NOTIFY_TO || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env;
  if (!to.length) return;
  if (!SMTP_HOST || !SMTP_PORT || !SMTP_USER || !SMTP_PASS) {
    console.error("[leads/create] LEAD_NOTIFY_TO er satt, men SMTP_* mangler. Ingen e-post sendt.");
    return;
  }

  const kind = d.lead_type === "lading" ? "Lading" : "Sol";
  const source = SOURCE_LABEL[d.lead_source] || d.lead_source;
  const dashboard = process.env.LEAD_DASHBOARD_URL
    ? `${process.env.LEAD_DASHBOARD_URL.replace(/\/$/, "")}/dashboard/leads/${d.lead.id}`
    : "";
  const subject = `Nytt lead (${kind}) – ${d.user_company || d.user_name} – ${source}`;

  const rows = [
    ["Type", kind],
    ["Kilde", source],
    ["Nettside", d.site],
    ["Firma", d.user_company],
    ["Navn", d.user_name],
    ["Telefon", d.user_phone],
    ["E-post", d.user_email],
    ["Adresse", d.user_address],
    ["Ønsker", d.user_equipment],
    ["Kampanje", d.utmCampaign],
  ].filter(([, v]) => v);

  const html = `
<div style="font-family:Arial,sans-serif;font-size:14px;color:#13233a">
  <h2 style="margin:0 0 12px">Nytt lead: ${esc(kind)}</h2>
  <table cellpadding="6" style="border-collapse:collapse">
    ${rows.map(([k, v]) => `<tr><td style="color:#4a5b73;padding-right:16px">${esc(k)}</td><td><strong>${esc(v)}</strong></td></tr>`).join("")}
  </table>
  ${dashboard ? `<p><a href="${esc(dashboard)}">Åpne leadet i Soleklart-dashbordet</a></p>` : ""}
  ${d.user_comment ? `<h3 style="margin:18px 0 6px">Kommentar og kalkyle</h3><pre style="white-space:pre-wrap;font-family:inherit;background:#f3f4f7;padding:12px;border-radius:8px">${esc(d.user_comment)}</pre>` : ""}
</div>`;

  try {
    const transporter = nodemailer.createTransport({
      host: SMTP_HOST,
      port: Number(SMTP_PORT),
      secure: Number(SMTP_PORT) === 465,
      auth: { user: SMTP_USER, pass: SMTP_PASS },
    });
    await transporter.sendMail({
      from: `"Soleklart leads" <${SMTP_USER}>`,
      to,
      replyTo: d.user_email || undefined,
      subject,
      html,
      text: rows.map(([k, v]) => `${k}: ${v}`).join("\n") + (dashboard ? `\n\n${dashboard}` : "") + (d.user_comment ? `\n\n${d.user_comment}` : ""),
    });
  } catch (err) {
    console.error("[leads/create] E-postvarsel feilet:", err);
  }
}
