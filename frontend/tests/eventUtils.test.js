import { describe, expect, it } from "vitest";
import { BOOKING_STATUS } from "../src/constants/events";
import {
  canCancelBooking,
  getEventTitle,
  isEventBookable,
  isEventSoldOut,
  isEventStarted,
} from "../src/utils/eventUtils";

describe("Event & Booking Business Rule Helpers", () => {
  const futureDate = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
  const pastDate = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

  it("detects started and sold-out events accurately", () => {
    expect(isEventStarted(pastDate)).toBe(true);
    expect(isEventStarted(futureDate)).toBe(false);

    expect(isEventSoldOut({ available_seats: 0 })).toBe(true);
    expect(isEventSoldOut({ available_seats: 5 })).toBe(false);

    expect(
      isEventBookable({ event_date: futureDate, available_seats: 10 })
    ).toBe(true);
    expect(
      isEventBookable({ event_date: futureDate, available_seats: 0 })
    ).toBe(false);
    expect(
      isEventBookable({ event_date: pastDate, available_seats: 10 })
    ).toBe(false);
  });

  it("resolves event title safely", () => {
    expect(getEventTitle({ title: "A" })).toBe("A");
    expect(getEventTitle({ name: "B" })).toBe("B");
    expect(getEventTitle({})).toBe("Untitled Event");
  });

  it("enforces cancellation eligibility only on confirmed future bookings", () => {
    expect(
      canCancelBooking({
        status: BOOKING_STATUS.CONFIRMED,
        event_date: futureDate,
      })
    ).toBe(true);

    expect(
      canCancelBooking({
        status: BOOKING_STATUS.CANCELLED,
        event_date: futureDate,
      })
    ).toBe(false);

    expect(
      canCancelBooking({
        status: BOOKING_STATUS.CONFIRMED,
        event_date: pastDate,
      })
    ).toBe(false);
  });
});
