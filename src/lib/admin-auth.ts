import { createServiceClient } from "@/lib/supabase/service";

export async function requireAdmin(request: Request) {
  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) throw new Error("Unauthorized");
  const client = createServiceClient();
  const { data: userData, error: userError } = await client.auth.getUser(token);
  if (userError || !userData.user) throw new Error("Unauthorized");
  const { data: profile, error: profileError } = await client
    .from("profiles")
    .select("id, agency_id, role, is_active, full_name")
    .eq("id", userData.user.id)
    .single();
  if (profileError || !profile?.is_active || !profile.agency_id || !["super_admin", "partner", "manager"].includes(profile.role)) throw new Error("Forbidden");
  return { client, profile };
}

export function adminError(error: unknown) {
  const message = error instanceof Error ? error.message : "Request failed";
  return Response.json({ error: message }, { status: message === "Unauthorized" ? 401 : message === "Forbidden" ? 403 : 500 });
}
