const AppError = require("./AppError");
const {
  parseNumericId,
  parsePositiveInteger,
} = require("./commonValidators");

const MAX_CODE_LENGTH = 50;
const MAX_TITLE_LENGTH = 150;
const MAX_VENUE_LENGTH = 255;
const MAX_CATEGORY_LENGTH = 50;

function parseEventId(id) {
  return parseNumericId(id, "event ID");
}

function normalizeCategory(category) {
  if (category === undefined) {
    return "other";
  }
  if (
    typeof category !== "string" ||
    !category.trim() ||
    category.trim().length > MAX_CATEGORY_LENGTH
  ) {
    throw new AppError(
      `Category must be a non-empty string up to ${MAX_CATEGORY_LENGTH} characters`,
      400
    );
  }
  return category.trim().toLowerCase();
}

function parsePriceAndSeats(ticket_price, total_seats) {
  if (
    ticket_price === null ||
    ticket_price === undefined ||
    (typeof ticket_price !== "number" && typeof ticket_price !== "string") ||
    (typeof ticket_price === "string" && !ticket_price.trim()) ||
    !Number.isFinite(Number(ticket_price)) ||
    Number(ticket_price) < 0
  ) {
    throw new AppError("Ticket price must be a non-negative number", 400);
  }

  const seats = parsePositiveInteger(
    total_seats,
    "Total seats must be a positive integer"
  );

  return { price: Number(ticket_price), seats };
}

function parseFutureDate(event_date) {
  const eventDate = new Date(event_date);
  if (
    typeof event_date !== "string" ||
    !event_date.trim() ||
    Number.isNaN(eventDate.getTime()) ||
    eventDate <= new Date()
  ) {
    throw new AppError("Event date must be in the future", 400);
  }
  return eventDate;
}

function validateCreateEventPayload(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new AppError("All required event fields must be provided", 400);
  }

  const {
    event_code,
    title,
    description,
    venue,
    category,
    event_date,
    ticket_price,
    total_seats,
  } = body;

  if (
    typeof event_code !== "string" ||
    !event_code.trim() ||
    event_code.trim().length > MAX_CODE_LENGTH ||
    typeof title !== "string" ||
    !title.trim() ||
    title.trim().length > MAX_TITLE_LENGTH ||
    typeof venue !== "string" ||
    !venue.trim() ||
    venue.trim().length > MAX_VENUE_LENGTH ||
    !event_date ||
    ticket_price === undefined ||
    total_seats === undefined
  ) {
    throw new AppError("All required event fields must be provided", 400);
  }

  if (
    description !== undefined &&
    description !== null &&
    typeof description !== "string"
  ) {
    throw new AppError("Invalid event description", 400);
  }

  const { price, seats } = parsePriceAndSeats(ticket_price, total_seats);
  const eventDate = parseFutureDate(event_date);
  const normalizedCategory = normalizeCategory(category);

  return {
    event_code: event_code.trim(),
    title: title.trim(),
    description:
      description === undefined || description === null
        ? null
        : description.trim() || null,
    venue: venue.trim(),
    category: normalizedCategory,
    eventDate,
    price,
    seats,
  };
}

function validateUpdateEventPayload(body) {
  const requiredFields = [
    "event_code",
    "title",
    "description",
    "venue",
    "event_date",
    "ticket_price",
    "total_seats",
  ];

  if (
    !body ||
    typeof body !== "object" ||
    Array.isArray(body) ||
    !requiredFields.every((field) =>
      Object.prototype.hasOwnProperty.call(body, field)
    )
  ) {
    throw new AppError("All editable event fields must be provided", 400);
  }

  const {
    event_code,
    title,
    description,
    venue,
    category,
    event_date,
    ticket_price,
    total_seats,
  } = body;

  if (
    typeof event_code !== "string" ||
    !event_code.trim() ||
    event_code.trim().length > MAX_CODE_LENGTH ||
    typeof title !== "string" ||
    !title.trim() ||
    title.trim().length > MAX_TITLE_LENGTH ||
    (description !== null && typeof description !== "string") ||
    typeof venue !== "string" ||
    !venue.trim() ||
    venue.trim().length > MAX_VENUE_LENGTH
  ) {
    throw new AppError("Invalid event details", 400);
  }

  const { price, seats } = parsePriceAndSeats(ticket_price, total_seats);
  const eventDate = parseFutureDate(event_date);
  const normalizedCategory = normalizeCategory(category);

  return {
    event_code: event_code.trim(),
    title: title.trim(),
    description: description === null ? null : description.trim() || null,
    venue: venue.trim(),
    category: normalizedCategory,
    eventDate,
    price,
    seats,
  };
}

function validateEventSearchFilters(query = {}) {
  const { q, category, startDate, endDate, minPrice, maxPrice } = query;
  const filters = {};

  if (typeof q === "string" && q.trim()) {
    filters.q = q.trim();
  }

  if (typeof category === "string" && category.trim()) {
    filters.category = category.trim().toLowerCase();
  }

  if (startDate !== undefined && String(startDate).trim() !== "") {
    const parsedStart = new Date(String(startDate).trim());
    if (Number.isNaN(parsedStart.getTime())) {
      throw new AppError("Invalid startDate filter", 400);
    }
    filters.startDate = parsedStart;
  }

  if (endDate !== undefined && String(endDate).trim() !== "") {
    const rawEnd = String(endDate).trim();
    const isDateOnly = /^\d{4}-\d{2}-\d{2}$/.test(rawEnd);
    const parsedEnd = new Date(
      isDateOnly ? `${rawEnd}T23:59:59.999Z` : rawEnd
    );
    if (Number.isNaN(parsedEnd.getTime())) {
      throw new AppError("Invalid endDate filter", 400);
    }
    filters.endDate = parsedEnd;
  }

  if (
    filters.startDate &&
    filters.endDate &&
    filters.startDate > filters.endDate
  ) {
    throw new AppError("startDate cannot be after endDate", 400);
  }

  if (minPrice !== undefined && String(minPrice).trim() !== "") {
    const parsedMin = Number(String(minPrice).trim());
    if (!Number.isFinite(parsedMin) || parsedMin < 0) {
      throw new AppError("minPrice must be a non-negative number", 400);
    }
    filters.minPrice = parsedMin;
  }

  if (maxPrice !== undefined && String(maxPrice).trim() !== "") {
    const parsedMax = Number(String(maxPrice).trim());
    if (!Number.isFinite(parsedMax) || parsedMax < 0) {
      throw new AppError("maxPrice must be a non-negative number", 400);
    }
    filters.maxPrice = parsedMax;
  }

  if (
    filters.minPrice !== undefined &&
    filters.maxPrice !== undefined &&
    filters.minPrice > filters.maxPrice
  ) {
    throw new AppError("minPrice cannot be greater than maxPrice", 400);
  }

  return filters;
}

function validateAddSeatsPayload(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new AppError("Seats count is required", 400);
  }

  return parsePositiveInteger(
    body.seats,
    "Seats must be a positive integer"
  );
}

module.exports = {
  parseEventId,
  validateAddSeatsPayload,
  validateCreateEventPayload,
  validateEventSearchFilters,
  validateUpdateEventPayload,
};
