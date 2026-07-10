import { login } from "./actions";

export default function LoginPage({
  searchParams,
}: {
  searchParams: { error?: string };
}) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-brand-dark">Task Pipeline</h1>
          <p className="text-sm text-gray-500 mt-1">Sign in to your account</p>
        </div>

        <form action={login} className="card space-y-4">
          {searchParams.error && (
            <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              {searchParams.error}
            </div>
          )}
          <div>
            <label className="text-sm font-medium text-gray-700">Email</label>
            <input name="email" type="email" required className="input mt-1" placeholder="you@company.com" />
          </div>
          <div>
            <label className="text-sm font-medium text-gray-700">Password</label>
            <input name="password" type="password" required className="input mt-1" placeholder="••••••••" />
          </div>
          <button type="submit" className="btn-primary w-full">Sign in</button>
        </form>

        <p className="text-xs text-gray-400 text-center mt-4">
          Accounts are created by your Admin. Contact them if you don't have a login.
        </p>
      </div>
    </div>
  );
}
