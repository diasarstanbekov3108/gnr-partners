import { adminError, requireAdmin } from "@/lib/admin-auth";
import { amenityLabels, propertyOptions, propertyNumbers, isGoogleMapsUrl, googleMapsEmbedUrl } from "@/lib/property-details";

const allowedStatuses = ["prospect", "agreed", "shoot_scheduled", "preparing", "available", "viewing", "reserved", "rented", "sold", "archived"];
function propertyInput(body: Record<string, unknown>) {
  return {
    internal_code: String(body.internal_code || "").trim(), title: String(body.title || "").trim(), city: String(body.city || "").trim(), district: String(body.district || "").trim() || null,
    bedrooms: String(body.bedrooms || "").trim() || null, price_amount: body.price_amount ? Number(body.price_amount) : null, currency: String(body.currency || "TRY"),
    status: allowedStatuses.includes(String(body.status)) ? body.status : "available", transaction_type: ["rent", "sale", "investment"].includes(String(body.transaction_type)) ? body.transaction_type : "rent",
    description_tr: String(body.description_tr || "").trim() || null, description_en: String(body.description_en || "").trim() || null, description_ru: String(body.description_ru || "").trim() || null,
    cover_image_url: String(body.cover_image_url || "").trim() || null, source_url: String(body.source_url || "").trim() || null, is_featured: body.is_featured === true, gallery: Array.isArray(body.gallery) ? body.gallery.filter((x): x is string => typeof x === "string" && /^https:\/\//.test(x)).slice(0, 30) : [],
    ...(body.property_details && typeof body.property_details === "object" && !Array.isArray(body.property_details) ? { property_details: cleanDetails(body.property_details as Record<string, unknown>) } : {}),
  };
}
function cleanDetails(input: Record<string, unknown>) {
  const result: Record<string, string | string[]> = {};
  for (const key of ["area", "floor", "contact_phone", "contact_email", "whatsapp_phone", "transit_tr", "transit_en", "transit_ru", "nearby_tr", "nearby_en", "nearby_ru", "complex_name", "maps_url", "maps_embed_url", "listing_number", "listing_date", ...Object.keys(propertyNumbers), ...Object.keys(propertyOptions)]) {
    if (typeof input[key] === "string") {
      const value = input[key].trim().slice(0, 1000);
      if (key === "maps_url" && value && !isGoogleMapsUrl(value)) continue;
      if (key === "maps_embed_url") { const normalized = googleMapsEmbedUrl(input[key] as string); if (normalized) result[key] = normalized.slice(0, 10000); continue; }
      if (Object.hasOwn(propertyOptions, key) && value && !Object.hasOwn(propertyOptions[key as keyof typeof propertyOptions].values, value)) continue;
      result[key] = value;
    }
  }
  result.amenities = Array.isArray(input.amenities) ? input.amenities.filter((value): value is string => typeof value === "string" && Object.hasOwn(amenityLabels, value)) : [];
  return result;
}
export async function GET(request: Request) {
  try { const { client, profile } = await requireAdmin(request); const { data, error } = await client.from("properties").select("*").eq("agency_id", profile.agency_id).order("updated_at", { ascending: false }); if (error) throw error; return Response.json({ properties: data ?? [] }); } catch (error) { return adminError(error); }
}
export async function POST(request: Request) {
  try { const { client, profile } = await requireAdmin(request); const body = await request.json(); if (body.property_details?.maps_embed_url && !googleMapsEmbedUrl(String(body.property_details.maps_embed_url))) return Response.json({ error: "Invalid Google Maps embed" }, { status: 400 }); if (body.property_details?.maps_url && !isGoogleMapsUrl(String(body.property_details.maps_url))) return Response.json({ error: "Invalid Google Maps URL" }, { status: 400 }); const input = propertyInput(body); if (!input.internal_code || !input.title || !input.city) return Response.json({ error: "Code, title and city are required" }, { status: 400 }); const { error } = await client.from("properties").insert({ ...input, agency_id: profile.agency_id }); if (error) throw error; return Response.json({ ok: true }, { status: 201 }); } catch (error) { return adminError(error); }
}
export async function PATCH(request: Request) {
  try { const { client, profile } = await requireAdmin(request); const body = await request.json(); if (typeof body.id !== "string") return Response.json({ error: "Property id is required" }, { status: 400 }); if (body.property_details?.maps_embed_url && !googleMapsEmbedUrl(String(body.property_details.maps_embed_url))) return Response.json({ error: "Invalid Google Maps embed" }, { status: 400 }); if (body.property_details?.maps_url && !isGoogleMapsUrl(String(body.property_details.maps_url))) return Response.json({ error: "Invalid Google Maps URL" }, { status: 400 }); const input = propertyInput(body); if (!input.internal_code || !input.title || !input.city) return Response.json({ error: "Code, title and city are required" }, { status: 400 }); const { error } = await client.from("properties").update(input).eq("id", body.id).eq("agency_id", profile.agency_id); if (error) throw error; return Response.json({ ok: true }); } catch (error) { return adminError(error); }
}
