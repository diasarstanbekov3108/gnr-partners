export const amenityLabels = {
  furnished: { ru: "С мебелью", tr: "Eşyalı", en: "Furnished" },
  appliances: { ru: "Бытовая техника", tr: "Beyaz eşya", en: "Appliances" },
  balcony: { ru: "Балкон", tr: "Balkon", en: "Balcony" },
  parking: { ru: "Парковка", tr: "Otopark", en: "Parking" },
  security: { ru: "Охрана", tr: "Güvenlik", en: "Security" },
  pool: { ru: "Бассейн", tr: "Havuz", en: "Pool" },
  gym: { ru: "Спортзал", tr: "Spor salonu", en: "Gym" },
  elevator: { ru: "Лифт", tr: "Asansör", en: "Lift" },
} as const;

export type PropertyDetailsData = {
  area?: string;
  floor?: string;
  listing_number?: string; listing_date?: string; area_net?: string; building_floors?: string; building_age?: string; bathrooms?: string; maintenance_fee?: string; deposit?: string; complex_name?: string; maps_url?: string; maps_embed_url?: string;
  property_type?: string; heating?: string; kitchen?: string; furniture?: string; balcony_state?: string; elevator_state?: string; parking_type?: string; occupancy?: string; complex?: string; title_deed?: string; energy_certificate?: string;
  amenities?: string[];
  contact_phone?: string;
  contact_email?: string;
  whatsapp_phone?: string;
  transit_tr?: string; transit_en?: string; transit_ru?: string;
  nearby_tr?: string; nearby_en?: string; nearby_ru?: string;
};


type Translation = { ru: string; tr: string; en: string };
const yesNo = { yes: { ru: "Да", tr: "Evet", en: "Yes" }, no: { ru: "Нет", tr: "Hayır", en: "No" } };
export const propertyOptions = {
  property_type: { label: { ru: "Тип недвижимости", tr: "Emlak tipi", en: "Property type" }, values: { apartment: { ru: "Квартира", tr: "Daire", en: "Apartment" }, residence: { ru: "Резиденция", tr: "Residence", en: "Residence" }, villa: { ru: "Вилла", tr: "Villa", en: "Villa" }, commercial: { ru: "Коммерческая", tr: "Ticari", en: "Commercial" }, other: { ru: "Другое", tr: "Diğer", en: "Other" } } },
  building_age: { label: { ru: "Возраст здания", tr: "Bina yaşı", en: "Building age" }, values: { new: { ru: "Новое", tr: "Yeni", en: "New" }, "1-5": { ru: "1–5 лет", tr: "1–5 yıl", en: "1–5 years" }, "6-10": { ru: "6–10 лет", tr: "6–10 yıl", en: "6–10 years" }, "11-20": { ru: "11–20 лет", tr: "11–20 yıl", en: "11–20 years" }, "21+": { ru: "Более 20 лет", tr: "20 yıldan fazla", en: "Over 20 years" } } },
  heating: { label: { ru: "Отопление", tr: "Isıtma", en: "Heating" }, values: { central: { ru: "Центральное", tr: "Merkezi", en: "Central" }, central_meter: { ru: "Центральное по счётчику", tr: "Merkezi pay ölçer", en: "Central with meter" }, gas: { ru: "Газовый котёл", tr: "Kombi", en: "Gas boiler" }, electric: { ru: "Электрическое", tr: "Elektrikli", en: "Electric" }, other: { ru: "Другое", tr: "Diğer", en: "Other" } } },
  kitchen: { label: { ru: "Кухня", tr: "Mutfak", en: "Kitchen" }, values: { open: { ru: "Открытая", tr: "Açık", en: "Open-plan" }, separate: { ru: "Отдельная", tr: "Ayrı", en: "Separate" } } },
  furniture: { label: { ru: "Мебель", tr: "Eşya durumu", en: "Furnishing" }, values: { furnished: { ru: "С мебелью", tr: "Eşyalı", en: "Furnished" }, unfurnished: { ru: "Без мебели", tr: "Eşyasız", en: "Unfurnished" }, partial: { ru: "Частично", tr: "Kısmen eşyalı", en: "Partly furnished" } } },
  balcony_state: { label: { ru: "Балкон", tr: "Balkon", en: "Balcony" }, values: yesNo },
  elevator_state: { label: { ru: "Лифт", tr: "Asansör", en: "Lift" }, values: yesNo },
  parking_type: { label: { ru: "Парковка", tr: "Otopark", en: "Parking" }, values: { none: { ru: "Нет", tr: "Yok", en: "None" }, outdoor: { ru: "Открытая", tr: "Açık", en: "Outdoor" }, indoor: { ru: "Закрытая", tr: "Kapalı", en: "Indoor" }, both: { ru: "Открытая и закрытая", tr: "Açık ve kapalı", en: "Outdoor and indoor" } } },
  occupancy: { label: { ru: "Состояние заселения", tr: "Kullanım durumu", en: "Occupancy" }, values: { vacant: { ru: "Пустует", tr: "Boş", en: "Vacant" }, tenant: { ru: "Живёт арендатор", tr: "Kiracılı", en: "Tenant occupied" }, owner: { ru: "Живёт собственник", tr: "Mülk sahibi oturuyor", en: "Owner occupied" } } },
  complex: { label: { ru: "В жилом комплексе", tr: "Site içerisinde", en: "In a residential complex" }, values: yesNo },
  title_deed: { label: { ru: "Тип Tapu", tr: "Tapu durumu", en: "Title deed" }, values: { condominium: { ru: "Kat mülkiyeti", tr: "Kat mülkiyeti", en: "Condominium ownership" }, easement: { ru: "Kat irtifakı", tr: "Kat irtifakı", en: "Construction servitude" }, other: { ru: "Другое", tr: "Diğer", en: "Other" } } },
  energy_certificate: { label: { ru: "Энергосертификат", tr: "Enerji kimlik belgesi", en: "Energy certificate" }, values: { yes: yesNo.yes, no: yesNo.no, unknown: { ru: "Не указан", tr: "Belirtilmemiş", en: "Not specified" } } },
} satisfies Record<string, { label: Translation; values: Record<string, Translation> }>;

