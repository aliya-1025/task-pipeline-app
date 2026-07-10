-- ============================================================
-- Task Approval & Workflow Management System — Database Schema
-- Run this in the Supabase SQL Editor (Project → SQL Editor → New query)
-- ============================================================

-- 1. PROFILES (extends Supabase auth.users with role info)
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  role text not null check (role in ('global_admin', 'pipeline_admin', 'employee')),
  created_at timestamptz default now()
);

-- 2. PIPELINES (e.g. "Video Production", "Design", "Sales Follow-up")
create table pipelines (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  created_by uuid references profiles(id),
  created_at timestamptz default now()
);

-- 3. PIPELINE ADMINS (which admins manage which pipelines)
create table pipeline_admins (
  pipeline_id uuid references pipelines(id) on delete cascade,
  profile_id uuid references profiles(id) on delete cascade,
  primary key (pipeline_id, profile_id)
);

-- 4. STAGES (ordered steps within a pipeline, each with a default owner)
create table stages (
  id uuid primary key default gen_random_uuid(),
  pipeline_id uuid references pipelines(id) on delete cascade,
  name text not null,
  position int not null,               -- order within the pipeline, 1,2,3...
  default_assignee uuid references profiles(id),
  created_at timestamptz default now(),
  unique (pipeline_id, position)
);

-- 5. PROJECTS (one unit of work moving through a pipeline, e.g. one video)
create table projects (
  id uuid primary key default gen_random_uuid(),
  pipeline_id uuid references pipelines(id) on delete cascade,
  title text not null,
  status text not null default 'in_progress' check (status in ('in_progress', 'completed', 'cancelled')),
  current_stage_id uuid references stages(id),
  created_by uuid references profiles(id),
  created_at timestamptz default now(),
  completed_at timestamptz
);

-- 6. PROJECT_STAGES (one row per stage per project — tracks the history/state of each stage instance)
create table project_stages (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references projects(id) on delete cascade,
  stage_id uuid references stages(id),
  assignee uuid references profiles(id),
  status text not null default 'pending' check (
    status in ('pending', 'in_progress', 'pending_review', 'needs_rework', 'approved')
  ),
  submitted_at timestamptz,
  reviewed_at timestamptz,
  reviewed_by uuid references profiles(id),
  review_comment text,
  notes text,
  created_at timestamptz default now()
);

-- 7. NOTIFICATIONS
create table notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid references profiles(id) on delete cascade,
  message text not null,
  link text,                            -- e.g. /dashboard or /admin?project=xyz
  is_read boolean default false,
  created_at timestamptz default now()
);

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================
alter table profiles enable row level security;
alter table pipelines enable row level security;
alter table pipeline_admins enable row level security;
alter table stages enable row level security;
alter table projects enable row level security;
alter table project_stages enable row level security;
alter table notifications enable row level security;

-- Helper: is this user a global admin?
create or replace function is_global_admin() returns boolean as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'global_admin');
$$ language sql security definer;

-- Helper: is this user an admin (global or pipeline) of a given pipeline?
create or replace function is_pipeline_admin(p_pipeline_id uuid) returns boolean as $$
  select is_global_admin() or exists (
    select 1 from pipeline_admins where pipeline_id = p_pipeline_id and profile_id = auth.uid()
  );
$$ language sql security definer;

-- profiles: everyone can read all profiles (needed for assignment dropdowns); only admins edit
create policy "profiles_select_all" on profiles for select using (true);
create policy "profiles_update_self_or_admin" on profiles for update using (id = auth.uid() or is_global_admin());
create policy "profiles_insert_admin" on profiles for insert with check (is_global_admin());

-- pipelines: everyone can view; only global admin creates/edits
create policy "pipelines_select_all" on pipelines for select using (true);
create policy "pipelines_write_global_admin" on pipelines for all using (is_global_admin());

-- pipeline_admins: global admin manages
create policy "pipeline_admins_select_all" on pipeline_admins for select using (true);
create policy "pipeline_admins_write_global_admin" on pipeline_admins for all using (is_global_admin());

-- stages: everyone can view; pipeline admins manage their pipeline's stages
create policy "stages_select_all" on stages for select using (true);
create policy "stages_write_admin" on stages for all using (is_pipeline_admin(pipeline_id));

