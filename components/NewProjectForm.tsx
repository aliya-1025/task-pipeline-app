"use client";

import { useState, useTransition } from "react";
import { startProject } from "@/lib/actions/admin";

export default function NewProjectForm({ pipelines }: { pipelines: { id: string; name: string }[] }) {
  const [pipelineId, setPipelineId] = useState(pipelines[0]?.id || "");
  const [title, setTitle] = useState("");
  const [pending, startTransition] = useTransition();
  const [msg, setMsg] = useState("");

  return (
    <div className="card">
      <h3 className="font-semibold text-gray-800 mb-3">Start a New Project</h3>
      <div className="flex flex-col sm:flex-row gap-2">
        <select className="input sm:w-56" value={pipelineId} onChange={(e) => setPipelineId(e.target.value)}>
          {pipelines.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
        <input
          className="input"
          placeholder="Project title (e.g. Friday Reel #12)"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <button
          className="btn-primary whitespace-nowrap"
          disabled={pending || !title.trim() || !pipelineId}
          onClick={() =>
            startTransition(async () => {
              setMsg("");
              try {
                await startProject(pipelineId, title);
                setTitle("");
                setMsg("Project started and first stage assigned.");
              } catch (e: any) {
                setMsg(e.message);
              }
            })
          }
        >
          {pending ? "Starting..." : "Start Project"}
        </button>
      </div>
      {msg && <p className="text-sm text-gray-500 mt-2">{msg}</p>}
    </div>
  );
}
