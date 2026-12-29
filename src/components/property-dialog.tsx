"use client";

import { useEffect, useRef, useState } from "react";
import { PropertyRequestForm } from "./property-request-form";
import { amenityLabels, propertyOptions, propertyNumbers, isGoogleMapsUrl, googleMapsEmbedUrl, type PropertyDetailsData } from "@/lib/property-details";

type Locale = "tr" | "en" | "ru";
export type PropertyDetails = {
  id: string;
  name: string;
  area: string;
  bedrooms: string;
  price: string;
  status: "available" | "reserved" | "rented";
  descriptions: Record<Locale, string>;
  images: string[];
  details?: PropertyDetailsData;
};

const copy = {
  tr: { close: "Kapat", photos: "Fotoğraflar", previous: "Önceki fotoğraf", next: "Sonraki fotoğraf", noPhoto: "Fotoğraf henüz eklenmedi", location: "Konum", rooms: "Oda düzeni", description: "İlan hakkında", noDescription: "Bu ilan hakkında bilgi almak için ekibimizle iletişime geçin.", request: "Bu ilan hakkında bilgi alın", image: "Fotoğraf", status: { available: "Müsait", reserved: "Rezerve", rented: "Kiralandı" } },
  en: { close: "Close", photos: "Photos", previous: "Previous photo", next: "Next photo", noPhoto: "Photos have not been added yet", location: "Location", rooms: "Layout", description: "About this property", noDescription: "Contact our team for details about this property.", request: "Enquire about this property", image: "Photo", status: { available: "Available", reserved: "Reserved", rented: "Rented" } },
  ru: { close: "Закрыть", photos: "Фотографии", previous: "Предыдущее фото", next: "Следующее фото", noPhoto: "Фотографии пока не добавлены", location: "Расположение", rooms: "Планировка", description: "Об объекте", noDescription: "Свяжитесь с нами, чтобы узнать подробности об этом объекте.", request: "Узнать об этом объекте", image: "Фото", status: { available: "Свободна", reserved: "Бронь", rented: "Сдана" } },
} as const;

