"use client";

import { useState, useTransition } from "react";
import { createUserAccount } from "@/lib/actions/admin";
import { useRouter } from "next/navigation";

export default function CreateUserForm() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [role, setRole] = useState("employee");
  const [msg, setMsg] = useState("");

  return (
    <div className="card">
      <h3 className="font-semibold text-gray-800 mb-3">Create Team Member Account</h3>
      <div className="grid sm:grid-cols-2 gap-3">
        <input className="input" placeholder="Full name" value={fullName} onChange={(e) => setFullName(e.target.value)} />
        <input className="input" placeholder="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <input className="input" placeholder="Temporary password" type="text" value={password} onChange={(e) => setPassword(e.target.value)} />
        <select className="input" value={role} onChange={(e) => setRole(e.target.value)}>
          <option value="employee">Employee</option>
          <option value="pipeline_admin">Pipeline Admin</option>
          <option value="global_admin">Global Admin</option>
        </select>
      </div>
      <button
        className="btn-primary mt-3"
        disabled={pending || !email || !password || !fullName}
        onClick={() =>
          startTransition(async () => {
            setMsg("");
            try {
              await createUserAccount(email, password, fullName, role);
              setMsg(`Account created for ${fullName}. Share the email/password with them securely.`);
              setEmail("");
              setPassword("");
              setFullName("");
              router.refresh();
            } catch (e: any) {
              setMsg(e.message);
            }
          })
        }
      >
        {pending ? "Creating..." : "Create Account"}
      </button>
      {msg && <p className="text-sm text-gray-600 mt-2">{msg}</p>}
    </div>
  );
}
