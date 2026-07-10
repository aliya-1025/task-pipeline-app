"use client";

import { useState, useTransition } from "react";
import { approveDirectTask, rejectDirectTask } from "@/lib/actions/admin";
import AttachmentPreview from "@/components/AttachmentPreview";
import Avatar from "@/components/Avatar";

export default function DirectReviewItem({ task, assigneeName }: { task: any; assigneeName: string }) {
  const [pending, startTransition] = useTransition();
  const [rejecting, setRejecting] = useState(false);
  const [comment, setComment] = useState("");
  const [handled, setHandled] = useState(false);

  if (handled) return null;

  return (
    <div className="card">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <Avatar name={assigneeName} />
          <div>
            <h3 className="font-semibold text-ink">{task.title}</h3>
            <p className="text-sm text-slate-500">Direct task · Submitted by {assigneeName}</p>
          </div>
        </div>
        <span className="status-pill status-pending_review">pending review</span>
      </div>

      {task.submission_notes && <p className="text-sm text-slate-600 mt-3">Notes: {task.submission_notes}</p>}
      <AttachmentPreview
        url={task.submission_attachment_url}
        type={task.submission_attachment_type}
        name={task.submission_attachment_name}
        label="Submitted proof"
      />
      {task.admin_attachment_url && (
        <AttachmentPreview
          url={task.admin_attachment_url}
          type={task.admin_attachment_type}
          name={task.admin_attachment_name}
          label="Reference file you attached"
        />
      )}

      {!rejecting ? (
        <div className="mt-4 flex gap-2">
          <button
            className="btn-approve"
            disabled={pending}
            onClick={() =>
              startTransition(async () => {
                await approveDirectTask(task.id);
                setHandled(true);
              })
            }
          >
            Approve
          </button>
          <button className="btn-danger" onClick={() => setRejecting(true)}>
            Reject / Rework
          </button>
        </div>
      ) : (
        <div className="mt-4 space-y-2">
          <textarea className="input" rows={2} placeholder="Reason for rework..." value={comment} onChange={(e) => setComment(e.target.value)} />
          <div className="flex gap-2">
            <button
              className="btn-danger"
              disabled={pending || !comment.trim()}
              onClick={() =>
                startTransition(async () => {
                  await rejectDirectTask(task.id, comment);
                  setHandled(true);
                })
              }
            >
              Send Back for Rework
            </button>
            <button className="btn-secondary" onClick={() => setRejecting(false)}>
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
