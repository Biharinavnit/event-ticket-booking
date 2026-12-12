import { Link } from "react-router-dom";
import { Ticket } from "lucide-react";
import { ROUTES } from "../../constants/routes";

/**
 * Shared centered card shell for authentication pages (Login / Register).
 */
export function AuthCardLayout({ title, subtitle, footer, children }) {
  return (
    <div className="mx-auto flex w-full max-w-md flex-col justify-center py-6 sm:py-12">
      <div className="mb-8 text-center">
        <Link
          to={ROUTES.EVENTS}
          className="mx-auto mb-4 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-md shadow-indigo-600/20"
        >
          <Ticket className="h-6 w-6" aria-hidden="true" />
        </Link>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-2 text-sm text-slate-600">{subtitle}</p>
        )}
      </div>

      <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm sm:p-8">
        {children}
      </div>

      {footer && <div className="mt-6 text-center text-sm text-slate-600">{footer}</div>}
    </div>
  );
}
