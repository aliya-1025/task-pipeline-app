"use client";

import { useState, useTransition } from "react";
import { createPipeline, addStage, assignPipelineAdmin } from "@/lib/actions/admin";
import { useRouter } from "next/navigation";

type Profile = { id: string; full_name: string; role: string };
type Stage = { id: string; name: string; position: number; default_assignee: string | null };
type Pipeline = { id: string; name: string; description: string | null; stages: Stage[] };

export default function PipelineManager({ pipelines, profiles }: { pipelines: Pipeline[]; profiles: Profile[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  // New pipeline form
  const [name, setName] = useState("");
  const [desc, setDesc] = useState("");

  return (
    <div className="space-y-8">
      <div className="card">
        <h3 className="font-semibold text-gray-800 mb-3">Create a New Pipeline</h3>
        <div className="flex flex-col sm:flex-row gap-2">
          <input className="input" placeholder="Pipeline name (e.g. Video Production)" value={name} onChange={(e) => setName(e.target.value)} />
          <input className="input" placeholder="Description (optional)" value={desc} onChange={(e) => setDesc(e.target.value)} />
          <button
            className="btn-primary whitespace-nowrap"
            disabled={pending || !name.trim()}
            onClick={() =>
              startTransition(async () => {
                await createPipeline(name, desc);
                setName("");
                setDesc("");
                router.refresh();
              })
            }
          >
            Create
          </button>
        </div>
      </div>

      {pipelines.map((p) => (
        <PipelineCard key={p.id} pipeline={p} profiles={profiles} />
      ))}
    </div>
  );
}

function PipelineCard({ pipeline, profiles }: { pipeline: Pipeline; profiles: Profile[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [stageName, setStageName] = useState("");
  const [assignee, setAssignee] = useState(profiles[0]?.id || "");
  const [adminToAdd, setAdminToAdd] = useState(profiles.find((p) => p.role !== "employee")?.id || "");

  const nextPosition = (pipeline.stages?.length || 0) + 1;

  return (
    <div className="card">
      <h3 className="font-semibold text-gray-800">{pipeline.name}</h3>
      {pipeline.description && <p className="text-sm text-gray-500">{pipeline.description}</p>}

      <div className="mt-4">
        <h4 className="text-sm font-medium text-gray-600 mb-2">Stages (in order)</h4>
        {pipeline.stages.length === 0 && <p className="text-sm text-gray-400 mb-2">No stages yet — add the first one below.</p>}
        <ol className="space-y-1 mb-3">
          {[...pipeline.stages]
            .sort((a, b) => a.position - b.position)
            .map((s) => (
              <li key={s.id} className="text-sm text-gray-700 flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-brand-light text-brand text-xs flex items-center justify-center font-semibold">
                  {s.position}
                </span>
                {s.name}
                <span className="text-gray-400">
                  — default: {profiles.find((p) => p.id === s.default_assignee)?.full_name || "unassigned"}
                </span>
              </li>
            ))}
        </ol>

        <div className="flex flex-col sm:flex-row gap-2">
          <input className="input" placeholder={`Stage ${nextPosition} name`} value={stageName} onChange={(e) => setStageName(e.target.value)} />
          <select className="input sm:w-48" value={assignee} onChange={(e) => setAssignee(e.target.value)}>
            {profiles.map((p) => (
              <option key={p.id} value={p.id}>
                {p.full_name}
              </option>
            ))}
          </select>
          <button
            className="btn-secondary whitespace-nowrap"
            disabled={pending || !stageName.trim()}
            onClick={() =>
              startTransition(async () => {
                await addStage(pipeline.id, stageName, nextPosition, assignee);
                setStageName("");
                router.refresh();
              })
            }
          >
            Add Stage
          </button>
        </div>
      </div>

      <div className="mt-5 pt-4 border-t">
        <h4 className="text-sm font-medium text-gray-600 mb-2">Pipeline Admins</h4>
        <div className="flex gap-2">
          <select className="input sm:w-56" value={adminToAdd} onChange={(e) => setAdminToAdd(e.target.value)}>
            {profiles
              .filter((p) => p.role !== "employee")
              .map((p) => (
                <option key={p.id} value={p.id}>
                  {p.full_name}
                </option>
              ))}
          </select>
          <button
            className="btn-secondary"
            disabled={pending || !adminToAdd}
            onClick={() =>
              startTransition(async () => {
                await assignPipelineAdmin(pipeline.id, adminToAdd);
                router.refresh();
              })
            }
          >
            Add as Admin for this Pipeline
          </button>
        </div>
      </div>
    </div>
  );
}
