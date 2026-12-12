const rawApiBaseUrl =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:5005/api";

export const ENV = Object.freeze({
  API_BASE_URL: rawApiBaseUrl.replace(/\/+$/, ""),
});
