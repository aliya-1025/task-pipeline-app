export default function ReviewBanner({ count }: { count: number }) {
  if (count === 0) {
    return (
      <div className="banner bg-approve-light border-approve/20">
        <div className="flex items-center gap-3">
          <span className="text-xl">✅</span>
          <p className="text-sm font-medium text-approve">All caught up — nothing waiting for your review.</p>
        </div>
      </div>
    );
  }
  return (
    <div className="banner bg-brand-light border-brand/30">
      <div className="flex items-center gap-3">
        <span className="text-xl">🔔</span>
        <p className="text-sm font-semibold text-ink">
          {count} {count === 1 ? "task is" : "tasks are"} waiting for your review
        </p>
      </div>
      <a href="#review-queue" className="btn-primary text-sm">
        Review now
      </a>
    </div>
  );
}
