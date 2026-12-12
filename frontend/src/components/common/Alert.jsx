import { AlertCircle, CheckCircle2, Info, AlertTriangle, X } from "lucide-react";

const VARIANT_STYLES = {
  error: {
    container: "border-rose-200 bg-rose-50 text-rose-800",
    icon: AlertCircle,
    iconColor: "text-rose-500",
  },
  success: {
    container: "border-emerald-200 bg-emerald-50 text-emerald-800",
    icon: CheckCircle2,
    iconColor: "text-emerald-500",
  },
  warning: {
    container: "border-amber-200 bg-amber-50 text-amber-800",
    icon: AlertTriangle,
    iconColor: "text-amber-500",
  },
  info: {
    container: "border-sky-200 bg-sky-50 text-sky-800",
    icon: Info,
    iconColor: "text-sky-500",
  },
};

/**
 * Dismissible status banner for form errors, confirmations, and notifications.
 */
export function Alert({
  variant = "info",
  title,
  message,
  onDismiss,
  className = "",
}) {
  if (!message && !title) return null;

  const config = VARIANT_STYLES[variant] || VARIANT_STYLES.info;
  const Icon = config.icon;

  return (
    <div
      role="alert"
      className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-sm ${config.container} ${className}`}
    >
      <Icon
        className={`mt-0.5 h-5 w-5 shrink-0 ${config.iconColor}`}
        aria-hidden="true"
      />
      <div className="min-w-0 flex-1">
        {title && <p className="font-semibold">{title}</p>}
        {message && <p className={title ? "mt-0.5 opacity-90" : "font-medium"}>{message}</p>}
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className="rounded-lg p-1 opacity-70 transition hover:bg-black/5 hover:opacity-100"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
