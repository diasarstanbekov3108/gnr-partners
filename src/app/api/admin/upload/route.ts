import { randomUUID } from "crypto";
import { adminError, requireAdmin } from "@/lib/admin-auth";

export async function POST(request: Request) {
  try {
    const { client, profile } = await requireAdmin(request);
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File) || !["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size === 0 || file.size > 5 * 1024 * 1024) return Response.json({ error: "Выберите JPEG, PNG или WebP размером до 5 МБ." }, { status: 400 });
    const bytes = new Uint8Array(await file.arrayBuffer());
    const valid = file.type === "image/jpeg" ? bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255 : file.type === "image/png" ? [137,80,78,71,13,10,26,10].every((v, i) => bytes[i] === v) : String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP";
    if (!valid) return Response.json({ error: "Некорректный файл изображения." }, { status: 400 });
    const extension = file.type === "image/jpeg" ? "jpg" : file.type === "image/png" ? "png" : "webp";
    const path = `${profile.agency_id}/${randomUUID()}.${extension}`;
    const { error } = await client.storage.from("property-images").upload(path, bytes, { contentType: file.type, upsert: false });
    if (error) throw error;
    return Response.json({ url: client.storage.from("property-images").getPublicUrl(path).data.publicUrl });
  } catch (error) { return adminError(error); }
}
