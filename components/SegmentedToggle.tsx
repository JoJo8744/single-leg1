"use client";

// A two-button switch, e.g. [ Call | Put ]. The selected button is filled with the accent color.
//
// <T extends string> is a TypeScript "generic": T is filled in by whoever uses the toggle.
// For Call/Put, T becomes "call" | "put", so onChange hands back exactly that type
// and setType accepts it with no conversion.

export default function SegmentedToggle<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (newValue: T) => void;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <span className="text-sm font-medium text-neutral-300">{label}</span>
      {/* The dark "track"; the buttons sit inside it. */}
      <div className="flex gap-1 rounded-lg bg-neutral-800 p-1">
        {options.map((option) => {
          const selected = option.value === value;
          return (
            <button
              key={option.value}
              type="button" // a plain button, not a form "submit"
              aria-pressed={selected} // tells screen readers which one is on
              onClick={() => onChange(option.value)}
              className={
                // min-h-11 = 44px: the minimum comfortable tap height on a phone.
                "min-h-11 flex-1 rounded-md px-3 text-sm transition-colors " +
                "focus-visible:outline-2 focus-visible:outline-sky-400 " +
                (selected
                  ? "bg-sky-500 font-semibold text-neutral-950"
                  : "text-neutral-300 hover:bg-neutral-700")
              }
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
