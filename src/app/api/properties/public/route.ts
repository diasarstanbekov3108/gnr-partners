import { createServiceClient } from "@/lib/supabase/service";

export async function GET() {
  const client = createServiceClient();
  const fields = "id,title,status,city,district,bedrooms,price_amount,currency,description_tr,description_en,description_ru,cover_image_url,gallery,transaction_type,is_featured";
  const query = (withDetails: boolean) => client
    .from("properties")
    .select(withDetails ? `${fields},property_details` : fields)
    .in("status", ["available", "reserved", "rented"])
    .order("is_featured", { ascending: false })
    .order("updated_at", { ascending: false });
  let { data, error } = await query(true);
  if (error?.code === "42703" || error?.code === "PGRST204") ({ data, error } = await query(false));
  if (error) return Response.json({ error: "Portfolio unavailable" }, { status: 500 });
  return Response.json({ properties: data ?? [] }, { headers: { "Cache-Control": "no-store" } });
}
