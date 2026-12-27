import { adminError, requireAdmin } from "@/lib/admin-auth";

export async function POST(request: Request) {
  try {
    const { client, profile } = await requireAdmin(request);
    if (!["super_admin", "partner"].includes(profile.role)) throw new Error("Forbidden");
    const body = await request.json();
    if (typeof body.id !== "string" || body.id === profile.id || typeof body.password !== "string" || body.password.length < 12 || body.password.length > 128) return Response.json({ error: "Пароль должен содержать от 12 до 128 символов." }, { status: 400 });
    const { data, error } = await client.from("profiles").select("id").eq("id", body.id).eq("agency_id", profile.agency_id).in("role", profile.role === "super_admin" ? ["partner", "manager"] : ["manager"]).maybeSingle();
    if (error) throw error;
    if (!data) return Response.json({ error: "Сотрудник не найден или доступ запрещён." }, { status: 404 });
    const result = await client.auth.admin.updateUserById(data.id, { password: body.password });
    if (result.error) throw result.error;
    return Response.json({ ok: true });
  } catch (error) { return adminError(error); }
}
