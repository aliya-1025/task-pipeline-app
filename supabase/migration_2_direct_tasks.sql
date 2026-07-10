-- ============================================================
-- MIGRATION 2: Direct (ad-hoc) task assignment + admin reference
-- attachments. Run this in Supabase SQL Editor AFTER
-- migration_attachments.sql
-- ============================================================

-- Admin can attach a reference file (brief, example image, etc.)
-- when starting a project or forwarding a stage to the next person.
alter table project_stages
  add column if not exists admin_attachment_url text,
  add column if not exists admin_attachment_type text,
  add column if not exists admin_attachment_name text;

-- DIRECT TASKS: work assigned straight to a person, outside any pipeline.
create table if not exists direct_tasks (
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

-- Everyone can see direct tasks (dashboards filter client-side to relevant ones)
create policy "direct_tasks_select_all" on direct_tasks for select using (true);

-- Any admin (global or pipeline) can create direct tasks
create policy "direct_tasks_insert_admin" on direct_tasks for insert with check (is_global_admin() or exists(
  select 1 from profiles where id = auth.uid() and role in ('global_admin','pipeline_admin')
));

-- Assignee can update their own task (submit work); any admin can update (approve/reject/reassign)
create policy "direct_tasks_update" on direct_tasks for update using (
  assignee = auth.uid() or is_global_admin() or exists(
    select 1 from profiles where id = auth.uid() and role = 'pipeline_admin'
  )
);

alter publication supabase_realtime add table direct_tasks;
