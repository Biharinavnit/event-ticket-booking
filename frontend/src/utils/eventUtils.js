import { BOOKING_STATUS } from "../constants/events";

/**
 * Returns true once the event's scheduled start time has passed.
 *
 * @param {string | Date | undefined} eventDate
 * @returns {boolean}
 */
export function isEventStarted(eventDate) {
  if (!eventDate) return false;
  const date = new Date(eventDate);
  if (Number.isNaN(date.getTime())) return false;
  return date.getTime() <= Date.now();
}

/**
 * Returns true if the event has zero available seats.
 *
 * @param {object} event
 * @returns {boolean}
 */
export function isEventSoldOut(event) {
  return Number(event?.available_seats ?? 0) <= 0;
}

/**
 * Returns true when an event is upcoming and has seats available.
 *
 * @param {object} event
 * @returns {boolean}
 */
export function isEventBookable(event) {
  return !isEventStarted(event?.event_date) && !isEventSoldOut(event);
}

/**
 * Resolves the display title regardless of whether backend uses `title` or `name`.
 *
 * @param {object} event
 * @returns {string}
 */
export function getEventTitle(event) {
  return event?.title || event?.name || "Untitled Event";
}

/**
 * Returns true only when a booking is confirmed and its event has not started yet.
 *
 * @param {object} booking
 * @returns {boolean}
 */
export function canCancelBooking(booking) {
  if (!booking) return false;
  if (booking.status !== BOOKING_STATUS.CONFIRMED) return false;
  const eventDate = booking.event_date ?? booking.event?.event_date;
  return !isEventStarted(eventDate);
}
