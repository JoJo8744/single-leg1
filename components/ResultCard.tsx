// One result box: a small label, the value in large text, and an optional hint line.
// No "use client" needed: it has no state or event handlers, it just displays props.

export default function ResultCard({
  label,
  value,
  hint,
}: {
  label: string;
  value: string; // already formatted, e.g. "3.59" or "—"
  hint?: string; // the ? makes it optional
}) {
  return (
    <div className="rounded border border-gray-300 p-4">
      <p className="text-sm text-gray-500">{label}</p>
      <p className="text-2xl font-semibold">{value}</p>
      {hint && <p className="text-xs text-gray-500">{hint}</p>}
    </div>
  );
}
