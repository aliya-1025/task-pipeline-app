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
2. **Admin** assigns work two ways, from the **Assign Work** panel on the dashboard:
   - **From a Pipeline** — starts a project that moves through the pipeline's stages in order. Admin can optionally override who gets the first stage, and attach a reference file (brief, example image, etc).
   - **Direct Assignment** — hands a one-off task straight to anyone, no pipeline required. Also supports attaching a reference file.
3. The assigned **Employee** logs in, sees the task, does the work, optionally attaches proof (image/PDF/video) and notes, and clicks **Mark as Done**.
4. It appears in the **Admin's Review Queue** — a banner at the top of the Admin dashboard makes this impossible to miss (not just a bell icon).
5. Admin reviews the attached proof directly in the review card, then clicks:
   - **Approve** → the next stage's assigned person is notified automatically (pipeline tasks), or the task is marked complete (direct tasks), or
   - **Reject / Rework** (with a reason) → it goes back to the same employee, who is notified with the reason.
6. Repeats until the last stage is approved → the project is marked **Completed**.

## Roles

| Role | Access |
|---|---|
| **Global Admin** | Everything — all pipelines, all users, all approvals |
| **Pipeline Admin** | Only the pipeline(s) they're assigned to manage |
| **Employee** | Only their own assigned tasks (pipeline + direct) |

## File attachments

Both directions support attaching images, PDFs, or videos:
- **Admin → Employee**: reference/brief files, attached when assigning work (either flow).
- **Employee → Admin**: proof-of-work files, attached when marking a task done.

Files are stored in Supabase Storage (bucket: `task-attachments`) and preview inline in the review cards — images and video play directly, PDFs open in one click.

## Notifications

On-screen banners (not just a bell icon) show pending work front-and-center:
- Admin dashboard: "N tasks are waiting for your review" banner at the top.
- Employee dashboard: "N new tasks" / "N tasks need rework" banner at the top.

The notification bell (top-right, every page) also updates instantly via Supabase Realtime, for a full history of individual events:
- New task assigned
- Task submitted for review (→ Admin)
- Task approved → next assignee
- Task rejected → same employee, with reason

Email notifications can be added later using Supabase's built-in email or a service like Resend — ask if you'd like this added.

## Project structure

```
app/
  login/              — sign-in page (client-side, fixes the "need to refresh" cookie timing issue)
  dashboard/          — employee "My Tasks" view (pipeline + direct tasks)
  admin/              — admin dashboard (review banner, review queue, assign work, all projects/tasks)
  admin/pipelines/    — create pipelines, add stages, assign pipeline admins
  admin/users/        — create team member accounts (Global Admin only)
components/           — shared UI (task cards, review cards, attachment upload/preview, notification bell, sidebar)
lib/actions/          — server-side logic (assign, approve, reject, reassign, create account)
lib/supabase/         — Supabase client setup + file upload helper
supabase/schema.sql             — full database schema + security rules (fresh installs)
supabase/migration_attachments.sql   — adds attachment support (run if you set up before this update)
supabase/migration_2_direct_tasks.sql — adds direct/ad-hoc task assignment (run if you set up before this update)
```

## Push notifications (works even when the app is closed)

On top of the in-app popup, the app can send **real device notifications** — like WhatsApp — that appear even if the app/browser is completely closed.

**Setup (one-time):**
1. Two environment variables are needed: `NEXT_PUBLIC_VAPID_PUBLIC_KEY` and `VAPID_PRIVATE_KEY`. A working pair is already included in `.env.local.example` — just copy it across, or generate your own anytime with `npx web-push generate-vapid-keys`.
2. Add both to `.env.local` (local testing) and to Vercel/Render's Environment Variables (production) — same as the Supabase keys.
3. Run `supabase/migration_3_push_subscriptions.sql` in Supabase SQL Editor (adds the table that stores who's enabled notifications on which device).

**How people turn it on:** each person clicks "🔕 Enable phone notifications" (top-right of their dashboard) once, and allows the browser permission prompt. From then on, they get real notifications on that device even with the app fully closed.

**Platform notes:**
- Works out of the box on Android and desktop Chrome/Edge/Firefox.
- On iPhone, Safari requires the site to be **Added to Home Screen** first (Settings → Share → Add to Home Screen) — a one-time Apple requirement, then it works the same way.

## In-app instant popups

Separately from device push, the app also shows an **instant on-screen toast** in the top-right corner whenever something happens while someone is actively using the app in a browser tab — no setup needed, works automatically.

## Applying updates to an existing Supabase project

If you already ran `schema.sql` once before, don't re-run the whole file. Instead, in the SQL Editor run, in order:
1. `supabase/migration_attachments.sql`
2. `supabase/migration_2_direct_tasks.sql`
3. `supabase/migration_3_push_subscriptions.sql`

All three are safe to run once — they only add new columns/tables, they won't touch your existing data.

