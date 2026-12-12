import api from "./api";

/**
 * Books tickets for a specific event (Authenticated user).
 *
 * @param {number | string} eventId
 * @param {number} tickets
 */
export async function bookEventTickets(eventId, tickets) {
  const { data } = await api.post(`/events/${eventId}/book`, {
    tickets: Number(tickets),
  });
  return data;
}

/**
 * Retrieves the authenticated user's bookings.
 */
export async function getMyBookings({ signal } = {}) {
  const { data } = await api.get("/bookings/me", { signal });
  return data?.bookings ?? data?.data ?? [];
}

/**
 * Cancels an eligible booking owned by the authenticated user.
 *
 * @param {number | string} bookingId
 */
export async function cancelBooking(bookingId) {
  const { data } = await api.post(`/bookings/${bookingId}/cancel`);
  return data;
}
