import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import AdminShell from "@/components/AdminShell";
import ReviewBanner from "@/components/ReviewBanner";
import ReviewItem from "@/components/ReviewItem";
import DirectReviewItem from "@/components/DirectReviewItem";
import AssignWorkPanel from "@/components/AssignWorkPanel";

export default async function AdminPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase.from("profiles").select("*").eq("id", user.id).single();
  if (!profile || (profile.role !== "global_admin" && profile.role !== "pipeline_admin")) {
    redirect("/dashboard");
  }

  const { data: pipelines } = await supabase.from("pipelines").select("id, name, stages(default_assignee)").order("name");
  const { data: profiles } = await supabase.from("profiles").select("id, full_name, role").order("full_name");

  const { data: reviewQueue } = await supabase
    .from("project_stages")
    .select(
      "id, notes, attachment_url, attachment_type, attachment_name, admin_attachment_url, admin_attachment_type, admin_attachment_name, projects(title), stages(name), assignee_profile:profiles!project_stages_assignee_fkey(full_name)"
    )
    .eq("status", "pending_review")
    .order("submitted_at", { ascending: true });

  const { data: directReviewQueue } = await supabase
    .from("direct_tasks")
    .select("*, assignee_profile:profiles!direct_tasks_assignee_fkey(full_name)")
    .eq("status", "pending_review")
    .order("submitted_at", { ascending: true });

  const totalReviewCount = (reviewQueue?.length || 0) + (directReviewQueue?.length || 0);

  const { data: allProjects } = await supabase
    .from("projects")
    .select(
      "id, title, status, pipelines(name), stages:current_stage_id(name), project_stages(status, assignee, profiles(full_name))"
    )
    .order("created_at", { ascending: false })
    .limit(50);

  const { data: allDirectTasks } = await supabase
    .from("direct_tasks")
    .select("id, title, status, assignee_profile:profiles!direct_tasks_assignee_fkey(full_name)")
    .order("created_at", { ascending: false })
    .limit(50);

  return (
    <AdminShell active="dashboard" profile={profile} userId={user.id} showUsersLink={profile.role === "global_admin"}>
      <div className="space-y-10">
        <ReviewBanner count={totalReviewCount} />

        <section>
          <h2 className="text-lg font-display font-semibold text-ink mb-4">Assign Work</h2>
          <AssignWorkPanel pipelines={(pipelines as any) || []} profiles={profiles || []} />
        </section>

        <section id="review-queue">
          <h2 className="text-lg font-display font-semibold text-ink mb-4">
            Review Queue {totalReviewCount > 0 && `(${totalReviewCount})`}
          </h2>
          {totalReviewCount === 0 && <p className="text-sm text-slate-400">Nothing waiting for review right now.</p>}
          <div className="space-y-4">
            {reviewQueue?.map((item: any) => (
              <ReviewItem key={item.id} item={item} />
            ))}
            {directReviewQueue?.map((task: any) => (
              <DirectReviewItem key={task.id} task={task} assigneeName={task.assignee_profile?.full_name || "—"} />
            ))}
          </div>
        </section>

        <section>
          <h2 className="text-lg font-display font-semibold text-ink mb-4">All Pipeline Projects</h2>
          <div className="card overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-slate-500 border-b">
                  <th className="py-2 pr-4">Project</th>
                  <th className="py-2 pr-4">Pipeline</th>
                  <th className="py-2 pr-4">Current Stage</th>
                  <th className="py-2 pr-4">Assigned To</th>
                  <th className="py-2 pr-4">Status</th>
                </tr>
              </thead>
              <tbody>
                {allProjects?.map((p: any) => {
                  const currentPS =
                    (p.project_stages || []).find((ps: any) => ps.status !== "approved") ||
                    p.project_stages?.[p.project_stages.length - 1];
                  return (
                    <tr key={p.id} className="border-b last:border-0">
                      <td className="py-2 pr-4 font-medium text-ink">{p.title}</td>
                      <td className="py-2 pr-4 text-slate-500">{p.pipelines?.name}</td>
                      <td className="py-2 pr-4 text-slate-500">{p.stages?.name}</td>
                      <td className="py-2 pr-4 text-slate-500">{currentPS?.profiles?.full_name || "—"}</td>
                      <td className="py-2 pr-4">
                        <span className={`status-pill status-${currentPS?.status || p.status}`}>
                          {p.status === "completed" ? "completed" : (currentPS?.status || "—").replace("_", " ")}
                        </span>
                      </td>
                    </tr>
                  );
                })}
                {(!allProjects || allProjects.length === 0) && (
                  <tr>
                    <td colSpan={5} className="py-4 text-slate-400">
                      No projects started yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section>
          <h2 className="text-lg font-display font-semibold text-ink mb-4">All Direct Tasks</h2>
          <div className="card overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-slate-500 border-b">
                  <th className="py-2 pr-4">Task</th>
                  <th className="py-2 pr-4">Assigned To</th>
                  <th className="py-2 pr-4">Status</th>
                </tr>
              </thead>
              <tbody>
                {allDirectTasks?.map((t: any) => (
                  <tr key={t.id} className="border-b last:border-0">
                    <td className="py-2 pr-4 font-medium text-ink">{t.title}</td>
                    <td className="py-2 pr-4 text-slate-500">{t.assignee_profile?.full_name || "—"}</td>
                    <td className="py-2 pr-4">
                      <span className={`status-pill status-${t.status}`}>{t.status.replace("_", " ")}</span>
                    </td>
                  </tr>
                ))}
                {(!allDirectTasks || allDirectTasks.length === 0) && (
                  <tr>
                    <td colSpan={3} className="py-4 text-slate-400">
                      No direct tasks assigned yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </AdminShell>
  );
}