-- projects: everyone can view (dashboards filter client-side); admins of that pipeline can write
create policy "projects_select_all" on projects for select using (true);
create policy "projects_write_admin" on projects for all using (is_pipeline_admin(pipeline_id));

-- project_stages: everyone can view; assignee can update their own row (status/notes),
-- admins of the pipeline can update anything (approve/reject/reassign)
create policy "project_stages_select_all" on project_stages for select using (true);
create policy "project_stages_update_assignee" on project_stages for update using (
  assignee = auth.uid()
  or exists (
    select 1 from projects p where p.id = project_id and is_pipeline_admin(p.pipeline_id)
  )
);
create policy "project_stages_insert_admin" on project_stages for insert with check (
  exists (select 1 from projects p where p.id = project_id and is_pipeline_admin(p.pipeline_id))
);

-- notifications: users only see their own
create policy "notifications_select_own" on notifications for select using (recipient_id = auth.uid());
create policy "notifications_update_own" on notifications for update using (recipient_id = auth.uid());
create policy "notifications_insert_any" on notifications for insert with check (true);

-- ============================================================
-- FILE ATTACHMENTS (images / PDF / video submitted as proof of work)
-- ============================================================
alter table project_stages
  add column if not exists attachment_url text,
  add column if not exists attachment_type text,   -- 'image' | 'pdf' | 'video'
  add column if not exists attachment_name text;

insert into storage.buckets (id, name, public)
values ('task-attachments', 'task-attachments', true)
on conflict (id) do nothing;

create policy "authenticated users can upload attachments"
on storage.objects for insert
to authenticated
with check (bucket_id = 'task-attachments');

create policy "anyone can view attachments"
on storage.objects for select
using (bucket_id = 'task-attachments');

create policy "uploader can delete their own attachment"
on storage.objects for delete
to authenticated
using (bucket_id = 'task-attachments' and owner = auth.uid());

-- ============================================================
-- ADMIN REFERENCE ATTACHMENTS (brief/example file attached when assigning)
-- ============================================================
alter table project_stages
  add column if not exists admin_attachment_url text,
  add column if not exists admin_attachment_type text,
  add column if not exists admin_attachment_name text;

-- ============================================================
-- DIRECT TASKS: work assigned straight to a person, outside any pipeline
-- ============================================================
create table direct_tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  assignee uuid references profiles(id),
  assigned_by uuid references profiles(id),
  status text not null default 'assigned' check (
    status in ('assigned', 'pending_review', 'needs_rework', 'approved')
  ),
  admin_attachment_url text,
  admin_attachment_type text,
  admin_attachment_name text,
  submission_notes text,
  submission_attachment_url text,
  submission_attachment_type text,
  submission_attachment_name text,
  submitted_at timestamptz,
  reviewed_at timestamptz,
  reviewed_by uuid references profiles(id),
  review_comment text,
  created_at timestamptz default now()
);

alter table direct_tasks enable row level security;

create policy "direct_tasks_select_all" on direct_tasks for select using (true);
create policy "direct_tasks_insert_admin" on direct_tasks for insert with check (is_global_admin() or exists(
  select 1 from profiles where id = auth.uid() and role in ('global_admin','pipeline_admin')
));
create policy "direct_tasks_update" on direct_tasks for update using (
  assignee = auth.uid() or is_global_admin() or exists(
    select 1 from profiles where id = auth.uid() and role = 'pipeline_admin'
  )
);

-- ============================================================
-- PUSH NOTIFICATION SUBSCRIPTIONS (real device notifications, app-closed)
-- ============================================================
create table push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  created_at timestamptz default now()
);

alter table push_subscriptions enable row level security;
create policy "push_subscriptions_select_own" on push_subscriptions for select using (user_id = auth.uid());
create policy "push_subscriptions_insert_own" on push_subscriptions for insert with check (user_id = auth.uid());
create policy "push_subscriptions_delete_own" on push_subscriptions for delete using (user_id = auth.uid());

-- ============================================================
-- REALTIME (so notifications & board updates push instantly)
-- ============================================================
alter publication supabase_realtime add table notifications;
alter publication supabase_realtime add table project_stages;
alter publication supabase_realtime add table projects;
alter publication supabase_realtime add table direct_tasks;
