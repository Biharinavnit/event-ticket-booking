import { useCallback, useEffect, useMemo, useState } from "react";
import { AUTH_EVENTS } from "../constants/storage";
import { loginUser, registerUser } from "../services/authService";
import {
  clearStoredAuth,
  getStoredAuth,
  setStoredAuth,
} from "../utils/storage";
import { AuthContext } from "./auth-context";

/**
 * Provides authentication state and actions across the SPA.
 * Restores persisted credentials on boot and listens for 401 expiry events.
 */
export function AuthProvider({ children }) {
  const [authState, setAuthState] = useState(() => getStoredAuth());

  const logout = useCallback(() => {
    clearStoredAuth();
    setAuthState({ token: null, user: null });
  }, []);

  useEffect(() => {
    const handleUnauthorized = () => {
      logout();
    };

    window.addEventListener(AUTH_EVENTS.UNAUTHORIZED, handleUnauthorized);
    return () => {
      window.removeEventListener(AUTH_EVENTS.UNAUTHORIZED, handleUnauthorized);
    };
  }, [logout]);

  const login = useCallback(async (credentials) => {
    const data = await loginUser(credentials);
    setStoredAuth(data.token, data.user);
    setAuthState({ token: data.token, user: data.user });
    return data;
  }, []);

  const register = useCallback(async (payload) => {
    return registerUser(payload);
  }, []);

  const value = useMemo(() => {
    const { token, user } = authState;
    const isAuthenticated = Boolean(token && user);
    const isAdmin = isAuthenticated && user?.role === "admin";

    return {
      user,
      token,
      isAuthenticated,
      isAdmin,
      login,
      register,
      logout,
    };
  }, [authState, login, register, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
