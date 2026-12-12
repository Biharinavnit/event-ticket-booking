import { Navigate, Route, Routes } from "react-router-dom";
import { AdminRoute, GuestRoute, ProtectedRoute } from "./components/auth";
import { Layout } from "./components/layout";
import { ROUTES } from "./constants/routes";
import { Events } from "./pages/Events";
import { Login } from "./pages/Login";
import { MyBookings } from "./pages/MyBookings";
import { NotFound } from "./pages/NotFound";
import { Register } from "./pages/Register";
import { AdminEvents } from "./pages/admin/AdminEvents";

export function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route
          path={ROUTES.HOME}
          element={<Navigate to={ROUTES.EVENTS} replace />}
        />

        {/* Public browsing */}
        <Route path={ROUTES.EVENTS} element={<Events />} />

        {/* Guest-only auth routes */}
        <Route element={<GuestRoute />}>
          <Route path={ROUTES.LOGIN} element={<Login />} />
          <Route path={ROUTES.REGISTER} element={<Register />} />
        </Route>

        {/* Authenticated user routes */}
        <Route element={<ProtectedRoute />}>
          <Route path={ROUTES.MY_BOOKINGS} element={<MyBookings />} />
        </Route>

        {/* Admin-only routes */}
        <Route element={<AdminRoute />}>
          <Route path={ROUTES.ADMIN_EVENTS} element={<AdminEvents />} />
        </Route>

        {/* Fallback */}
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}

export default App;
