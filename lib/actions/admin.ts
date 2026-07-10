"use server";

import { createClient, createAdminClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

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
  await supabase.from("notifications").insert({ recipient_id: recipientId, message, link });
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

// ---------- Projects ----------

export async function startProject(pipelineId: string, title: string) {
  const { supabase, user } = await requireAdmin();

  const { data: firstStage, error: stageErr } = await supabase
    .from("stages")
    .select("*")
    .eq("pipeline_id", pipelineId)
    .order("position", { ascending: true })
    .limit(1)
    .single();
  if (stageErr || !firstStage) throw new Error("This pipeline has no stages yet. Add stages first.");

  const { data: project, error: projErr } = await supabase
    .from("projects")
    .insert({ pipeline_id: pipelineId, title, created_by: user.id, current_stage_id: firstStage.id })
    .select()
    .single();
  if (projErr) throw new Error(projErr.message);

  const { error: psErr } = await supabase.from("project_stages").insert({
    project_id: project.id,
    stage_id: firstStage.id,
    assignee: firstStage.default_assignee,
    status: "in_progress",
  });
  if (psErr) throw new Error(psErr.message);

  if (firstStage.default_assignee) {
    await notify(supabase, firstStage.default_assignee, `New task assigned: "${title}" — ${firstStage.name}`, "/dashboard");
  }

  revalidatePath("/admin");
  return project;
}

// ---------- Review: Approve / Reject ----------

export async function approveStage(projectStageId: string, overrideAssigneeId?: string) {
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

// ---------- User management (Global Admin only) ----------

export async function createUserAccount(email: string, password: string, fullName: string, role: string) {
  const { supabase } = await requireAdmin();
  const { data: myProfile } = await supabase.auth.getUser();
  // Only global admins may create accounts — double-check role via profile
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", myProfile.user!.id).single();
  if (profile?.role !== "global_admin") throw new Error("Only a Global Admin can create accounts.");

  const admin = createAdminClient();
  const { data: created, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (error) throw new Error(error.message);

  const { error: profErr } = await admin
    .from("profiles")
    .insert({ id: created.user.id, full_name: fullName, role });
  if (profErr) throw new Error(profErr.message);

  revalidatePath("/admin/users");
}
