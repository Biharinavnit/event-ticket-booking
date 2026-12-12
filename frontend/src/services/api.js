import axios from "axios";
import { ENV } from "../config/env";
import { AUTH_EVENTS } from "../constants/storage";
import { clearStoredAuth, getStoredToken } from "../utils/storage";

const AUTH_PUBLIC_PATHS = ["/auth/login", "/auth/register"];

const api = axios.create({
  baseURL: ENV.API_BASE_URL,
  timeout: 15000,
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use(
  (config) => {
    const token = getStoredToken();
    if (token) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const requestUrl = error?.config?.url || "";
    const isPublicAuthRequest = AUTH_PUBLIC_PATHS.some((path) =>
      requestUrl.includes(path)
    );

    // Clear stale token and notify AuthContext only when a protected session fails 401.
    if (status === 401 && !isPublicAuthRequest) {
      clearStoredAuth();
      window.dispatchEvent(new CustomEvent(AUTH_EVENTS.UNAUTHORIZED));
    }

    return Promise.reject(error);
  }
);

export default api;
