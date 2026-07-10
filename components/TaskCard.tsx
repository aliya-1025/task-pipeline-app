"use client";

import { useState, useTransition } from "react";
import { markStageDone } from "@/lib/actions/tasks";
import AttachmentUploader, { Attachment } from "@/components/AttachmentUploader";
import AttachmentPreview from "@/components/AttachmentPreview";

type Task = {
  id: string;
  status: string;
  notes: string | null;
  review_comment: string | null;
  admin_attachment_url?: string | null;
  admin_attachment_type?: string | null;
  admin_attachment_name?: string | null;
  stages: { name: string } | { name: string }[];
  projects: { title: string } | { title: string }[];
};

function one<T>(v: T | T[]): T {
  return Array.isArray(v) ? v[0] : v;
}

export default function TaskCard({ task }: { task: Task }) {
  const [notes, setNotes] = useState("");
  const [attachment, setAttachment] = useState<Attachment>(null);
  const [pending, startTransition] = useTransition();
  const [done, setDone] = useState(false);

  const stage = one(task.stages);
  const project = one(task.projects);
  const canAct = task.status === "pending" || task.status === "in_progress" || task.status === "needs_rework";

  return (
    <div className="card">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-semibold text-ink">{project.title}</h3>
          <p className="text-sm text-slate-500">Stage: {stage.name}</p>
        </div>
        <span className={`status-pill status-${task.status}`}>{task.status.replace("_", " ")}</span>
      </div>

      {task.status === "needs_rework" && task.review_comment && (
        <div className="mt-3 text-sm bg-reject-light border border-reject/20 text-reject rounded-lg px-3 py-2">
          <strong>Rework requested:</strong> {task.review_comment}
        </div>
      )}

      <AttachmentPreview
        url={task.admin_attachment_url || null}
        type={task.admin_attachment_type || null}
        name={task.admin_attachment_name || null}
        label="Reference file from Admin"
      />

      {canAct && !done && (
        <div className="mt-4 space-y-2">
          <textarea
            className="input"
            rows={2}
            placeholder="Optional notes about this work..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
          <AttachmentUploader value={attachment} onChange={setAttachment} label="Attach proof (image / PDF / video)" />
          <button
            className="btn-primary"
            disabled={pending}
            onClick={() =>
              startTransition(async () => {
                await markStageDone(task.id, notes, attachment);
                setDone(true);
              })
            }
          >
            {pending ? "Submitting..." : "Mark as Done"}
          </button>
        </div>
      )}

      {(task.status === "pending_review" || done) && (
        <p className="mt-3 text-sm text-brand-dark">Waiting for Admin review.</p>
      )}
    </div>
  );
}
