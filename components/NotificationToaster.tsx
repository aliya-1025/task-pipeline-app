"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Toast = {
  id: string;
  message: string;
  link: string | null;
};

export default function NotificationToaster({ userId }: { userId: string }) {
  const supabase = createClient();
  const router = useRouter();
  const [toasts, setToasts] = useState<Toast[]>([]);

  useEffect(() => {
    const channel = supabase
      .channel("toast-notifications-" + userId)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "notifications", filter: `recipient_id=eq.${userId}` },
        (payload: any) => {
          const row = payload.new;
          const toast: Toast = { id: row.id, message: row.message, link: row.link };
          setToasts((prev) => [...prev, toast]);
          // auto-dismiss after 7 seconds
          setTimeout(() => {
            setToasts((prev) => prev.filter((t) => t.id !== toast.id));
          }, 7000);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  function dismiss(id: string) {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }

  if (toasts.length === 0) return null;

  return (
    <div className="fixed top-4 right-4 z-[100] flex flex-col gap-2 w-80 max-w-[90vw]">
      {toasts.map((t) => (
        <div
          key={t.id}
          className="bg-ink text-white rounded-xl shadow-lg px-4 py-3 flex items-start gap-3 animate-toast-in cursor-pointer"
          onClick={() => {
            if (t.link) router.push(t.link);
            dismiss(t.id);
          }}
        >
          <span className="text-lg leading-none">🔔</span>
          <p className="text-sm flex-1 leading-snug">{t.message}</p>
          <button
            className="text-slate-400 hover:text-white text-sm leading-none"
            onClick={(e) => {
              e.stopPropagation();
              dismiss(t.id);
            }}
          >
            ✕
          </button>
        </div>
      ))}
    </div>
  );
}
