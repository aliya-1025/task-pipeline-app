"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { sendPushToUser } from "@/lib/push/send";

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
  await Promise.all(Array.from(recipientIds).map((id) => sendPushToUser(id, "Task Pipeline", message, link)));
}

export async function markStageDone(
  projectStageId: string,
  notes: string,
  attachment?: { url: string; type: string | null; name: string } | null
) {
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
    .update({
      status: "pending_review",
      submitted_at: new Date().toISOString(),
      notes,
      attachment_url: attachment?.url || null,
      attachment_type: attachment?.type || null,
      attachment_name: attachment?.name || null,
    })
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

export async function markDirectTaskDone(
  taskId: string,
  notes: string,
  attachment?: { url: string; type: string | null; name: string } | null
) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Not authenticated");

  const { data: task, error: taskErr } = await supabase
    .from("direct_tasks")
    .select("id, title, assigned_by")
    .eq("id", taskId)
    .single();
  if (taskErr || !task) throw new Error("Task not found");

  const { error } = await supabase
    .from("direct_tasks")
    .update({
      status: "pending_review",
      submitted_at: new Date().toISOString(),
      submission_notes: notes,
      submission_attachment_url: attachment?.url || null,
      submission_attachment_type: attachment?.type || null,
      submission_attachment_name: attachment?.name || null,
    })
    .eq("id", taskId)
    .eq("assignee", user.id);
  if (error) throw new Error(error.message);

  // Notify all global admins + whoever specifically assigned this task
  const { data: globalAdmins } = await supabase.from("profiles").select("id").eq("role", "global_admin");
  const recipientIds = new Set<string>([...(globalAdmins || []).map((a: any) => a.id)]);
  if (task.assigned_by) recipientIds.add(task.assigned_by);

  const message = `"${task.title}" was marked done and needs your review.`;
  await supabase.from("notifications").insert(
    Array.from(recipientIds).map((recipient_id) => ({ recipient_id, message, link: "/admin" }))
  );
  await Promise.all(Array.from(recipientIds).map((id) => sendPushToUser(id, "Task Pipeline", message, "/admin")));

  revalidatePath("/dashboard");
  revalidatePath("/admin");
}
