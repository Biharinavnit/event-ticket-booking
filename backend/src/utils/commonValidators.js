const AppError = require("./AppError");

function parseNumericId(id, label = "ID") {
  if (typeof id !== "string" || !/^\d+$/.test(id)) {
    throw new AppError(`Invalid ${label}`, 400);
  }
  return id;
}

function parsePositiveInteger(value, errorMessage) {
  const parsed = Number(value);
  if (
    value === null ||
    value === undefined ||
    (typeof value !== "number" && typeof value !== "string") ||
    (typeof value === "string" && !value.trim()) ||
    !Number.isInteger(parsed) ||
    parsed < 1
  ) {
    throw new AppError(errorMessage, 400);
  }
  return parsed;
}

module.exports = {
  parseNumericId,
  parsePositiveInteger,
};
