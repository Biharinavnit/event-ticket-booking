const AppError = require("./AppError");
const {
  parseNumericId,
  parsePositiveInteger,
} = require("./commonValidators");

function parseBookingId(id) {
  return parseNumericId(id, "booking ID");
}

function validateBookTicketsPayload(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new AppError("Ticket count is required", 400);
  }

  return parsePositiveInteger(
    body.tickets,
    "Tickets must be a whole number of at least 1"
  );
}

module.exports = {
  parseBookingId,
  validateBookTicketsPayload,
};
