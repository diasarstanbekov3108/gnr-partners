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
  amenities?: string[];
  contact_phone?: string;
  contact_email?: string;
  whatsapp_phone?: string;
  transit_tr?: string; transit_en?: string; transit_ru?: string;
  nearby_tr?: string; nearby_en?: string; nearby_ru?: string;
};
