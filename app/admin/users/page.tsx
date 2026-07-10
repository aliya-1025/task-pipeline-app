import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import AdminShell from "@/components/AdminShell";
import CreateUserForm from "@/components/CreateUserForm";
import Avatar from "@/components/Avatar";

export default async function UsersPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase.from("profiles").select("*").eq("id", user.id).single();
  if (profile?.role !== "global_admin") redirect("/admin");

  const { data: allProfiles } = await supabase.from("profiles").select("*").order("full_name");

  return (
    <AdminShell active="users" profile={profile} userId={user.id} showUsersLink={true}>
      <div className="space-y-8">
        <div>
          <h1 className="text-lg font-display font-semibold text-ink mb-4">Users</h1>
          <CreateUserForm />
        </div>

        <div className="card">
          <h3 className="font-display font-semibold text-ink mb-3">All Team Members</h3>
          <div className="space-y-1">
            {allProfiles?.map((p) => (
              <div key={p.id} className="flex items-center gap-3 py-2 border-b border-slate-100 last:border-0">
                <Avatar name={p.full_name} size="sm" />
                <span className="text-sm text-ink flex-1">{p.full_name}</span>
                <span className="status-pill status-in_progress">{p.role.replace("_", " ")}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
