import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import NotificationBell from "@/components/NotificationBell";
import SignOutButton from "@/components/SignOutButton";
import CreateUserForm from "@/components/CreateUserForm";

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
    <div className="min-h-screen">
      <header className="bg-white border-b px-6 py-4 flex items-center justify-between">
        <div>
          <h1 className="font-bold text-brand-dark">Task Pipeline — Admin</h1>
          <p className="text-sm text-gray-500">Manage Users</p>
        </div>
        <nav className="flex items-center gap-4 text-sm">
          <Link href="/admin" className="text-gray-600 hover:text-brand">Dashboard</Link>
          <Link href="/admin/pipelines" className="text-gray-600 hover:text-brand">Pipelines & Stages</Link>
          <NotificationBell userId={user.id} />
          <SignOutButton />
        </nav>
      </header>

      <main className="max-w-3xl mx-auto px-6 py-8 space-y-8">
        <CreateUserForm />

        <div className="card">
          <h3 className="font-semibold text-gray-800 mb-3">All Team Members</h3>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-gray-500 border-b">
                <th className="py-2 pr-4">Name</th>
                <th className="py-2 pr-4">Role</th>
              </tr>
            </thead>
            <tbody>
              {allProfiles?.map((p) => (
                <tr key={p.id} className="border-b last:border-0">
                  <td className="py-2 pr-4 text-gray-800">{p.full_name}</td>
                  <td className="py-2 pr-4 text-gray-500">{p.role.replace("_", " ")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  );
}
