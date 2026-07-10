"use client";

import { useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { detectAttachmentType } from "@/lib/supabase/upload";

export type Attachment = { url: string; type: string | null; name: string } | null;

export default function AttachmentUploader({
  value,
  onChange,
  label = "Attach a file",
}: {
  value: Attachment;
  onChange: (a: Attachment) => void;
  label?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  async function handleFile(file: File) {
    setError("");
    setUploading(true);
    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("Not signed in");

      const ext = file.name.split(".").pop();
      const path = `${user.id}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
      const { error: upErr } = await supabase.storage.from("task-attachments").upload(path, file);
      if (upErr) throw new Error(upErr.message);

      const { data } = supabase.storage.from("task-attachments").getPublicUrl(path);
      onChange({ url: data.publicUrl, type: detectAttachmentType(file), name: file.name });
    } catch (e: any) {
      setError(e.message || "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  if (value) {
    return (
      <div className="flex items-center gap-2 text-sm bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
        <span className="truncate">📎 {value.name}</span>
        <button type="button" className="text-rose-600 text-xs font-medium ml-auto" onClick={() => onChange(null)}>
          Remove
        </button>
      </div>
    );
  }

  return (
    <div>
      <input
        ref={inputRef}
        type="file"
        accept="image/*,video/*,application/pdf"
        className="hidden"
        onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
      />
      <button
        type="button"
        className="btn-secondary text-sm"
        disabled={uploading}
        onClick={() => inputRef.current?.click()}
      >
        {uploading ? "Uploading..." : `📎 ${label}`}
      </button>
      {error && <p className="text-xs text-rose-600 mt-1">{error}</p>}
    </div>
  );
}
