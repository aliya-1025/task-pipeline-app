"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

// Notify every admin (global admins + this pipeline's specific admins) of an event.
async function notifyPipelineAdmins(supabase: any, pipelineId: string, message: string, link: string) {
  const { data: globalAdmins } = await supabase.from("profiles").select("id").eq("role", "global_admin");
  const { data: pipelineAdmins } = await supabase
    .from("pipeline_admins")
    .select("profile_id")
    .eq("pipeline_id", pipelineId);

  const recipientIds = new Set<string>([
    ...(globalAdmins || []).map((a: any) => a.id),
    ...(pipelineAdmins || []).map((a: any) => a.profile_id),
  ]);

  if (recipientIds.size === 0) return;

  await supabase.from("notifications").insert(
    Array.from(recipientIds).map((recipient_id) => ({ recipient_id, message, link }))
  );
}

export async function markStageDone(projectStageId: string, notes: string) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Not authenticated");

  // Load the project_stage + project + stage + pipeline for context
  const { data: ps, error: psErr } = await supabase
    .from("project_stages")
    .select("id, project_id, projects(id, title, pipeline_id), stages(name)")
    .eq("id", projectStageId)
    .single();
  if (psErr || !ps) throw new Error("Task not found");

  const { error } = await supabase
    .from("project_stages")
    .update({ status: "pending_review", submitted_at: new Date().toISOString(), notes })
    .eq("id", projectStageId)
    .eq("assignee", user.id); // RLS also enforces this, extra safety here

  if (error) throw new Error(error.message);

  const project: any = Array.isArray(ps.projects) ? ps.projects[0] : ps.projects;
  const stage: any = Array.isArray(ps.stages) ? ps.stages[0] : ps.stages;

  await notifyPipelineAdmins(
    supabase,
    project.pipeline_id,
    `"${project.title}" — stage "${stage.name}" was marked done and needs your review.`,
    "/admin"
  );

  revalidatePath("/dashboard");
  revalidatePath("/admin");
}