export function PropertyDialog({ property, locale, onClose, onRequest }: { property: PropertyDetails; locale: Locale; onClose: () => void; onRequest: (property: PropertyDetails) => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const touchStart = useRef<number | null>(null);
  const [photo, setPhoto] = useState(0);
  const [showRequest, setShowRequest] = useState(false);
  const t = copy[locale];
  const labels = { tr: { area: "Alan", floor: "Kat", features: "Olanaklar", transit: "Ulaşım", nearby: "Çevrede" }, en: { area: "Area", floor: "Floor", features: "Amenities", transit: "Transport", nearby: "Nearby" }, ru: { area: "Площадь", floor: "Этаж", features: "Удобства", transit: "Транспорт", nearby: "Рядом" } }[locale];
  const details = property.details ?? {};
  const amenities = (details.amenities ?? []).filter((key): key is keyof typeof amenityLabels => Object.hasOwn(amenityLabels, key));
  const phoneDigits = (details.contact_phone ?? "").replace(/\D/g, "").replace(/^00/, "");
  const whatsappDigits = (details.whatsapp_phone ?? "").replace(/\D/g, "").replace(/^00/, "");
  const phoneValid = phoneDigits.length >= 7 && phoneDigits.length <= 15;
  const whatsappValid = whatsappDigits.length >= 7 && whatsappDigits.length <= 15;
  const contactEmail = (details.contact_email ?? "").trim();
  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail);
  const contactText = { tr: { phone: "Telefonla ara", whatsapp: "WhatsApp ile yazın", heading: "İlan iletişimi" }, en: { phone: "Call", whatsapp: "Message on WhatsApp", heading: "Property contact" }, ru: { phone: "Позвонить", whatsapp: "Написать в WhatsApp", heading: "Связь по объекту" } }[locale];
  useEffect(() => {
    const element = dialog.current;
    const scrollY = window.scrollY;
    const body = document.body;
    const previous = { position: body.style.position, top: body.style.top, width: body.style.width, overflow: body.style.overflow };
    body.style.position = "fixed";
    body.style.top = `-${scrollY}px`;
    body.style.width = "100%";
    body.style.overflow = "hidden";
    if (element && !element.open) element.showModal();
    return () => {
      Object.assign(body.style, previous);
      const root = document.documentElement;
      const behavior = root.style.scrollBehavior;
      root.style.scrollBehavior = "auto";
      window.scrollTo(0, scrollY);
      root.style.scrollBehavior = behavior;
    };
  }, []);
  return <dialog ref={dialog} className="property-dialog" aria-labelledby="property-dialog-title" onClose={onClose} onClick={event => { if (event.target === event.currentTarget) event.currentTarget.close(); }}>
    <div className="site-cursor dialog-cursor" aria-hidden="true"><span /></div>
    <div className="property-dialog-content">
      <button className="property-dialog-close" type="button" aria-label={t.close} onClick={() => dialog.current?.close()}>×</button>
      <div className="property-dialog-gallery" onTouchStart={event => { touchStart.current = event.changedTouches[0]?.clientX ?? null; }} onTouchEnd={event => { const start = touchStart.current; const end = event.changedTouches[0]?.clientX; touchStart.current = null; if (start == null || end == null || property.images.length < 2 || Math.abs(end - start) < 50) return; setPhoto(current => (current + (end < start ? 1 : -1) + property.images.length) % property.images.length); }}>
        {property.images.length ? <><img className="property-dialog-image" src={property.images[photo]} alt={`${property.name} — ${t.image} ${photo + 1}`} />{property.images.length > 1 && <><button className="gallery-arrow previous" type="button" aria-label={t.previous} onClick={() => setPhoto((photo + property.images.length - 1) % property.images.length)}>‹</button><button className="gallery-arrow next" type="button" aria-label={t.next} onClick={() => setPhoto((photo + 1) % property.images.length)}>›</button><span className="gallery-count">{photo + 1} / {property.images.length}</span></>}</> : <div className="property-no-photo">{t.noPhoto}</div>}
      </div>
      {property.images.length > 1 && <div className="property-thumbnails" aria-label={t.photos}>{property.images.map((image, index) => <button type="button" key={image} className={photo === index ? "active" : ""} aria-label={`${t.image} ${index + 1}`} aria-pressed={photo === index} onClick={() => setPhoto(index)}><img src={image} alt="" /></button>)}</div>}
      <div className="property-dialog-body">
        <div className="property-dialog-heading"><div><span className={`status-badge status-${property.status}`}>{t.status[property.status]}</span><h2 id="property-dialog-title">{property.name}</h2></div><strong>{property.price}</strong></div>
        <div className="property-dialog-facts"><div><span>{t.location}</span><b>{property.area}</b></div>{property.bedrooms && <div><span>{t.rooms}</span><b>{property.bedrooms}</b></div>}{details.area && <div><span>{labels.area}</span><b>{details.area} м²</b></div>}{details.floor && <div><span>{labels.floor}</span><b>{details.floor}</b></div>}</div>
        <div className="property-dialog-description"><h3>{t.description}</h3><p>{property.descriptions[locale] || t.noDescription}</p></div>
        <section className="property-extra property-specifications"><h3>{locale === "ru" ? "Характеристики" : locale === "en" ? "Property details" : "İlan özellikleri"}</h3><dl>
          {Object.entries(propertyNumbers).map(([key, names]) => { const value = details[key as keyof PropertyDetailsData]; return typeof value === "string" && value ? <div key={key}><dt>{names[locale]}</dt><dd>{value}</dd></div> : null; })}
          {Object.entries(propertyOptions).map(([key, field]) => { const value = details[key as keyof PropertyDetailsData]; const options: Record<string, { ru: string; tr: string; en: string }> = field.values; return typeof value === "string" && options[value] ? <div key={key}><dt>{field.label[locale]}</dt><dd>{options[value][locale]}</dd></div> : null; })}
          {details.listing_number && <div><dt>{locale === "ru" ? "Номер объявления" : locale === "en" ? "Listing number" : "İlan numarası"}</dt><dd>{details.listing_number}</dd></div>}
          {details.listing_date && <div><dt>{locale === "ru" ? "Дата объявления" : locale === "en" ? "Listing date" : "İlan tarihi"}</dt><dd>{details.listing_date}</dd></div>}
          {details.complex_name && <div><dt>{locale === "ru" ? "Жилой комплекс" : locale === "en" ? "Residential complex" : "Site adı"}</dt><dd>{details.complex_name}</dd></div>}
        </dl></section>
        {((details.maps_embed_url && googleMapsEmbedUrl(details.maps_embed_url)) || (details.maps_url && isGoogleMapsUrl(details.maps_url))) && <section className="property-extra"><h3>{t.location}</h3>{details.maps_embed_url && googleMapsEmbedUrl(details.maps_embed_url) && <iframe className="property-map-frame" src={googleMapsEmbedUrl(details.maps_embed_url) ?? undefined} title={locale === "ru" ? `Расположение: ${property.name}` : locale === "en" ? `Location: ${property.name}` : `Konum: ${property.name}`} loading="lazy" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen />}{details.maps_url && isGoogleMapsUrl(details.maps_url) && <a className="property-map-link" href={details.maps_url} target="_blank" rel="noopener noreferrer">{locale === "ru" ? "Открыть в Google Maps" : locale === "en" ? "Open in Google Maps" : "Google Maps'te aç"} ↗</a>}</section>}
        {amenities.length > 0 && <section className="property-extra"><h3>{labels.features}</h3><ul className="property-amenities">{amenities.map(key => <li key={key}>{amenityLabels[key][locale]}</li>)}</ul></section>}
        {details[`transit_${locale}`] && <section className="property-extra"><h3>{labels.transit}</h3><p>{details[`transit_${locale}`]}</p></section>}
        {details[`nearby_${locale}`] && <section className="property-extra"><h3>{labels.nearby}</h3><p>{details[`nearby_${locale}`]}</p></section>}
        {(phoneValid || whatsappValid || emailValid) && <section className="property-extra"><h3>{contactText.heading}</h3><div className="property-contact-actions">{phoneValid && <a href={`tel:+${phoneDigits}`}>{contactText.phone} · {details.contact_phone}</a>}{whatsappValid && <a href={`https://wa.me/${whatsappDigits}`} target="_blank" rel="noreferrer">{contactText.whatsapp}</a>}{emailValid && <a href={`mailto:${encodeURIComponent(contactEmail)}`}>{contactEmail}</a>}</div></section>}
        <div className="property-decision">
          {property.status !== "available" && <p>{locale === "ru" ? "Сейчас объект занят. Вы можете запросить доступность на будущий срок или подобрать похожий вариант. Заявка не является бронированием." : locale === "en" ? "This property is currently unavailable. Ask about future dates or request a similar option. A request does not reserve the property." : "Bu ilan şu anda müsait değil. Gelecek tarihler için bilgi alabilir veya benzer bir ilan isteyebilirsiniz. Talep, rezervasyon anlamına gelmez."}</p>}
          {!showRequest && <button className="button accent property-dialog-cta" type="button" onClick={() => setShowRequest(true)}>{property.status === "available" ? (locale === "ru" ? "Оставить заявку на квартиру" : locale === "en" ? "Request this property" : "Bu ilan için talep oluştur") : (locale === "ru" ? "Уточнить будущие даты" : locale === "en" ? "Ask about future dates" : "Gelecek tarihleri sorun")} <span aria-hidden="true">↗</span></button>}
          {showRequest && <PropertyRequestForm property={property} locale={locale} />}
          <button className="property-alternative" type="button" onClick={() => onRequest(property)}>{locale === "ru" ? "Подобрать похожую квартиру" : locale === "en" ? "Find a similar property" : "Benzer bir ilan isteyin"} ↗</button>
        </div>
      </div>
    </div>
  </dialog>;
}
