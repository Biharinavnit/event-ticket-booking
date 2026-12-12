/**
 * Extracts a safe, user-friendly error message from an Axios or generic error.
 *
 * @param {unknown} error
 * @param {string} [fallback="Something went wrong. Please try again."]
 * @returns {string}
 */
export function extractApiErrorMessage(
  error,
  fallback = "Something went wrong. Please try again."
) {
  if (!error) return fallback;

  if (typeof error === "string") {
    return error.trim() || fallback;
  }

  const responseMessage = error?.response?.data?.message;
  if (typeof responseMessage === "string" && responseMessage.trim()) {
    return responseMessage.trim();
  }

  if (error?.code === "ECONNABORTED") {
    return "Request timed out. Please check your connection and try again.";
  }

  if (error?.request && !error?.response) {
    return "Unable to reach the server. Please verify the backend is running.";
  }

  if (typeof error?.message === "string" && error.message.trim()) {
    return error.message.trim();
  }

  return fallback;
}
