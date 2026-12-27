import { createHash } from "crypto";
import { createServiceClient } from "@/lib/supabase/service";

const POLICY_VERSION = "2026-12-15";
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// A per-instance backstop, not a replacement for a shared production rate limiter.
const attempts = new Map<string, { count: number; until: number }>();

function normalizePhone(value: string) {
  return value.replace(/[^\d+]/g, "").replace(/^00/, "+");
}

function hash(value: string, secret: string) {
  return createHash("sha256").update(`${secret}:${value}`).digest("hex");
}

function escapeHtml(value: string) { return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }

async function notifyTelegram(lead: { id: string; fullName: string; phone: string; email: string; intent: string; message: string; propertyName: string; referenceProperty: string; requestType: string; searchMode: string; preferredCity: string; preferredDistrict: string; preferredRooms: string; preferredBudget: string }) {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  const chatId = process.env.TELEGRAM_CHAT_ID?.trim();
  if (!token || !chatId) return false;
  const label = lead.intent === "property_owner" ? "Собственник" : lead.intent === "residence_request" ? "Подбор" : "Заявка";
  const text = [`<b>Новая заявка — ${label}</b>`, `<b>${escapeHtml(lead.fullName)}</b>`, escapeHtml(lead.phone || lead.email), lead.propertyName ? `Объект: ${escapeHtml(lead.propertyName)}` : "", lead.referenceProperty ? `Похожий объект: ${escapeHtml(lead.referenceProperty)}` : "", lead.requestType ? `Запрос: ${escapeHtml(lead.requestType)}` : "", lead.searchMode ? `Цель: ${escapeHtml(lead.searchMode)}` : "", lead.preferredCity ? `Город: ${escapeHtml(lead.preferredCity)}` : "", lead.preferredDistrict ? `Район: ${escapeHtml(lead.preferredDistrict)}` : "", lead.preferredRooms ? `Комнаты: ${escapeHtml(lead.preferredRooms)}` : "", lead.preferredBudget ? `Бюджет: ${escapeHtml(lead.preferredBudget)}` : "", lead.message ? `\n${escapeHtml(lead.message)}` : "", `\nID: <code>${escapeHtml(lead.id)}</code>`].filter(Boolean).join("\n");
  const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, { method: "POST", headers: { "Content-Type": "application/json" }, signal: AbortSignal.timeout(5000), body: JSON.stringify({ chat_id: chatId, text, parse_mode: "HTML", disable_web_page_preview: true }) });
  return response.ok;
}

export async function POST(request: Request) {
  try {
    const size = Number(request.headers.get("content-length") || 0);
    if (size > 16384) return Response.json({ error: "Request too large." }, { status: 413 });
    const body = await request.json();
    if (body.website) return Response.json({ ok: true }, { status: 201 });
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
    if (ip) {
      const now = Date.now();
      if (attempts.size > 10000) for (const [key, value] of attempts) if (value.until < now) attempts.delete(key);
      const key = hash(ip, process.env.LEAD_FINGERPRINT_SECRET || "rate-limit");
      const previous = attempts.get(key);
      const current = previous && previous.until > now ? previous : { count: 0, until: now + 600000 };
      current.count += 1; attempts.set(key, current);
      if (current.count > 10) return Response.json({ error: "Too many requests. Please try later." }, { status: 429 });
    }
    const fullName = typeof body.fullName === "string" ? body.fullName.trim().slice(0, 120) : "";
    const phone = typeof body.phone === "string" ? normalizePhone(body.phone) : "";
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase().slice(0, 254) : "";
    const message = typeof body.message === "string" ? body.message.trim().slice(0, 1200) : "";
    const locale = ["tr", "en", "ru"].includes(body.locale) ? body.locale : "tr";
    const intent = ["general", "residence_request", "property_owner"].includes(body.intent) ? body.intent : "general";
    const leadContext = body.leadContext && typeof body.leadContext === "object" && !Array.isArray(body.leadContext) ? body.leadContext : {};

    if (fullName.length < 2 || (!phone && !email) || (phone && (phone.replace(/\D/g, "").length < 7 || phone.replace(/\D/g, "").length > 15)) || (email && !emailPattern.test(email))) {
      return Response.json({ error: "Please provide a name and a valid phone number or email." }, { status: 400 });
    }
    if (body.privacyAccepted !== true || body.contactAccepted !== true) {
      return Response.json({ error: "Privacy notice acknowledgement is required." }, { status: 400 });
    }

    const fingerprintSecret = process.env.LEAD_FINGERPRINT_SECRET;
    if (!fingerprintSecret) throw new Error("Lead fingerprint secret is not configured.");

    const safeText = (value: unknown, limit: number) => typeof value === "string" ? value.slice(0, limit) : null;
    const forwardedFor = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "";
    const userAgent = request.headers.get("user-agent") ?? "";
    const contactFingerprint = hash(phone || email, fingerprintSecret);
    const { data, error } = await createServiceClient().rpc("capture_public_lead", {
      p_full_name: fullName,
      p_phone: phone || null,
      p_email: email || null,
      p_contact_fingerprint: contactFingerprint,
      p_locale: locale,
      p_message: message || null,
      p_source_type: "website_widget",
      p_utm_source: safeText(body.utmSource, 200),
      p_utm_medium: safeText(body.utmMedium, 200),
      p_utm_campaign: safeText(body.utmCampaign, 200),
      p_landing_path: safeText(body.landingPath, 500) || "/",
      p_referrer_host: safeText(body.referrerHost, 255),
      p_policy_version: POLICY_VERSION,
      p_ip_hash: forwardedFor ? hash(forwardedFor, fingerprintSecret) : null,
      p_user_agent_hash: userAgent ? hash(userAgent, fingerprintSecret) : null,
      p_marketing_consent: body.marketingAccepted === true,
      p_lead_intent: intent,
      p_lead_context: leadContext,
    });

    if (error) throw error;
    const telegramDelivered = await notifyTelegram({ id: String(data), fullName, phone, email, intent, message, propertyName: safeText(leadContext.propertyName, 250) || "", referenceProperty: safeText(leadContext.referenceProperty, 250) || "", requestType: safeText(leadContext.requestType, 120) || "", searchMode: safeText(leadContext.searchMode, 120) || "", preferredCity: safeText(leadContext.preferredCity, 120) || "", preferredDistrict: safeText(leadContext.preferredDistrict, 120) || "", preferredRooms: safeText(leadContext.preferredRooms, 80) || "", preferredBudget: safeText(leadContext.preferredBudget, 120) || "" }).catch(() => false);
    if (!telegramDelivered) console.error("Telegram notification was not delivered; the lead is saved.");
    if (telegramDelivered) await createServiceClient().from("lead_events").insert({ agency_id: (await createServiceClient().from("leads").select("agency_id").eq("id", data).single()).data?.agency_id, lead_id: data, event_type: "telegram_notified", metadata: { channel: "telegram" } });
    return Response.json({ leadId: data }, { status: 201 });
  } catch (error) {
    console.error("Lead capture failed", error);
    return Response.json({ error: "We could not save your request. Please try WhatsApp." }, { status: 500 });
  }
}
