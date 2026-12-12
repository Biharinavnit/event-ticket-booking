import { STORAGE_KEYS } from "../constants/storage";
import { isTokenExpired } from "./jwt";

/**
 * Reads persisted auth credentials from localStorage, clearing stale or
 * malformed entries automatically.
 *
 * @returns {{ token: string | null, user: object | null }}
 */
export function getStoredAuth() {
  try {
    const token = localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN);
    const rawUser = localStorage.getItem(STORAGE_KEYS.AUTH_USER);

    if (!token || !rawUser || isTokenExpired(token)) {
      clearStoredAuth();
      return { token: null, user: null };
    }

    const user = JSON.parse(rawUser);
    if (!user || typeof user !== "object" || !user.id || !user.email) {
      clearStoredAuth();
      return { token: null, user: null };
    }

    return { token, user };
  } catch {
    clearStoredAuth();
    return { token: null, user: null };
  }
}

/**
 * Reads only the persisted JWT token if present.
 *
 * @returns {string | null}
 */
export function getStoredToken() {
  try {
    return localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN);
  } catch {
    return null;
  }
}

/**
 * Persists token and user profile in localStorage.
 *
 * @param {string} token
 * @param {object} user
 */
export function setStoredAuth(token, user) {
  try {
    localStorage.setItem(STORAGE_KEYS.AUTH_TOKEN, token);
    localStorage.setItem(STORAGE_KEYS.AUTH_USER, JSON.stringify(user));
  } catch {
    // Storage may be unavailable in restricted browser modes; keep in-memory state working.
  }
}

/**
 * Removes persisted auth credentials from localStorage.
 */
export function clearStoredAuth() {
  try {
    localStorage.removeItem(STORAGE_KEYS.AUTH_TOKEN);
    localStorage.removeItem(STORAGE_KEYS.AUTH_USER);
  } catch {
    // Ignore storage cleanup errors in restricted environments.
  }
}
