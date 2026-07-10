"use server";

import { createClient, createAdminClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { sendPushToUser } from "@/lib/push/send";

type AttachmentInput = { url: string; type: string | null; name: string } | null | undefined;

async function requireAdmin() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Not authenticated");
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  if (!profile || (profile.role !== "global_admin" && profile.role !== "pipeline_admin")) {
    throw new Error("Not authorized");
  }
  return { supabase, user };
}

async function notify(supabase: any, recipientId: string, message: string, link: string) {
  if (!recipientId) return;
  await supabase.from("notifications").insert({ recipient_id: recipientId, message, link });
  await sendPushToUser(recipientId, "Task Pipeline", message, link);
}

// ---------- Pipelines & Stages ----------

export async function createPipeline(name: string, description: string) {
  const { supabase, user } = await requireAdmin();
  const { data, error } = await supabase
    .from("pipelines")
    .insert({ name, description, created_by: user.id })
    .select()
    .single();
  if (error) throw new Error(error.message);
  revalidatePath("/admin/pipelines");
  return data;
}

export async function addStage(pipelineId: string, name: string, position: number, defaultAssignee: string) {
  const { supabase } = await requireAdmin();
  const { error } = await supabase
    .from("stages")
    .insert({ pipeline_id: pipelineId, name, position, default_assignee: defaultAssignee || null });
  if (error) throw new Error(error.message);
  revalidatePath("/admin/pipelines");
}

export async function assignPipelineAdmin(pipelineId: string, profileId: string) {
  const { supabase } = await requireAdmin();
  const { error } = await supabase.from("pipeline_admins").insert({ pipeline_id: pipelineId, profile_id: profileId });
  if (error) throw new Error(error.message);
  revalidatePath("/admin/pipelines");
}

// ---------- Projects (pipeline-based work) ----------

export async function startProject(
  pipelineId: string,
  title: string,
  overrideAssigneeId?: string,
  attachment?: AttachmentInput
) {
  const { supabase, user } = await requireAdmin();

  const { data: firstStage, error: stageErr } = await supabase
    .from("stages")
    .select("*")
    .eq("pipeline_id", pipelineId)
    .order("position", { ascending: true })
    .limit(1)
    .single();
  if (stageErr || !firstStage) throw new Error("This pipeline has no stages yet. Add stages first.");

  const assignee = overrideAssigneeId || firstStage.default_assignee;

  const { data: project, error: projErr } = await supabase
    .from("projects")
    .insert({ pipeline_id: pipelineId, title, created_by: user.id, current_stage_id: firstStage.id })
    .select()
    .single();
  if (projErr) throw new Error(projErr.message);

  const { error: psErr } = await supabase.from("project_stages").insert({
    project_id: project.id,
    stage_id: firstStage.id,
    assignee,
    status: "in_progress",
    admin_attachment_url: attachment?.url || null,
    admin_attachment_type: attachment?.type || null,
    admin_attachment_name: attachment?.name || null,
  });
  if (psErr) throw new Error(psErr.message);

  if (assignee) {
    await notify(supabase, assignee, `New task assigned: "${title}" — ${firstStage.name}`, "/dashboard");
  }

  revalidatePath("/admin");
  return project;
}

// ---------- Review: Approve / Reject (pipeline stages) ----------

export async function approveStage(projectStageId: string, overrideAssigneeId?: string, attachment?: AttachmentInput) {
  const { supabase, user } = await requireAdmin();

  const { data: ps, error } = await supabase
    .from("project_stages")
    .select("id, project_id, stage_id, projects(id, title, pipeline_id), stages(id, name, position, pipeline_id)")
    .eq("id", projectStageId)
    .single();
  if (error || !ps) throw new Error("Task not found");

  const project: any = Array.isArray(ps.projects) ? ps.projects[0] : ps.projects;
  const stage: any = Array.isArray(ps.stages) ? ps.stages[0] : ps.stages;

  await supabase
    .from("project_stages")
    .update({ status: "approved", reviewed_at: new Date().toISOString(), reviewed_by: user.id })
    .eq("id", projectStageId);

  const { data: nextStage } = await supabase
    .from("stages")
    .select("*")
    .eq("pipeline_id", stage.pipeline_id)
    .eq("position", stage.position + 1)
    .maybeSingle();

  if (nextStage) {
    const assignee = overrideAssigneeId || nextStage.default_assignee;
    await supabase.from("project_stages").insert({
      project_id: project.id,
      stage_id: nextStage.id,
      assignee,
      status: "in_progress",
      admin_attachment_url: attachment?.url || null,
      admin_attachment_type: attachment?.type || null,
      admin_attachment_name: attachment?.name || null,
    });
    await supabase.from("projects").update({ current_stage_id: nextStage.id }).eq("id", project.id);
    if (assignee) {
      await notify(supabase, assignee, `New task assigned: "${project.title}" — ${nextStage.name}`, "/dashboard");
    }
  } else {
    await supabase
      .from("projects")
      .update({ status: "completed", completed_at: new Date().toISOString() })
      .eq("id", project.id);
  }

  revalidatePath("/admin");
  revalidatePath("/dashboard");
}

