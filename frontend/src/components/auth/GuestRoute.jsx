import { Navigate, Outlet, useLocation } from "react-router-dom";
import { ROUTES } from "../../constants/routes";
import { useAuth } from "../../hooks/useAuth";

/**
 * Prevents authenticated users from re-visiting login or registration pages.
 */
export function GuestRoute() {
  const { isAuthenticated } = useAuth();
  const location = useLocation();
  const redirectTarget = location.state?.from?.pathname || ROUTES.EVENTS;

  if (isAuthenticated) {
    return <Navigate to={redirectTarget} replace />;
  }

  return <Outlet />;
}
