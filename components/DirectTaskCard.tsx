"use client";

import { useState, useTransition } from "react";
import { markDirectTaskDone } from "@/lib/actions/tasks";
import AttachmentUploader, { Attachment } from "@/components/AttachmentUploader";
import AttachmentPreview from "@/components/AttachmentPreview";

export default function DirectTaskCard({ task }: { task: any }) {
  const [notes, setNotes] = useState("");
  const [attachment, setAttachment] = useState<Attachment>(null);
  const [pending, startTransition] = useTransition();
  const [done, setDone] = useState(false);

  const canAct = task.status === "assigned" || task.status === "needs_rework";

  return (
    <div className="card">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-semibold text-ink">{task.title}</h3>
          <p className="text-sm text-slate-500">Direct task</p>
          {task.description && <p className="text-sm text-slate-600 mt-1">{task.description}</p>}
        </div>
        <span className={`status-pill status-${task.status}`}>{task.status.replace("_", " ")}</span>
      </div>

      {task.status === "needs_rework" && task.review_comment && (
        <div className="mt-3 text-sm bg-reject-light border border-reject/20 text-reject rounded-lg px-3 py-2">
          <strong>Rework requested:</strong> {task.review_comment}
        </div>
      )}

      <AttachmentPreview
        url={task.admin_attachment_url}
        type={task.admin_attachment_type}
        name={task.admin_attachment_name}
        label="Reference file from Admin"
      />

      {canAct && !done && (
        <div className="mt-4 space-y-2">
          <textarea className="input" rows={2} placeholder="Optional notes..." value={notes} onChange={(e) => setNotes(e.target.value)} />
          <AttachmentUploader value={attachment} onChange={setAttachment} label="Attach proof (image / PDF / video)" />
          <button
            className="btn-primary"
            disabled={pending}
            onClick={() =>
              startTransition(async () => {
                await markDirectTaskDone(task.id, notes, attachment);
                setDone(true);
              })
            }
          >
            {pending ? "Submitting..." : "Mark as Done"}
          </button>
        </div>
      )}

      {(task.status === "pending_review" || done) && <p className="mt-3 text-sm text-brand-dark">Waiting for Admin review.</p>}
    </div>
  );
}
