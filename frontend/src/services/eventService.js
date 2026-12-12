import api from "./api";

function buildCleanParams(filters = {}) {
  const params = {};
  const keys = ["q", "category", "startDate", "endDate", "minPrice", "maxPrice"];

  for (const key of keys) {
    const raw = filters[key];
    if (raw !== undefined && raw !== null) {
      const trimmed = String(raw).trim();
      if (trimmed !== "") {
        params[key] = trimmed;
      }
    }
  }

  return params;
}

function normalizeEventPayload(payload) {
  return {
    event_code: payload.event_code.trim(),
    title: payload.title.trim(),
    description: payload.description?.trim() || null,
    venue: payload.venue.trim(),
    category: payload.category?.trim() || "other",
    event_date: new Date(payload.event_date).toISOString(),
    ticket_price: Number(payload.ticket_price),
    total_seats: Number(payload.total_seats),
  };
}

/**
 * Fetches upcoming events from GET /api/events.
 */
export async function getUpcomingEvents({ signal } = {}) {
  const { data } = await api.get("/events", { signal });
  return data?.events ?? data?.data ?? [];
}

/**
 * Searches/filters upcoming events via GET /api/events/search, or falls back
 * to GET /api/events when all filters are empty.
 */
export async function searchEvents(filters = {}, { signal } = {}) {
  const params = buildCleanParams(filters);
  if (Object.keys(params).length === 0) {
    return getUpcomingEvents({ signal });
  }

  const { data } = await api.get("/events/search", { params, signal });
  return data?.events ?? data?.data ?? [];
}

/**
 * Creates a new event (Admin only).
 */
export async function createEvent(payload) {
  const { data } = await api.post("/events", normalizeEventPayload(payload));
  return data?.event ?? data?.data ?? data;
}

/**
 * Updates an existing event (Admin only).
 */
export async function updateEvent(eventId, payload) {
  const { data } = await api.put(
    `/events/${eventId}`,
    normalizeEventPayload(payload)
  );
  return data?.event ?? data?.data ?? data;
}

/**
 * Deletes an event by ID (Admin only).
 */
export async function deleteEvent(eventId) {
  const { data } = await api.delete(`/events/${eventId}`);
  return data;
}

/**
 * Adds seats to an existing event (Admin only).
 */
export async function addEventSeats(eventId, seats) {
  const { data } = await api.post(`/events/${eventId}/add-seats`, {
    seats: Number(seats),
  });
  return data?.event ?? data?.data ?? data;
}
