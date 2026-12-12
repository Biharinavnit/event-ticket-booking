import { useState } from "react";
import { Link } from "react-router-dom";
import { CalendarDays, RefreshCw } from "lucide-react";
import { Alert, Button, EmptyState, Spinner } from "../components/common";
import { EventCard, EventFilters } from "../components/events";
import { ROUTES } from "../constants/routes";
import { useEvents } from "../hooks/useEvents";
import { bookEventTickets } from "../services/bookingService";
import { getEventTitle } from "../utils/eventUtils";
import { extractApiErrorMessage } from "../utils/error";
import { formatCurrency } from "../utils/formatters";

export function Events() {
  const {
    events,
    filters,
    isLoading,
    error,
    applyFilters,
    resetFilters,
    refresh,
  } = useEvents();

  const [bookingSuccess, setBookingSuccess] = useState(null);

  const handleBookEvent = async (event, tickets) => {
    try {
      const response = await bookEventTickets(event.id, tickets);
      const total =
        response?.booking?.total_price ??
        Number(event.ticket_price) * tickets;

      setBookingSuccess({
        eventTitle: getEventTitle(event),
        tickets,
        totalPrice: formatCurrency(total),
      });

      await refresh();
    } catch (err) {
      throw new Error(
        extractApiErrorMessage(err, "Booking failed. Please try again.")
      );
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
            Live Box Office
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Upcoming Events
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Discover concerts, conferences, sports, and live experiences near you.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {!isLoading && !error && (
            <span className="rounded-full bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 ring-1 ring-slate-200">
              {events.length} {events.length === 1 ? "event" : "events"} found
            </span>
          )}
          <Button
            variant="secondary"
            size="sm"
            onClick={refresh}
            disabled={isLoading}
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${isLoading ? "animate-spin" : ""}`}
              aria-hidden="true"
            />
            Refresh
          </Button>
        </div>
      </div>

      {/* Search & Filters */}
      <EventFilters
        initialFilters={filters}
        onApply={applyFilters}
        onReset={resetFilters}
        isLoading={isLoading}
      />

      {/* Booking Confirmation Banner */}
      {bookingSuccess && (
        <Alert
          variant="success"
          title="Booking confirmed!"
          message={`Reserved ${bookingSuccess.tickets} ticket${
            bookingSuccess.tickets > 1 ? "s" : ""
          } for "${bookingSuccess.eventTitle}" (${bookingSuccess.totalPrice}).`}
          onDismiss={() => setBookingSuccess(null)}
        />
      )}

      {bookingSuccess && (
        <div className="flex justify-end">
          <Link
            to={ROUTES.MY_BOOKINGS}
            className="text-sm font-semibold text-indigo-600 transition hover:text-indigo-700"
          >
            View in My Bookings →
          </Link>
        </div>
      )}

      {/* Error State */}
      {error && (
        <Alert
          variant="error"
          title="Unable to load events"
          message={error}
        />
      )}

      {/* Loading / Empty / Events Grid */}
      {isLoading ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white py-20">
          <Spinner size="lg" label="Loading upcoming events..." />
          <p className="mt-3 text-sm font-medium text-slate-500">
            Loading upcoming events...
          </p>
        </div>
      ) : events.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title="No upcoming events match your criteria"
          description="Try clearing your search filters or check back later for newly announced events."
          action={
            <Button variant="secondary" onClick={resetFilters}>
              Clear all filters
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {events.map((event) => (
            <EventCard
              key={event.id}
              event={event}
              onBook={handleBookEvent}
            />
          ))}
        </div>
      )}
    </div>
  );
}
