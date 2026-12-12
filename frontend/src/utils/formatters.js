const currencyFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const dateTimeFormatter = new Intl.DateTimeFormat("en-IN", {
  dateStyle: "medium",
  timeStyle: "short",
});

/**
 * Formats a numeric or string monetary amount safely.
 *
 * @param {number | string} amount
 * @returns {string}
 */
export function formatCurrency(amount) {
  const numeric = Number(amount);
  if (!Number.isFinite(numeric)) {
    return currencyFormatter.format(0);
  }
  return currencyFormatter.format(numeric);
}

/**
 * Formats an ISO timestamp for UI display.
 *
 * @param {string | Date} value
 * @returns {string}
 */
export function formatDateTime(value) {
  if (!value) return "TBD";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Invalid date";
  return dateTimeFormatter.format(date);
}

/**
 * Converts an ISO timestamp into a local `YYYY-MM-DDTHH:mm` value
 * suitable for `<input type="datetime-local" />`.
 *
 * @param {string | Date} value
 * @returns {string}
 */
export function toDateTimeLocalValue(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  const pad = (n) => String(n).padStart(2, "0");
  const year = date.getFullYear();
  const month = pad(date.getMonth() + 1);
  const day = pad(date.getDate());
  const hours = pad(date.getHours());
  const minutes = pad(date.getMinutes());
  return `${year}-${month}-${day}T${hours}:${minutes}`;
}
