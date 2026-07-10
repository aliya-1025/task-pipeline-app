import { createClient } from "@/lib/supabase/client";

export function detectAttachmentType(file: File): "image" | "pdf" | "video" | null {
  if (file.type.startsWith("image/")) return "image";
  if (file.type.startsWith("video/")) return "video";
  if (file.type === "application/pdf") return "pdf";
  return null;
}

export async function uploadAttachment(file: File, userId: string) {
  const supabase = createClient();
  const ext = file.name.split(".").pop();
  const path = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;

  const { error } = await supabase.storage.from("task-attachments").upload(path, file, {
    cacheControl: "3600",
    upsert: false,
  });
  if (error) throw new Error(error.message);

  const { data } = supabase.storage.from("task-attachments").getPublicUrl(path);
  return { url: data.publicUrl, type: detectAttachmentType(file), name: file.name };
}
