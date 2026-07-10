import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import NotificationBell from "@/components/NotificationBell";
import SignOutButton from "@/components/SignOutButton";
import TaskCard from "@/components/TaskCard";

export default async function DashboardPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase.from("profiles").select("*").eq("id", user.id).single();

  const { data: tasks } = await supabase
    .from("project_stages")
    .select("id, status, notes, review_comment, stages(name), projects(title, status)")
    .eq("assignee", user.id)
    .order("created_at", { ascending: false });

  const active = (tasks || []).filter((t: any) => t.status !== "approved");
  const history = (tasks || []).filter((t: any) => t.status === "approved");

  return (
    <div className="min-h-screen">
      <header className="bg-white border-b px-6 py-4 flex items-center justify-between">
        <div>
          <h1 className="font-bold text-brand-dark">Task Pipeline</h1>
          <p className="text-sm text-gray-500">Welcome, {profile?.full_name}</p>
        </div>
        <div className="flex items-center gap-4">
          <NotificationBell userId={user.id} />
          <SignOutButton />
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-6 py-8">
        <h2 className="text-lg font-semibold text-gray-800 mb-4">My Tasks</h2>
        {active.length === 0 && <p className="text-sm text-gray-400">No active tasks assigned to you right now.</p>}
        <div className="space-y-4">
          {active.map((t: any) => (
            <TaskCard key={t.id} task={t} />
          ))}
        </div>

        {history.length > 0 && (
          <>
            <h2 className="text-lg font-semibold text-gray-800 mt-10 mb-4">Completed</h2>
            <div className="space-y-2">
              {history.map((t: any) => (
                <div key={t.id} className="text-sm text-gray-500 flex justify-between border-b pb-2">
                  <span>{(Array.isArray(t.projects) ? t.projects[0] : t.projects)?.title} — {(Array.isArray(t.stages) ? t.stages[0] : t.stages)?.name}</span>
                  <span className="status-pill status-approved">approved</span>
                </div>
              ))}
            </div>
          </>
        )}
      </main>
    </div>
  );
}
