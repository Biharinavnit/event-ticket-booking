const TONE_CLASSES = {
  indigo: "bg-indigo-50 text-indigo-700 ring-indigo-200",
  emerald: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  rose: "bg-rose-50 text-rose-700 ring-rose-200",
  amber: "bg-amber-50 text-amber-700 ring-amber-200",
  slate: "bg-slate-100 text-slate-700 ring-slate-200",
};

/**
 * Compact status or category pill badge.
 */
export function Badge({ tone = "slate", className = "", children }) {
  const toneClass = TONE_CLASSES[tone] || TONE_CLASSES.slate;
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${toneClass} ${className}`}
    >
      {children}
    </span>
  );
}
