"use client";

import { useState, useTransition } from "react";
import { approveStage, rejectStage } from "@/lib/actions/admin";
import AttachmentPreview from "@/components/AttachmentPreview";
import Avatar from "@/components/Avatar";

function one<T>(v: T | T[]): T {
  return Array.isArray(v) ? v[0] : v;
}

export default function ReviewItem({ item }: { item: any }) {
  const [pending, startTransition] = useTransition();
  const [rejecting, setRejecting] = useState(false);
  const [comment, setComment] = useState("");
  const [handled, setHandled] = useState(false);

  const project = one(item.projects);
  const stage = one(item.stages);
  const assignee = one(item.assignee_profile);

  if (handled) return null;

  return (
    <div className="card">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <Avatar name={assignee?.full_name || "?"} />
          <div>
            <h3 className="font-semibold text-ink">{project.title}</h3>
            <p className="text-sm text-slate-500">
              Stage: {stage.name} · Submitted by {assignee?.full_name || "—"}
            </p>
          </div>
        </div>
        <span className="status-pill status-pending_review">pending review</span>
      </div>

      {item.notes && <p className="text-sm text-slate-600 mt-3">Notes: {item.notes}</p>}
      <AttachmentPreview url={item.attachment_url} type={item.attachment_type} name={item.attachment_name} label="Submitted proof" />
      {item.admin_attachment_url && (
        <AttachmentPreview
          url={item.admin_attachment_url}
          type={item.admin_attachment_type}
          name={item.admin_attachment_name}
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
                await approveStage(item.id);
                setHandled(true);
              })
            }
          >
            Approve → Next Stage
          </button>
          <button className="btn-danger" onClick={() => setRejecting(true)}>
            Reject / Rework
          </button>
        </div>
      ) : (
        <div className="mt-4 space-y-2">
          <textarea
            className="input"
            rows={2}
            placeholder="Reason for rework..."
            value={comment}
            onChange={(e) => setComment(e.target.value)}
          />
          <div className="flex gap-2">
            <button
              className="btn-danger"
              disabled={pending || !comment.trim()}
              onClick={() =>
                startTransition(async () => {
                  await rejectStage(item.id, comment);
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
