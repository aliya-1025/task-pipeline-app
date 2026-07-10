export default function AttachmentPreview({
  url,
  type,
  name,
  label,
}: {
  url: string | null;
  type: string | null;
  name: string | null;
  label?: string;
}) {
  if (!url) return null;

  return (
    <div className="mt-2">
      {label && <p className="text-xs font-medium text-slate-500 mb-1">{label}</p>}
      {type === "image" && (
        <a href={url} target="_blank" rel="noopener noreferrer">
          <img src={url} alt={name || "attachment"} className="max-h-56 rounded-lg border border-slate-200 object-cover" />
        </a>
      )}
      {type === "video" && (
        <video src={url} controls className="max-h-56 rounded-lg border border-slate-200" />
      )}
      {type === "pdf" && (
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 text-sm text-brand font-medium bg-brand-light rounded-lg px-3 py-2 hover:underline"
        >
          📄 {name || "View PDF"}
        </a>
      )}
      {!type && (
        <a href={url} target="_blank" rel="noopener noreferrer" className="text-sm text-brand underline">
          {name || "View attachment"}
        </a>
      )}
    </div>
  );
}
