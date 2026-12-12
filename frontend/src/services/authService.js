import api from "./api";

/**
 * Registers a new user account.
 *
 * @param {{ name: string, email: string, password: string }} payload
 * @returns {Promise<{ message: string, user: object }>}
 */
export async function registerUser({ name, email, password }) {
  const { data } = await api.post("/auth/register", {
    name: name.trim(),
    email: email.trim().toLowerCase(),
    password,
  });
  return data;
}

/**
 * Authenticates an existing user and returns a JWT and user profile.
 *
 * @param {{ email: string, password: string }} payload
 * @returns {Promise<{ message: string, token: string, user: object }>}
 */
export async function loginUser({ email, password }) {
  const { data } = await api.post("/auth/login", {
    email: email.trim().toLowerCase(),
    password,
  });
  return data;
}
