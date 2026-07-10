"use client";

import { useState, useTransition } from "react";
import { startProject, createDirectTask } from "@/lib/actions/admin";
import { useRouter } from "next/navigation";
import AttachmentUploader, { Attachment } from "@/components/AttachmentUploader";

type Pipeline = { id: string; name: string; stages: { default_assignee: string | null }[] };
type Profile = { id: string; full_name: string; role: string };

export default function AssignWorkPanel({ pipelines, profiles }: { pipelines: Pipeline[]; profiles: Profile[] }) {
  const [tab, setTab] = useState<"pipeline" | "direct">("pipeline");

  return (
    <div className="card">
      <div className="flex gap-1 mb-4 bg-slate-100 rounded-lg p-1 w-fit">
        <button
          className={`px-3 py-1.5 rounded-md text-sm font-medium transition ${tab === "pipeline" ? "bg-white shadow-sm text-ink" : "text-slate-500"}`}
          onClick={() => setTab("pipeline")}
        >
          From a Pipeline
        </button>
        <button
          className={`px-3 py-1.5 rounded-md text-sm font-medium transition ${tab === "direct" ? "bg-white shadow-sm text-ink" : "text-slate-500"}`}
          onClick={() => setTab("direct")}
        >
          Direct Assignment
        </button>
      </div>

      {tab === "pipeline" ? <PipelineForm pipelines={pipelines} profiles={profiles} /> : <DirectForm profiles={profiles} />}
    </div>
  );
}

function PipelineForm({ pipelines, profiles }: { pipelines: Pipeline[]; profiles: Profile[] }) {
  const router = useRouter();
  const [pipelineId, setPipelineId] = useState(pipelines[0]?.id || "");
  const [title, setTitle] = useState("");
  const [assignee, setAssignee] = useState("");
  const [attachment, setAttachment] = useState<Attachment>(null);
  const [pending, startTransition] = useTransition();
  const [msg, setMsg] = useState("");

  return (
    <div className="space-y-3">
      <p className="text-sm text-slate-500">Starts a project that moves through the pipeline's stages in order.</p>
      <div className="grid sm:grid-cols-2 gap-3">
        <select className="input" value={pipelineId} onChange={(e) => setPipelineId(e.target.value)}>
          {pipelines.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
        <input className="input" placeholder="Project title (e.g. Friday Reel #12)" value={title} onChange={(e) => setTitle(e.target.value)} />
      </div>
      <div className="grid sm:grid-cols-2 gap-3 items-start">
        <select className="input" value={assignee} onChange={(e) => setAssignee(e.target.value)}>
          <option value="">Use pipeline's default person for first stage</option>
          {profiles.map((p) => (
            <option key={p.id} value={p.id}>
              Assign first stage to {p.full_name} instead
            </option>
          ))}
        </select>
        <AttachmentUploader value={attachment} onChange={setAttachment} label="Attach brief / reference file" />
      </div>
      <button
        className="btn-primary"
        disabled={pending || !title.trim() || !pipelineId}
        onClick={() =>
          startTransition(async () => {
            setMsg("");
            try {
              await startProject(pipelineId, title, assignee || undefined, attachment);
              setTitle("");
              setAttachment(null);
              setMsg("Project started and first stage assigned.");
              router.refresh();
            } catch (e: any) {
              setMsg(e.message);
            }
          })
        }
      >
        {pending ? "Starting..." : "Start Project"}
      </button>
      {msg && <p className="text-sm text-slate-500">{msg}</p>}
    </div>
  );
}

function DirectForm({ profiles }: { profiles: Profile[] }) {
  const router = useRouter();
  const [assignee, setAssignee] = useState(profiles[0]?.id || "");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [attachment, setAttachment] = useState<Attachment>(null);
  const [pending, startTransition] = useTransition();
  const [msg, setMsg] = useState("");

  return (
    <div className="space-y-3">
      <p className="text-sm text-slate-500">Hand a one-off task straight to anyone — no pipeline needed.</p>
      <div className="grid sm:grid-cols-2 gap-3">
        <select className="input" value={assignee} onChange={(e) => setAssignee(e.target.value)}>
          {profiles.map((p) => (
            <option key={p.id} value={p.id}>
              {p.full_name}
            </option>
          ))}
        </select>
        <input className="input" placeholder="Task title" value={title} onChange={(e) => setTitle(e.target.value)} />
      </div>
      <textarea
        className="input"
        rows={2}
        placeholder="Description / instructions (optional)"
        value={description}
        onChange={(e) => setDescription(e.target.value)}
      />
      <AttachmentUploader value={attachment} onChange={setAttachment} label="Attach brief / reference file" />
      <button
        className="btn-primary"
        disabled={pending || !title.trim() || !assignee}
        onClick={() =>
          startTransition(async () => {
            setMsg("");
            try {
              await createDirectTask(assignee, title, description, attachment);
              setTitle("");
              setDescription("");
              setAttachment(null);
              setMsg(`Task assigned. They've been notified.`);
              router.refresh();
            } catch (e: any) {
              setMsg(e.message);
            }
          })
        }
      >
        {pending ? "Assigning..." : "Assign Task"}
      </button>
      {msg && <p className="text-sm text-slate-500">{msg}</p>}
    </div>
  );
}
