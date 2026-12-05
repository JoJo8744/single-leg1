"use client";

// A two-button switch, e.g. [ Call | Put ]. The selected button is filled.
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
    <div className="flex flex-col gap-1">
      <span className="text-sm font-medium">{label}</span>
      <div className="flex">
        {options.map((option, i) => {
          const selected = option.value === value;
          return (
            <button
              key={option.value}
              type="button" // a plain button, not a form "submit"
              aria-pressed={selected} // tells screen readers which one is on
              onClick={() => onChange(option.value)}
              className={
                "flex-1 border border-gray-900 px-3 py-2 " +
                (i === 0 ? "rounded-l " : "rounded-r ") +
                (selected ? "bg-gray-900 text-white" : "bg-white text-gray-900")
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
