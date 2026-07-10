import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import NotificationBell from "@/components/NotificationBell";
import NotificationToaster from "@/components/NotificationToaster";
import PushSubscribeButton from "@/components/PushSubscribeButton";
import SignOutButton from "@/components/SignOutButton";
import TaskCard from "@/components/TaskCard";
import DirectTaskCard from "@/components/DirectTaskCard";
import TaskBanner from "@/components/TaskBanner";
import Avatar from "@/components/Avatar";

export default async function DashboardPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase.from("profiles").select("*").eq("id", user.id).single();

  const { data: tasks } = await supabase
    .from("project_stages")
    .select(
      "id, status, notes, review_comment, admin_attachment_url, admin_attachment_type, admin_attachment_name, stages(name), projects(title, status)"
    )
    .eq("assignee", user.id)
    .order("created_at", { ascending: false });

  const { data: directTasks } = await supabase
    .from("direct_tasks")
    .select("*")
    .eq("assignee", user.id)
    .order("created_at", { ascending: false });

  const activeStages = (tasks || []).filter((t: any) => t.status !== "approved");
  const historyStages = (tasks || []).filter((t: any) => t.status === "approved");
  const activeDirect = (directTasks || []).filter((t: any) => t.status !== "approved");
  const historyDirect = (directTasks || []).filter((t: any) => t.status === "approved");

  const newCount = activeStages.filter((t: any) => t.status === "in_progress" || t.status === "pending").length +
    activeDirect.filter((t: any) => t.status === "assigned").length;
  const reworkCount =
    activeStages.filter((t: any) => t.status === "needs_rework").length +
    activeDirect.filter((t: any) => t.status === "needs_rework").length;

  return (
    <div className="min-h-screen">
      <NotificationToaster userId={user.id} />
      <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Avatar name={profile?.full_name || "?"} />
          <div>
            <h1 className="font-display font-semibold text-ink">Task Pipeline</h1>
            <p className="text-sm text-slate-500">{profile?.full_name}</p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <PushSubscribeButton />
          <NotificationBell userId={user.id} />
          <SignOutButton />
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-6 py-8 space-y-8">
        <TaskBanner newCount={newCount} reworkCount={reworkCount} />

        <section>
          <h2 className="text-lg font-display font-semibold text-ink mb-4">My Tasks</h2>
          {activeStages.length === 0 && activeDirect.length === 0 && (
            <p className="text-sm text-slate-400">No active tasks assigned to you right now.</p>
          )}
          <div className="space-y-4">
            {activeStages.map((t: any) => (
              <TaskCard key={t.id} task={t} />
            ))}
            {activeDirect.map((t: any) => (
              <DirectTaskCard key={t.id} task={t} />
            ))}
          </div>
        </section>

        {(historyStages.length > 0 || historyDirect.length > 0) && (
          <section>
            <h2 className="text-lg font-display font-semibold text-ink mb-4">Completed</h2>
            <div className="space-y-2">
              {historyStages.map((t: any) => (
                <div key={t.id} className="text-sm text-slate-500 flex justify-between border-b border-slate-200 pb-2">
                  <span>
                    {(Array.isArray(t.projects) ? t.projects[0] : t.projects)?.title} —{" "}
                    {(Array.isArray(t.stages) ? t.stages[0] : t.stages)?.name}
                  </span>
                  <span className="status-pill status-approved">approved</span>
                </div>
              ))}
              {historyDirect.map((t: any) => (
                <div key={t.id} className="text-sm text-slate-500 flex justify-between border-b border-slate-200 pb-2">
                  <span>{t.title}</span>
                  <span className="status-pill status-approved">approved</span>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
