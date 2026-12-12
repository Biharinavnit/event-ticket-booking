import { Ticket } from "lucide-react";

const CURRENT_YEAR = new Date().getFullYear();

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 py-6 text-xs text-slate-500 sm:flex-row sm:px-6 lg:px-8">
        <div className="flex items-center gap-2 font-medium text-slate-600">
          <Ticket className="h-4 w-4 text-indigo-600" aria-hidden="true" />
          <span>EventPulse Ticket Booking System</span>
        </div>
        <p>© {CURRENT_YEAR} EventPulse. All rights reserved.</p>
      </div>
    </footer>
  );
}
