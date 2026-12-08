// One result box: a small label, the value in large text, an optional hint line,
// and an optional note (e.g. "At expiry").
// No "use client" needed: it has no state or event handlers, it just displays props.

export default function ResultCard({
  label,
  value,
  hint,
  note,
}: {
  label: string;
  value: string; // already formatted, e.g. "3.59" or "—"
  hint?: string; // the ? makes it optional
  note?: string;
}) {
  return (
    // min-w-0: lets the card shrink inside the grid instead of pushing the page wider.
    <div className="min-w-0 rounded-xl border border-neutral-800 bg-neutral-900 p-4">
      <p className="text-sm break-words text-neutral-400">{label}</p>
      {/* truncate = last resort: cut with "…" if it still doesn't fit. title shows the full value on hover. */}
      <p className="truncate text-xl font-semibold text-neutral-50 sm:text-2xl" title={value}>
        {value}
      </p>
      {hint && <p className="mt-1 text-xs break-words text-neutral-500">{hint}</p>}
      {note && <p className="mt-1 text-xs font-medium text-sky-400">{note}</p>}
    </div>
  );
}
