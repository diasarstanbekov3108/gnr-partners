import { adminError, requireAdmin } from "@/lib/admin-auth";

export async function GET(request: Request) {
  try {
    const { client, profile } = await requireAdmin(request);
    const { data, error } = await client.from("leads").select("id,full_name,phone,email,message,status,lead_intent,lead_context,preferred_locale,created_at,updated_at").eq("agency_id", profile.agency_id).order("created_at", { ascending: false });
    if (error) throw error;
    return Response.json({ leads: data ?? [] });
  } catch (error) { return adminError(error); }
}

export async function PATCH(request: Request) {
  try {
    const { client, profile } = await requireAdmin(request);
    const { id, status } = await request.json();
    const allowed = ["new", "contacted", "qualified", "in_progress", "viewing", "contract_signed", "closed_won", "closed_lost"];
    if (typeof id !== "string" || !allowed.includes(status)) return Response.json({ error: "Invalid lead status" }, { status: 400 });
    const { data: oldLead, error: oldError } = await client.from("leads").select("status").eq("id", id).eq("agency_id", profile.agency_id).single();
    if (oldError) throw oldError;
    const { error } = await client.from("leads").update({ status }).eq("id", id).eq("agency_id", profile.agency_id);
    if (error) throw error;
    await client.from("lead_status_events").insert({ agency_id: profile.agency_id, lead_id: id, previous_status: oldLead.status, next_status: status, changed_by: profile.id, note: "Updated in admin" });
    return Response.json({ ok: true });
  } catch (error) { return adminError(error); }
}
