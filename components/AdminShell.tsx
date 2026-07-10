import Link from "next/link";
import NotificationBell from "@/components/NotificationBell";
import NotificationToaster from "@/components/NotificationToaster";
import PushSubscribeButton from "@/components/PushSubscribeButton";
import SignOutButton from "@/components/SignOutButton";
import Avatar from "@/components/Avatar";

export default function AdminShell({
  active,
  profile,
  userId,
  showUsersLink,
  children,
}: {
  active: "dashboard" | "pipelines" | "users";
  profile: { full_name: string; role: string };
  userId: string;
  showUsersLink: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex">
      <aside className="w-60 bg-ink text-white flex flex-col shrink-0">
        <div className="px-5 py-5 flex items-center gap-2.5 border-b border-white/10">
          <div className="w-8 h-8 rounded-lg bg-brand text-ink flex items-center justify-center font-display font-semibold text-sm">
            TP
          </div>
          <span className="font-display font-semibold">Task Pipeline</span>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1">
          <Link href="/admin" className={`sidebar-link ${active === "dashboard" ? "active" : ""}`}>
            📋 Dashboard
          </Link>
          <Link href="/admin/pipelines" className={`sidebar-link ${active === "pipelines" ? "active" : ""}`}>
            🔀 Pipelines & Stages
          </Link>
          {showUsersLink && (
            <Link href="/admin/users" className={`sidebar-link ${active === "users" ? "active" : ""}`}>
              👥 Users
            </Link>
          )}
        </nav>

        <div className="px-4 py-4 border-t border-white/10 flex items-center gap-2.5">
          <Avatar name={profile.full_name} />
          <div className="min-w-0">
            <p className="text-sm font-medium truncate">{profile.full_name}</p>
            <p className="text-xs text-slate-400">{profile.role.replace("_", " ")}</p>
          </div>
        </div>
      </aside>

      <div className="flex-1 min-w-0">
        <NotificationToaster userId={userId} />
        <header className="bg-white border-b border-slate-200 px-6 py-3.5 flex items-center justify-end gap-4">
          <PushSubscribeButton />
          <NotificationBell userId={userId} />
          <SignOutButton />
        </header>
        <main className="max-w-5xl mx-auto px-6 py-8">{children}</main>
      </div>
    </div>
  );
}
