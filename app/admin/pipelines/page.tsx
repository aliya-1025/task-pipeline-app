import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import NotificationBell from "@/components/NotificationBell";
import SignOutButton from "@/components/SignOutButton";
import PipelineManager from "@/components/PipelineManager";

export default async function PipelinesPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase.from("profiles").select("*").eq("id", user.id).single();
  if (!profile || (profile.role !== "global_admin" && profile.role !== "pipeline_admin")) redirect("/dashboard");

  const { data: pipelines } = await supabase
    .from("pipelines")
    .select("id, name, description, stages(id, name, position, default_assignee)")
    .order("name");

  const { data: profiles } = await supabase.from("profiles").select("id, full_name, role").order("full_name");

  return (
    <div className="min-h-screen">
      <header className="bg-white border-b px-6 py-4 flex items-center justify-between">
        <div>
          <h1 className="font-bold text-brand-dark">Task Pipeline — Admin</h1>
          <p className="text-sm text-gray-500">Manage Pipelines & Stages</p>
        </div>
        <nav className="flex items-center gap-4 text-sm">
          <Link href="/admin" className="text-gray-600 hover:text-brand">Dashboard</Link>
          {profile.role === "global_admin" && (
            <Link href="/admin/users" className="text-gray-600 hover:text-brand">Users</Link>
          )}
          <NotificationBell userId={user.id} />
          <SignOutButton />
        </nav>
      </header>

      <main className="max-w-3xl mx-auto px-6 py-8">
        <PipelineManager pipelines={(pipelines as any) || []} profiles={profiles || []} />
      </main>
    </div>
  );
}