export const propertyNumbers = {
 area_net: { ru: "Площадь нетто, м²", tr: "Net alan, m²", en: "Net area, m²" },
 building_floors: { ru: "Этажей в здании", tr: "Bina kat sayısı", en: "Floors in building" },
 bathrooms: { ru: "Санузлы", tr: "Banyo sayısı", en: "Bathrooms" },
 maintenance_fee: { ru: "Айдат (в валюте объекта)", tr: "Aidat (ilan para biriminde)", en: "Maintenance fee (listing currency)" },
 deposit: { ru: "Депозит (в валюте объекта)", tr: "Depozito (ilan para biriminde)", en: "Deposit (listing currency)" },
} satisfies Record<string, Translation>;

export function isGoogleMapsUrl(value: string): boolean {
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase();
    return url.protocol === "https:" && !url.username && !url.password && ((host === "maps.app.goo.gl") || (host === "goo.gl" && url.pathname.startsWith("/maps")) || (/^(?:www\.|maps\.)?google\.(?:com|com\.tr|ru|co\.uk)$/.test(host) && (host.startsWith("maps.") || url.pathname.startsWith("/maps"))));
  } catch { return false; }
}

/** Accept only Google Maps-generated embed addresses, never arbitrary iframe markup. */
export function googleMapsEmbedUrl(value: string): string | null {
  const trimmed = value.trim();
  const match = trimmed.match(/\bsrc\s*=\s*["']([^"']+)["']/i);
  const candidate = (match?.[1] ?? trimmed).replace(/&amp;/g, "&");
  try {
    const url = new URL(candidate);
    if (url.protocol !== "https:" || url.username || url.password || url.port || !/^(?:www\.)?google\.(?:com|com\.tr|ru|co\.uk)$/.test(url.hostname.toLowerCase()) || url.pathname !== "/maps/embed" || !url.searchParams.get("pb")) return null;
    return url.href;
  } catch { return null; }
}
