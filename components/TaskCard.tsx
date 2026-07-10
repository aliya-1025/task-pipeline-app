"use client";

import { useState, useTransition } from "react";
import { markStageDone } from "@/lib/actions/tasks";

type Task = {
  id: string;
  status: string;
  notes: string | null;
  review_comment: string | null;
  stages: { name: string } | { name: string }[];
  projects: { title: string } | { title: string }[];
};

function one<T>(v: T | T[]): T {
  return Array.isArray(v) ? v[0] : v;
}

export default function TaskCard({ task }: { task: Task }) {
  const [notes, setNotes] = useState("");
  const [pending, startTransition] = useTransition();
  const [done, setDone] = useState(false);

  const stage = one(task.stages);
  const project = one(task.projects);
  const canAct = task.status === "pending" || task.status === "in_progress" || task.status === "needs_rework";

  return (
    <div className="card">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-semibold text-gray-900">{project.title}</h3>
          <p className="text-sm text-gray-500">Stage: {stage.name}</p>
        </div>
        <span className={`status-pill status-${task.status}`}>{task.status.replace("_", " ")}</span>
      </div>

      {task.status === "needs_rework" && task.review_comment && (
        <div className="mt-3 text-sm bg-red-50 border border-red-200 text-red-700 rounded-lg px-3 py-2">
          <strong>Rework requested:</strong> {task.review_comment}
        </div>
      )}

      {canAct && !done && (
        <div className="mt-4 space-y-2">
          <textarea
            className="input"
            rows={2}
            placeholder="Optional notes about this work..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
          <button
            className="btn-primary"
            disabled={pending}
            onClick={() =>
              startTransition(async () => {
                await markStageDone(task.id, notes);
                setDone(true);
              })
            }
          >
            {pending ? "Submitting..." : "Mark as Done"}
          </button>
        </div>
      )}

      {(task.status === "pending_review" || done) && (
        <p className="mt-3 text-sm text-amber-700">Waiting for Admin review.</p>
      )}
    </div>
  );
}
