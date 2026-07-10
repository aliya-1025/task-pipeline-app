# Task Pipeline — Approval-Gated Workflow App

A Next.js + Supabase app implementing:

**Admin assigns → Employee completes → Admin reviews → Approve (→ next person notified) or Reject (→ back to employee with a reason).**

Multiple pipelines (departments), Global Admins, Pipeline-specific Admins, and Employees with real secure logins.

---

## 1. Create your Supabase project (~5 min)

1. Go to https://supabase.com → **New project**. Pick any name/region/password (save the DB password somewhere safe).
2. Once it's ready, go to **SQL Editor → New query**, paste the entire contents of `supabase/schema.sql` from this project, and click **Run**. This creates all tables, security rules, and realtime notifications.
3. Go to **Project Settings → API**. Copy these three values — you'll need them next:
   - `Project URL`
   - `anon public` key
   - `service_role` key (click "Reveal" — keep this one secret)
4. Go to **Authentication → Providers** and make sure **Email** is enabled (it is by default). You can turn OFF "Confirm email" under **Authentication → Settings** since accounts are created directly by the Admin, not via public signup.

## 2. Configure the app

1. Copy `.env.local.example` to `.env.local`:
   ```
   cp .env.local.example .env.local
   ```
2. Paste in the three values from Supabase (URL, anon key, service role key).

## 3. Create your first Global Admin account

Since the app has no public signup page (accounts are admin-created only), create the very first admin manually:

1. In Supabase Dashboard → **Authentication → Users → Add user**, create a user with your email + a password.
2. Copy that user's **UID** (shown in the users table).
3. Go to **SQL Editor** and run (replace the values):
   ```sql
   insert into profiles (id, full_name, role)
   values ('paste-the-uid-here', 'Your Name', 'global_admin');
   ```
4. You can now log in to the app with that email/password — you'll land on the Admin dashboard, and from there you can create every other team member's account through **Users → Create Team Member Account** (no more manual SQL needed after this).

## 4. Run it locally to test

```bash
npm install
npm run dev
```
Open http://localhost:3000 — you should be redirected to `/login`.

## 5. Deploy it live (Vercel)

1. Push this project to a GitHub repository.
2. Go to https://vercel.com → **New Project** → import that repo.
3. In the "Environment Variables" step, add the same 3 variables from your `.env.local`.
4. Click **Deploy**. You'll get a live URL like `https://your-app.vercel.app` — this is the single link your whole team uses.
5. (Optional) Add a custom domain under Vercel → Project → Settings → Domains.

---

## How the workflow works (recap)

1. **Admin** creates a Pipeline (e.g. "Video Production") and adds its **Stages in order** (Edit → Clip & Reels → Titling → Thumbnail → Reels Layout → Thumb+Video → Islamic Check → Publish), each with a default assigned person — under **Pipelines & Stages**.
2. **Admin** starts a **Project** (e.g. one video) on the Admin Dashboard — the first stage's assignee is notified automatically.
3. The **Employee** logs in, sees the task on their dashboard, does the work, and clicks **Mark as Done**.
4. It appears in the **Admin's Review Queue** — Admin gets notified instantly.
5. Admin clicks:
   - **Approve** → the next stage's assigned person is notified automatically, or
   - **Reject / Rework** (with a reason) → it goes back to the same employee, who is notified with the reason.
6. Repeats until the last stage is approved → the project is marked **Completed**.

## Roles

| Role | Access |
|---|---|
| **Global Admin** | Everything — all pipelines, all users, all approvals |
| **Pipeline Admin** | Only the pipeline(s) they're assigned to manage |
| **Employee** | Only their own assigned tasks |

## Notifications

Notifications appear instantly (via Supabase Realtime) as a bell icon with an unread count, top-right of every page, for:
- New task assigned
- Task submitted for review (→ Admin)
- Task approved → next assignee
- Task rejected → same employee, with reason

Email notifications can be added later using Supabase's built-in email or a service like Resend — ask if you'd like this added.

## Project structure

```
app/
  login/              — sign-in page
  dashboard/          — employee "My Tasks" view
  admin/              — admin dashboard (review queue, all projects, start project)
  admin/pipelines/    — create pipelines, add stages, assign pipeline admins
  admin/users/        — create team member accounts (Global Admin only)
components/           — shared UI (task cards, review cards, notification bell)
lib/actions/          — server-side logic (assign, approve, reject, create account)
lib/supabase/         — Supabase client setup
supabase/schema.sql   — full database schema + security rules
```
