"use client";

import { FormEvent, useState } from "react";

type Locale = "tr" | "en" | "ru";
type Intent = "property_owner" | "residence_request";
type Props = { locale: Locale; intent: Intent; context?: Record<string, string>; properties?: { id: string; name: string; area: string }[] };

const labels = {
  tr: {
    name: "Adınız", contact: "Telefon veya e-posta", message: "Ek notunuz (isteğe bağlı)", privacy: "KVKK aydınlatma metnini okudum ve başvurum için verilerimin işlenmesini kabul ediyorum.", marketing: "Yeni portföy ve haberleri almak istiyorum.", sending: "Gönderiliyor…", success: "Talebiniz alındı. Ekibimiz kısa süre içinde sizinle iletişime geçecek.", failure: "Gönderilemedi. Lütfen WhatsApp üzerinden bize ulaşın.",
    owner: { district: "Mülkün bulunduğu ilçe", type: "Mülk tipi", goal: "Talebiniz", submit: "Mülkümü değerlendirin", types: ["Daire", "Residence", "Villa", "Ticari mülk", "Diğer"], goals: ["Kiraya vermek", "Satmak", "Yönetim desteği almak"] },
    resident: { city: "Tercih edilen şehir", district: "Tercih edilen bölge (isteğe bağlı)", budget: "Bütçeniz (isteğe bağlı)", rooms: "İstediğiniz oda düzeni (örn. 4+1)", message: "İhtiyaçlarınızı ve tercihlerinizi anlatın (isteğe bağlı)", submit: "Kişisel seçim isteyin", cityOptions: ["İstanbul", "Antalya", "Fark etmez"] },
  },
  en: {
    name: "Your name", contact: "Phone or email", message: "Additional note (optional)", privacy: "I have read the privacy notice and agree to the processing of my data for this request.", marketing: "I would like to receive portfolio news and updates.", sending: "Sending…", success: "Your request is received. Our team will contact you shortly.", failure: "We could not send the request. Please contact us on WhatsApp.",
    owner: { district: "Property district", type: "Property type", goal: "What do you need?", submit: "Assess my property", types: ["Apartment", "Residence", "Villa", "Commercial", "Other"], goals: ["Let it", "Sell it", "Management support"] },
    resident: { city: "Preferred city", district: "Preferred area (optional)", budget: "Your budget (optional)", rooms: "Preferred layout (e.g. 4+1)", message: "Tell us about your needs and preferences (optional)", submit: "Request a personal selection", cityOptions: ["Istanbul", "Antalya", "No preference"] },
  },
  ru: {
    name: "Ваше имя", contact: "Телефон или e-mail", message: "Дополнительный комментарий (необязательно)", privacy: "Я ознакомился(-ась) с уведомлением о конфиденциальности и согласен(-на) на обработку данных для этой заявки.", marketing: "Хочу получать новости об объектах и предложениях.", sending: "Отправляем…", success: "Заявка принята. Команда свяжется с вами в ближайшее время.", failure: "Не удалось отправить заявку. Напишите нам в WhatsApp.",
    owner: { district: "Район объекта", type: "Тип объекта", goal: "Ваша задача", submit: "Оценить мой объект", types: ["Квартира", "Residence", "Вилла", "Коммерческий объект", "Другое"], goals: ["Сдать в аренду", "Продать", "Передать в управление"] },
    resident: { city: "Предпочтительный город", district: "Желаемый район (необязательно)", budget: "Ваш бюджет (необязательно)", rooms: "Желаемая планировка (например, 4+1)", message: "Расскажите о ваших пожеланиях и условиях (необязательно)", submit: "Запросить персональный подбор", cityOptions: ["Стамбул", "Анталья", "Неважно"] },
  },
} as const;

