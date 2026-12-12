import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  CalendarDays,
  LogOut,
  Menu,
  ShieldCheck,
  Ticket,
  User as UserIcon,
  X,
} from "lucide-react";
import { ROUTES } from "../../constants/routes";
import { useAuth } from "../../hooks/useAuth";
import { Button } from "../common";

const navLinkBaseClass =
  "inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-medium transition";

function getNavLinkClass({ isActive }) {
  return `${navLinkBaseClass} ${
    isActive
      ? "bg-indigo-50 text-indigo-700"
      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
  }`;
}

/**
 * Responsive application navigation bar with role-aware links and auth actions.
 */
export function Navbar() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const closeMobileMenu = () => setMobileMenuOpen(false);

  const handleLogout = () => {
    logout();
    closeMobileMenu();
    navigate(ROUTES.LOGIN, { replace: true });
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand */}
        <Link
          to={ROUTES.EVENTS}
          onClick={closeMobileMenu}
          className="flex items-center gap-2.5 text-slate-900 transition hover:opacity-90"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
            <Ticket className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="text-lg font-bold tracking-tight">
            Event<span className="text-indigo-600">Pulse</span>
          </span>
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden items-center gap-1 md:flex" aria-label="Main navigation">
          <NavLink to={ROUTES.EVENTS} className={getNavLinkClass}>
            <CalendarDays className="h-4 w-4" aria-hidden="true" />
            Events
          </NavLink>

          {isAuthenticated && (
            <NavLink to={ROUTES.MY_BOOKINGS} className={getNavLinkClass}>
              <Ticket className="h-4 w-4" aria-hidden="true" />
              My Bookings
            </NavLink>
          )}

          {isAdmin && (
            <NavLink to={ROUTES.ADMIN_EVENTS} className={getNavLinkClass}>
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              Admin Panel
            </NavLink>
          )}
        </nav>

        {/* Desktop Auth Actions */}
        <div className="hidden items-center gap-3 md:flex">
          {isAuthenticated ? (
            <>
              <div className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-700">
                  {user?.name?.charAt(0)?.toUpperCase() || (
                    <UserIcon className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                </span>
                <div className="text-left leading-tight">
                  <p className="max-w-36 truncate text-xs font-semibold text-slate-900">
                    {user?.name}
                  </p>
                  <p className="text-[11px] font-medium capitalize text-slate-500">
                    {user?.role}
                  </p>
                </div>
              </div>

              <Button
                variant="secondary"
                size="sm"
                onClick={handleLogout}
                aria-label="Log out"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                Logout
              </Button>
            </>
          ) : (
            <>
              <Link
                to={ROUTES.LOGIN}
                className="rounded-xl px-3.5 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 hover:text-slate-900"
              >
                Sign in
              </Link>
              <Link
                to={ROUTES.REGISTER}
                className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
              >
                Create account
              </Link>
            </>
          )}
        </div>

        {/* Mobile Menu Button */}
        <button
          type="button"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          aria-expanded={mobileMenuOpen}
          aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
          className="inline-flex items-center justify-center rounded-xl p-2 text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 md:hidden"
        >
          {mobileMenuOpen ? (
            <X className="h-6 w-6" aria-hidden="true" />
          ) : (
            <Menu className="h-6 w-6" aria-hidden="true" />
          )}
        </button>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-4 md:hidden">
          <nav className="flex flex-col gap-1" aria-label="Mobile navigation">
            <NavLink
              to={ROUTES.EVENTS}
              onClick={closeMobileMenu}
              className={getNavLinkClass}
            >
              <CalendarDays className="h-4 w-4" aria-hidden="true" />
              Events
            </NavLink>

            {isAuthenticated && (
              <NavLink
                to={ROUTES.MY_BOOKINGS}
                onClick={closeMobileMenu}
                className={getNavLinkClass}
              >
                <Ticket className="h-4 w-4" aria-hidden="true" />
                My Bookings
              </NavLink>
            )}

            {isAdmin && (
              <NavLink
                to={ROUTES.ADMIN_EVENTS}
                onClick={closeMobileMenu}
                className={getNavLinkClass}
              >
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                Admin Panel
              </NavLink>
            )}
          </nav>

          <div className="mt-4 border-t border-slate-200 pt-4">
            {isAuthenticated ? (
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-900">
                    {user?.name}
                  </p>
                  <p className="truncate text-xs text-slate-500">
                    {user?.email} · <span className="capitalize">{user?.role}</span>
                  </p>
                </div>
                <Button variant="secondary" size="sm" onClick={handleLogout}>
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  Logout
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2.5">
                <Link
                  to={ROUTES.LOGIN}
                  onClick={closeMobileMenu}
                  className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  Sign in
                </Link>
                <Link
                  to={ROUTES.REGISTER}
                  onClick={closeMobileMenu}
                  className="inline-flex items-center justify-center rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
                >
                  Create account
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
