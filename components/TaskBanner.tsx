export default function TaskBanner({ newCount, reworkCount }: { newCount: number; reworkCount: number }) {
  if (newCount === 0 && reworkCount === 0) {
    return (
      <div className="banner bg-approve-light border-approve/20">
        <div className="flex items-center gap-3">
          <span className="text-xl">✅</span>
          <p className="text-sm font-medium text-approve">You're all caught up — no pending tasks right now.</p>
        </div>
      </div>
    );
  }
  return (
    <div className="banner bg-brand-light border-brand/30">
      <div className="flex items-center gap-3">
        <span className="text-xl">🔔</span>
        <p className="text-sm font-semibold text-ink">
          {reworkCount > 0 && `${reworkCount} task${reworkCount > 1 ? "s" : ""} need rework`}
          {reworkCount > 0 && newCount > 0 && " · "}
          {newCount > 0 && `${newCount} new task${newCount > 1 ? "s" : ""} assigned to you`}
        </p>
      </div>
    </div>
  );
}
