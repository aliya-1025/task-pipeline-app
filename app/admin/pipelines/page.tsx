import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import AdminShell from "@/components/AdminShell";
import PipelineManager from "@/components/PipelineManager";

export default async function PipelinesPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase.from("profiles").select("*").eq("id", user.id).single();
  if (!profile || (profile.role !== "global_admin" && profile.role !== "pipeline_admin")) redirect("/dashboard");

  const { data: pipelines } = await supabase
    .from("pipelines")
    .select("id, name, description, stages(id, name, position, default_assignee)")
    .order("name");

  const { data: profiles } = await supabase.from("profiles").select("id, full_name, role").order("full_name");

  return (
    <AdminShell active="pipelines" profile={profile} userId={user.id} showUsersLink={profile.role === "global_admin"}>
      <h1 className="text-lg font-display font-semibold text-ink mb-4">Pipelines & Stages</h1>
      <PipelineManager pipelines={(pipelines as any) || []} profiles={profiles || []} />
    </AdminShell>
  );
}
