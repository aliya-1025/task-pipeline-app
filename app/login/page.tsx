"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      setError(error.message);
      setLoading(false);
      return;
    }
    // Full page navigation (not client-side router) so the auth cookie is
    // guaranteed to be present before middleware/server components read it —
    // this is what was causing the "have to refresh" issue.
    window.location.href = "/";
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-canvas px-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <div className="w-12 h-12 rounded-2xl bg-ink text-white flex items-center justify-center font-display font-semibold text-lg mx-auto mb-3">
            TP
          </div>
          <h1 className="text-2xl font-display font-semibold text-ink">Task Pipeline</h1>
          <p className="text-sm text-ink-muted mt-1">Sign in to your account</p>
        </div>

        <form onSubmit={handleSubmit} className="card space-y-4">
          {error && (
            <div className="text-sm text-reject bg-reject-light border border-reject/20 rounded-lg px-3 py-2">
              {error}
            </div>
          )}
          <div>
            <label className="text-sm font-medium text-ink-light">Email</label>
            <input
              type="email"
              required
              className="input mt-1"
              placeholder="you@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div>
            <label className="text-sm font-medium text-ink-light">Password</label>
            <input
              type="password"
              required
              className="input mt-1"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <button type="submit" className="btn-primary w-full" disabled={loading}>
            {loading ? "Signing in..." : "Sign in"}
          </button>
        </form>

        <p className="text-xs text-ink-muted text-center mt-4">
          Accounts are created by your Admin. Contact them if you don't have a login.
        </p>
      </div>
    </div>
  );
}
