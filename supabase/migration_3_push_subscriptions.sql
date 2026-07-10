-- ============================================================
-- MIGRATION 3: Push notification subscriptions
-- Lets the app send real device/browser notifications (like WhatsApp)
-- even when the app itself is closed.
-- Run this AFTER migration_2_direct_tasks.sql
-- ============================================================

create table if not exists push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  created_at timestamptz default now()
);

alter table push_subscriptions enable row level security;

-- Users manage their own device subscriptions
create policy "push_subscriptions_select_own" on push_subscriptions for select using (user_id = auth.uid());
create policy "push_subscriptions_insert_own" on push_subscriptions for insert with check (user_id = auth.uid());
create policy "push_subscriptions_delete_own" on push_subscriptions for delete using (user_id = auth.uid());

-- The server (using the service role key) reads all subscriptions to send
-- pushes — service role bypasses RLS automatically, no extra policy needed.