export async function rejectStage(projectStageId: string, comment: string) {
  const { supabase, user } = await requireAdmin();

  const { data: ps, error } = await supabase
    .from("project_stages")
    .select("id, assignee, projects(title), stages(name)")
    .eq("id", projectStageId)
    .single();
  if (error || !ps) throw new Error("Task not found");

  await supabase
    .from("project_stages")
    .update({
      status: "needs_rework",
      reviewed_at: new Date().toISOString(),
      reviewed_by: user.id,
      review_comment: comment,
    })
    .eq("id", projectStageId);

  const project: any = Array.isArray(ps.projects) ? ps.projects[0] : ps.projects;
  const stage: any = Array.isArray(ps.stages) ? ps.stages[0] : ps.stages;

  if (ps.assignee) {
    await notify(
      supabase,
      ps.assignee,
      `Rework needed: "${project.title}" — ${stage.name}. Reason: ${comment}`,
      "/dashboard"
    );
  }

  revalidatePath("/admin");
  revalidatePath("/dashboard");
}

export async function reassignStage(projectStageId: string, newAssigneeId: string) {
  const { supabase } = await requireAdmin();
  const { data: ps, error } = await supabase
    .from("project_stages")
    .select("id, projects(title), stages(name)")
    .eq("id", projectStageId)
    .single();
  if (error || !ps) throw new Error("Task not found");

  await supabase.from("project_stages").update({ assignee: newAssigneeId }).eq("id", projectStageId);

  const project: any = Array.isArray(ps.projects) ? ps.projects[0] : ps.projects;
  const stage: any = Array.isArray(ps.stages) ? ps.stages[0] : ps.stages;
  await notify(supabase, newAssigneeId, `Task reassigned to you: "${project.title}" — ${stage.name}`, "/dashboard");

  revalidatePath("/admin");
}

// ---------- Direct (ad-hoc) tasks — outside any pipeline ----------

export async function createDirectTask(
  assigneeId: string,
  title: string,
  description: string,
  attachment?: AttachmentInput
) {
  const { supabase, user } = await requireAdmin();
  const { error } = await supabase.from("direct_tasks").insert({
    title,
    description,
    assignee: assigneeId,
    assigned_by: user.id,
    status: "assigned",
    admin_attachment_url: attachment?.url || null,
    admin_attachment_type: attachment?.type || null,
    admin_attachment_name: attachment?.name || null,
  });
  if (error) throw new Error(error.message);

  await notify(supabase, assigneeId, `New task assigned: "${title}"`, "/dashboard");
  revalidatePath("/admin");
  revalidatePath("/dashboard");
}

export async function approveDirectTask(taskId: string) {
  const { supabase, user } = await requireAdmin();
  const { data: task, error } = await supabase.from("direct_tasks").select("title, assignee").eq("id", taskId).single();
  if (error || !task) throw new Error("Task not found");

  await supabase
    .from("direct_tasks")
    .update({ status: "approved", reviewed_at: new Date().toISOString(), reviewed_by: user.id })
    .eq("id", taskId);

  await notify(supabase, task.assignee, `Approved: "${task.title}" — nice work!`, "/dashboard");

  revalidatePath("/admin");
  revalidatePath("/dashboard");
}

export async function rejectDirectTask(taskId: string, comment: string) {
  const { supabase, user } = await requireAdmin();
  const { data: task, error } = await supabase
    .from("direct_tasks")
    .select("title, assignee")
    .eq("id", taskId)
    .single();
  if (error || !task) throw new Error("Task not found");

  await supabase
    .from("direct_tasks")
    .update({
      status: "needs_rework",
      reviewed_at: new Date().toISOString(),
      reviewed_by: user.id,
      review_comment: comment,
    })
    .eq("id", taskId);

  await notify(supabase, task.assignee, `Rework needed: "${task.title}". Reason: ${comment}`, "/dashboard");
  revalidatePath("/admin");
  revalidatePath("/dashboard");
}

export async function createUserAccount(email: string, password: string, fullName: string, role: string) {
  const { supabase } = await requireAdmin();
  const { data: myProfile } = await supabase.auth.getUser();
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", myProfile.user!.id).single();
  if (profile?.role !== "global_admin") throw new Error("Only a Global Admin can create accounts.");

  const admin = createAdminClient();
  const { data: created, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (error) throw new Error(error.message);

  const { error: profErr } = await admin.from("profiles").insert({ id: created.user.id, full_name: fullName, role });
  if (profErr) throw new Error(profErr.message);

  revalidatePath("/admin/users");
}
