-- ============================================================
-- MIGRATION: Add file attachments (image / PDF / video) to task
-- submissions, and set up the storage bucket for them.
-- Run this in Supabase SQL Editor AFTER the original schema.sql
-- ============================================================

-- 1. New columns on project_stages to store the submitted file
alter table project_stages
  add column if not exists attachment_url text,
  add column if not exists attachment_type text,   -- 'image' | 'pdf' | 'video'
  add column if not exists attachment_name text;

-- 2. Create a storage bucket for work submissions
insert into storage.buckets (id, name, public)
values ('task-attachments', 'task-attachments', true)
on conflict (id) do nothing;

-- 3. Storage policies — any logged-in user can upload,
--    anyone with the link can view (bucket is public read),
--    since files are shared internally within the team.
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
