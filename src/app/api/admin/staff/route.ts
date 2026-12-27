import { adminError, requireAdmin } from "@/lib/admin-auth";

export async function GET(request: Request) {
  try {
    const { client, profile } = await requireAdmin(request);
    if (!["super_admin", "partner"].includes(profile.role)) throw new Error("Forbidden");
    const { data, error } = await client.from("profiles").select("id,full_name,role,is_active").eq("agency_id", profile.agency_id).order("created_at");
    if (error) throw error;
    return Response.json({ staff: data, role: profile.role });
  } catch (error) { return adminError(error); }
}

export async function POST(request: Request) {
  try {
    const { client, profile } = await requireAdmin(request);
    if (!["super_admin", "partner"].includes(profile.role)) throw new Error("Forbidden");
    const body = await request.json();
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const fullName = typeof body.fullName === "string" ? body.fullName.trim() : "";
    const password = typeof body.password === "string" ? body.password : "";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || fullName.length < 2 || fullName.length > 120 || password.length < 12 || password.length > 128 || !(profile.role === "super_admin" ? ["partner", "manager"] : ["manager"]).includes(body.role)) return Response.json({ error: "Проверьте имя, e-mail, роль и пароль (от 12 до 128 символов)." }, { status: 400 });
    const { data, error } = await client.auth.admin.createUser({ email, password, email_confirm: true });
    if (error || !data.user) return Response.json({ error: "Не удалось создать пользователя. Возможно, такой e-mail уже используется." }, { status: 400 });
    const { error: profileError } = await client.from("profiles").insert({ id: data.user.id, agency_id: profile.agency_id, full_name: fullName, role: body.role, is_active: true });
    if (profileError) { await client.auth.admin.deleteUser(data.user.id); throw new Error("Не удалось привязать профиль; создание отменено."); }
    return Response.json({ ok: true }, { status: 201 });
  } catch (error) { return adminError(error); }
}

export async function PATCH(request: Request) {
  try {
    const { client, profile } = await requireAdmin(request);
    if (!["super_admin", "partner"].includes(profile.role)) throw new Error("Forbidden");
    const body = await request.json();
    if (typeof body.id !== "string" || typeof body.isActive !== "boolean" || body.id === profile.id) return Response.json({ error: "Недопустимое изменение." }, { status: 400 });
    const { data, error } = await client.from("profiles").update({ is_active: body.isActive }).eq("id", body.id).eq("agency_id", profile.agency_id).in("role", profile.role === "super_admin" ? ["partner", "manager"] : ["manager"]).select("id");
    if (error) throw error;
    if (!data.length) return Response.json({ error: "Сотрудник не найден." }, { status: 404 });
    return Response.json({ ok: true });
  } catch (error) { return adminError(error); }
}