export function LeadForm({ locale, intent, context = {}, properties = [] }: Props) {
  const t = labels[locale];
  const [status, setStatus] = useState<"idle" | "sending" | "success" | "error">("idle");
  const isOwner = intent === "property_owner";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const contact = String(form.get("contact") || "").trim();
    const isEmail = contact.includes("@");
    const propertyId = String(form.get("propertyId") || "");
    const property = properties.find(item => item.id === propertyId);
    const requestType = String(form.get("requestType") || "");
    const leadContext = {
      ...context,
      ...(isOwner ? { district: String(form.get("district") || ""), propertyType: String(form.get("propertyType") || ""), ownerGoal: String(form.get("ownerGoal") || "") } : { propertyId: property?.id || "", propertyName: property ? `${property.name} — ${property.area}` : "", requestType, searchMode: String(form.get("searchMode") || ""), preferredCity: String(form.get("preferredCity") || ""), preferredDistrict: String(form.get("preferredDistrict") || ""), preferredBudget: String(form.get("preferredBudget") || ""), preferredRooms: String(form.get("preferredRooms") || "") }),
    };
    setStatus("sending");
    try {
      const response = await fetch("/api/leads", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({
        fullName: form.get("fullName"), phone: isEmail ? "" : contact, email: isEmail ? contact : "", message: form.get("message"), locale, intent, leadContext,
        privacyAccepted: form.get("privacy") === "on", contactAccepted: true, marketingAccepted: form.get("marketing") === "on",
        landingPath: window.location.pathname, referrerHost: document.referrer ? new URL(document.referrer).host : null,
        utmSource: new URLSearchParams(window.location.search).get("utm_source"), utmMedium: new URLSearchParams(window.location.search).get("utm_medium"), utmCampaign: new URLSearchParams(window.location.search).get("utm_campaign"), website: form.get("website"),
      }) });
      if (!response.ok) throw new Error("Lead request failed");
      formElement.reset(); setStatus("success");
    } catch { setStatus("error"); }
  }

  return <form className={`lead-form ${isOwner ? "owner-form" : "selection-form"}`} onSubmit={submit}>
    <div className="form-trap" aria-hidden="true"><label>Website<input name="website" type="text" tabIndex={-1} autoComplete="off" /></label></div>
    {!isOwner && context.referenceProperty && <p className="selection-reference">{locale === "ru" ? "Похожий объект:" : locale === "en" ? "Similar to:" : "Benzer ilan:"} {context.referenceProperty}</p>}
    <div className="lead-fields">
      <input name="fullName" required minLength={2} placeholder={t.name} />
      <input name="contact" required placeholder={t.contact} />
      {!isOwner && <><label className="selection-property"><span>{locale === "ru" ? "Интересующий объект" : locale === "en" ? "Property of interest" : "İlgilendiğiniz ilan"}</span><select name="propertyId" defaultValue={context.propertyId || ""}><option value="">{locale === "ru" ? "Без конкретного объекта" : locale === "en" ? "No specific property" : "Belirli bir ilan yok"}</option>{properties.map(property => <option key={property.id} value={property.id}>{property.name} — {property.area}</option>)}</select></label><label className="selection-property"><span>{locale === "ru" ? "Чем мы можем помочь?" : locale === "en" ? "How can we help?" : "Size nasıl yardımcı olabiliriz?"}</span><select name="requestType" defaultValue={context.requestType || ""}><option value="">{locale === "ru" ? "Выберите цель (необязательно)" : locale === "en" ? "Choose a request (optional)" : "Talebinizi seçin (isteğe bağlı)"}</option>{(locale === "ru" ? ["Получить информацию", "Организовать просмотр", "Узнать о бронировании", "Персональный подбор"] : locale === "en" ? ["Request information", "Arrange a viewing", "Ask about a reservation", "Personal selection"] : ["Bilgi almak", "Görüşme ve gösterim", "Rezervasyon hakkında bilgi", "Kişisel seçim"]).map(value => <option key={value} value={value}>{value}</option>)}</select></label></>}
      {!isOwner && <label className="selection-property"><span>{locale === "ru" ? "Цель поиска" : locale === "en" ? "Purpose" : "Arama amacı"}</span><select name="searchMode" defaultValue={context.searchMode || ""}><option value="">{locale === "ru" ? "Выберите цель" : locale === "en" ? "Choose a purpose" : "Amaç seçin"}</option>{Array.from(new Set([...(locale === "ru" ? ["Аренда", "Покупка", "Инвестиции"] : locale === "en" ? ["Rent", "Buy", "Invest"] : ["Kirala", "Satın al", "Yatırım"]), ...(context.searchMode ? [context.searchMode] : [])])).map(value => <option key={value} value={value}>{value}</option>)}</select></label>}
      {isOwner ? <><input name="district" required placeholder={t.owner.district} /><select name="propertyType" required aria-label={t.owner.type}><option value="">{t.owner.type}</option>{t.owner.types.map(value => <option value={value} key={value}>{value}</option>)}</select><select className="owner-goal" name="ownerGoal" required aria-label={t.owner.goal}><option value="">{t.owner.goal}</option>{t.owner.goals.map(value => <option value={value} key={value}>{value}</option>)}</select></> : <select name="preferredCity" aria-label={t.resident.city} defaultValue={context.preferredCity || ""}><option value="">{t.resident.city}</option>{t.resident.cityOptions.map((value, index) => <option value={["istanbul", "antalya", "any"][index]} key={value}>{value}</option>)}</select>}
      {!isOwner && <><label className="selection-property"><span>{t.resident.district}</span><input name="preferredDistrict" maxLength={120} defaultValue={context.preferredDistrict || ""} placeholder={t.resident.district} /></label><label className="selection-property"><span>{t.resident.budget}</span><input name="preferredBudget" maxLength={120} defaultValue={context.preferredBudget || ""} placeholder={t.resident.budget} /></label><label className="selection-property"><span>{t.resident.rooms}</span><input name="preferredRooms" maxLength={80} defaultValue={context.preferredRooms || ""} placeholder={t.resident.rooms} /></label></>}
      <textarea name="message" rows={3} placeholder={isOwner ? t.message : t.resident.message} aria-label={isOwner ? t.message : t.resident.message} />
    </div>
    <label className="consent"><input name="privacy" type="checkbox" required /><span>{t.privacy}</span></label>
    <label className="consent optional"><input name="marketing" type="checkbox" /><span>{t.marketing}</span></label>
    <button className="button accent" type="submit" disabled={status === "sending"}>{status === "sending" ? t.sending : isOwner ? t.owner.submit : t.resident.submit}</button>
    <p className={`form-message ${status}`} aria-live="polite">{status === "success" ? t.success : status === "error" ? t.failure : ""}</p>
  </form>;
}
