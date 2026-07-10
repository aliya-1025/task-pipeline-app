import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import NotificationBell from "@/components/NotificationBell";
import SignOutButton from "@/components/SignOutButton";
import ReviewItem from "@/components/ReviewItem";
import NewProjectForm from "@/components/NewProjectForm";
import Link from "next/link";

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

  const { data: pipelines } = await supabase.from("pipelines").select("id, name").order("name");

  const { data: reviewQueue } = await supabase
    .from("project_stages")
    .select("id, notes, projects(title), stages(name), assignee_profile:profiles!project_stages_assignee_fkey(full_name)")
    .eq("status", "pending_review")
    .order("submitted_at", { ascending: true });

  const { data: allProjects } = await supabase
    .from("projects")
    .select("id, title, status, pipelines(name), stages:current_stage_id(name), project_stages(status, assignee, profiles(full_name))")
    .order("created_at", { ascending: false })
    .limit(50);

  return (
    <div className="min-h-screen">
      <header className="bg-white border-b px-6 py-4 flex items-center justify-between">
        <div>
          <h1 className="font-bold text-brand-dark">Task Pipeline — Admin</h1>
          <p className="text-sm text-gray-500">{profile.full_name} · {profile.role.replace("_", " ")}</p>
        </div>
        <nav className="flex items-center gap-4 text-sm">
          <Link href="/admin/pipelines" className="text-gray-600 hover:text-brand">Pipelines & Stages</Link>
          {profile.role === "global_admin" && (
            <Link href="/admin/users" className="text-gray-600 hover:text-brand">Users</Link>
          )}
          <NotificationBell userId={user.id} />
          <SignOutButton />
        </nav>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-8 space-y-10">
        <section>
          <NewProjectForm pipelines={pipelines || []} />
        </section>

        <section>
          <h2 className="text-lg font-semibold text-gray-800 mb-4">
            Review Queue {reviewQueue && reviewQueue.length > 0 && `(${reviewQueue.length})`}
          </h2>
          {(!reviewQueue || reviewQueue.length === 0) && (
            <p className="text-sm text-gray-400">Nothing waiting for review right now.</p>
          )}
          <div className="space-y-4">
            {reviewQueue?.map((item: any) => (
              <ReviewItem key={item.id} item={item} />
            ))}
          </div>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-gray-800 mb-4">All Projects</h2>
          <div className="card overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-gray-500 border-b">
                  <th className="py-2 pr-4">Project</th>
                  <th className="py-2 pr-4">Pipeline</th>
                  <th className="py-2 pr-4">Current Stage</th>
                  <th className="py-2 pr-4">Assigned To</th>
                  <th className="py-2 pr-4">Status</th>
                </tr>
              </thead>
              <tbody>
                {allProjects?.map((p: any) => {
                  const currentPS = (p.project_stages || []).find((ps: any) => ps.status !== "approved") || p.project_stages?.[p.project_stages.length - 1];
                  return (
                    <tr key={p.id} className="border-b last:border-0">
                      <td className="py-2 pr-4 font-medium text-gray-800">{p.title}</td>
                      <td className="py-2 pr-4 text-gray-500">{p.pipelines?.name}</td>
                      <td className="py-2 pr-4 text-gray-500">{p.stages?.name}</td>
                      <td className="py-2 pr-4 text-gray-500">{currentPS?.profiles?.full_name || "—"}</td>
                      <td className="py-2 pr-4">
                        <span className={`status-pill status-${currentPS?.status || p.status}`}>
                          {p.status === "completed" ? "completed" : (currentPS?.status || "—").replace("_", " ")}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  );
}
