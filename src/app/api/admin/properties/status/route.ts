import { adminError, requireAdmin } from "@/lib/admin-auth";

export async function PATCH(request: Request) {
  try {
    const { client, profile } = await requireAdmin(request);
    const body = await request.json();
    if (typeof body.id !== "string" || !["archive", "restore"].includes(body.action)) return Response.json({ error: "Некорректный запрос." }, { status: 400 });
    const archive = body.action === "archive";
    const query = client.from("properties").update({ status: archive ? "archived" : "available" }).eq("id", body.id).eq("agency_id", profile.agency_id);
    const { data, error } = await (archive ? query.neq("status", "archived") : query.eq("status", "archived")).select("id");
    if (error) throw error;
    if (!data?.length) return Response.json({ error: "Объект не найден или его статус уже изменился. Обновите список." }, { status: 404 });
    return Response.json({ ok: true });
  } catch (error) { return adminError(error); }
}
