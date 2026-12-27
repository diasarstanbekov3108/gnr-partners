"use client";

import { useState, type FormEvent } from "react";
import type { PropertyDetails } from "./property-dialog";

type Locale = "tr" | "en" | "ru";
const text = {
  ru: { title: "Заявка на квартиру", future: "Запросить будущие даты", name: "Ваше имя", contact: "Телефон или e-mail", dates: "Желаемые даты или срок (необязательно)", consent: "Я ознакомился(-ась) с уведомлением о конфиденциальности и согласен(-на) на обработку данных для этой заявки.", submit: "Отправить заявку", sending: "Отправляем…", success: "Заявка отправлена. Менеджер свяжется с вами для уточнения условий.", error: "Не удалось отправить заявку. Свяжитесь с нами через WhatsApp.", request: "Заявка на конкретный объект", futureRequest: "Уточнить доступность на будущий срок" },
  en: { title: "Request this property", future: "Ask about future availability", name: "Your name", contact: "Phone or email", dates: "Preferred dates or term (optional)", consent: "I have read the privacy notice and agree to the processing of my data for this request.", submit: "Send request", sending: "Sending…", success: "Request sent. Our team will contact you to discuss the details.", error: "Could not send your request. Please contact us on WhatsApp.", request: "Request for a specific property", futureRequest: "Ask about future availability" },
  tr: { title: "Bu ilan için talep oluşturun", future: "Gelecek tarihler için bilgi alın", name: "Adınız", contact: "Telefon veya e-posta", dates: "Tercih edilen tarihler veya süre (isteğe bağlı)", consent: "KVKK aydınlatma metnini okudum ve başvurum için verilerimin işlenmesini kabul ediyorum.", submit: "Talebi gönder", sending: "Gönderiliyor…", success: "Talebiniz gönderildi. Ekibimiz detaylar için sizinle iletişime geçecek.", error: "Talep gönderilemedi. Lütfen WhatsApp üzerinden bize ulaşın.", request: "Belirli bir ilan için talep", futureRequest: "Gelecekteki müsaitlik hakkında bilgi" },
} as const;

export function PropertyRequestForm({ property, locale }: { property: PropertyDetails; locale: Locale }) {
  const [status, setStatus] = useState<"idle" | "sending" | "success" | "error">("idle");
  const t = text[locale];
  const future = property.status !== "available";
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const contact = String(data.get("contact") || "").trim();
    const isEmail = contact.includes("@");
    setStatus("sending");
    try {
      const response = await fetch("/api/leads", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({
        fullName: data.get("fullName"), phone: isEmail ? "" : contact, email: isEmail ? contact : "", message: data.get("dates"), locale, intent: "residence_request",
        leadContext: { propertyId: property.id, propertyName: `${property.name} — ${property.area}`, requestType: future ? t.futureRequest : t.request },
        privacyAccepted: data.get("privacy") === "on", contactAccepted: true, marketingAccepted: false,
        landingPath: window.location.pathname, referrerHost: document.referrer ? new URL(document.referrer).host : null,
        utmSource: new URLSearchParams(window.location.search).get("utm_source"), utmMedium: new URLSearchParams(window.location.search).get("utm_medium"), utmCampaign: new URLSearchParams(window.location.search).get("utm_campaign"), website: data.get("website"),
      }) });
      if (!response.ok) throw new Error("Lead request failed");
      form.reset(); setStatus("success");
    } catch { setStatus("error"); }
  }
  return <form className="property-request-form" onSubmit={submit}>
    <h3>{future ? t.future : t.title}</h3>
    <p>{property.name} · {property.area}</p>
    <div className="form-trap" aria-hidden="true"><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
    <input name="fullName" required minLength={2} maxLength={120} placeholder={t.name} aria-label={t.name} />
    <input name="contact" required placeholder={t.contact} aria-label={t.contact} />
    <input name="dates" maxLength={500} placeholder={t.dates} aria-label={t.dates} />
    <label className="consent"><input type="checkbox" name="privacy" required /><span>{t.consent}</span></label>
    <button className="button accent" type="submit" disabled={status === "sending"}>{status === "sending" ? t.sending : t.submit}</button>
    <p className={`form-message ${status}`} role="status">{status === "success" ? t.success : status === "error" ? t.error : ""}</p>
  </form>;
}
