import { Loader2 } from "lucide-react";

const SIZE_CLASSES = {
  sm: "h-4 w-4",
  md: "h-6 w-6",
  lg: "h-10 w-10",
};

/**
 * Accessible loading indicator for inline and full-section states.
 */
export function Spinner({ size = "md", label = "Loading...", className = "" }) {
  const iconClass = SIZE_CLASSES[size] || SIZE_CLASSES.md;

  return (
    <span
      role="status"
      aria-live="polite"
      className={`inline-flex items-center gap-2 text-indigo-600 ${className}`}
    >
      <Loader2 className={`animate-spin ${iconClass}`} aria-hidden="true" />
      <span className="sr-only">{label}</span>
    </span>
  );
}
