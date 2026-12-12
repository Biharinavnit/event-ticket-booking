import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Calendar,
  MapPin,
  Minus,
  Plus,
  Ticket,
  Users,
} from "lucide-react";
import { ROUTES } from "../../constants/routes";
import { useAuth } from "../../hooks/useAuth";
import {
  getEventTitle,
  isEventBookable,
  isEventSoldOut,
  isEventStarted,
} from "../../utils/eventUtils";
import { formatCurrency, formatDateTime } from "../../utils/formatters";
import { validateTicketCount } from "../../utils/validators";
import { Alert, Badge, Button } from "../common";

/**
 * Displays an upcoming event card with real-time seat availability
 * and inline ticket quantity booking controls.
 */
export function EventCard({ event, onBook }) {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const availableSeats = Number(event?.available_seats ?? 0);
  const totalSeats = Number(event?.total_seats ?? 0);
  const ticketPrice = Number(event?.ticket_price ?? 0);

  const started = isEventStarted(event?.event_date);
  const soldOut = isEventSoldOut(event);
  const bookable = isEventBookable(event);

  const [tickets, setTickets] = useState(1);
  const [bookingError, setBookingError] = useState("");
  const [isBooking, setIsBooking] = useState(false);

  const clampedTickets = Math.max(
    1,
    Math.min(tickets, Math.max(1, availableSeats))
  );
  const totalPrice = ticketPrice * clampedTickets;
  const seatFillPercent =
    totalSeats > 0
      ? Math.min(100, Math.round((availableSeats / totalSeats) * 100))
      : 0;

  const handleQuantityChange = (nextCount) => {
    setBookingError("");
    if (nextCount === "") {
      setTickets("");
      return;
    }
    const parsed = Number(nextCount);
    if (!Number.isNaN(parsed)) {
      setTickets(parsed);
    }
  };

  const handleBookClick = async () => {
    if (!isAuthenticated) {
      navigate(ROUTES.LOGIN, { state: { from: location } });
      return;
    }

    const validationError = validateTicketCount(tickets, availableSeats);
    if (validationError) {
      setBookingError(validationError);
      return;
    }

    setBookingError("");
    setIsBooking(true);
    try {
      await onBook(event, Number(tickets));
      setTickets(1);
    } catch (err) {
      setBookingError(err.message || "Unable to complete booking.");
    } finally {
      setIsBooking(false);
    }
  };

  const statusBadge = started ? (
    <Badge tone="slate">Event Started</Badge>
  ) : soldOut ? (
    <Badge tone="rose">Sold Out</Badge>
  ) : availableSeats <= 10 ? (
    <Badge tone="amber">{availableSeats} left</Badge>
  ) : (
    <Badge tone="emerald">Available</Badge>
  );

  return (
    <article className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-indigo-200 hover:shadow-md">
      <div>
        {/* Top Meta */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {event?.category && (
              <Badge tone="indigo" className="capitalize">
                {event.category}
              </Badge>
            )}
            <span className="font-mono text-xs text-slate-500">
              {event?.event_code}
            </span>
          </div>
          {statusBadge}
        </div>

        {/* Title & Description */}
        <h2 className="mt-3 text-lg font-bold tracking-tight text-slate-900">
          {getEventTitle(event)}
        </h2>
        {event?.description && (
          <p className="mt-1.5 line-clamp-2 text-sm text-slate-600">
            {event.description}
          </p>
        )}

        {/* Event Details */}
        <dl className="mt-4 space-y-2 text-sm text-slate-600">
          <div className="flex items-center gap-2.5">
            <Calendar className="h-4 w-4 shrink-0 text-indigo-500" aria-hidden="true" />
            <dd>{formatDateTime(event?.event_date)}</dd>
          </div>
          <div className="flex items-center gap-2.5">
            <MapPin className="h-4 w-4 shrink-0 text-indigo-500" aria-hidden="true" />
            <dd className="truncate">{event?.venue}</dd>
          </div>
          <div className="flex items-center gap-2.5">
            <Users className="h-4 w-4 shrink-0 text-indigo-500" aria-hidden="true" />
            <dd>
              <span className="font-semibold text-slate-900">
                {availableSeats}
              </span>{" "}
              / {totalSeats} seats available
            </dd>
          </div>
        </dl>

        {/* Availability Progress */}
        <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className={`h-full rounded-full transition-all ${
              soldOut
                ? "bg-rose-400"
                : availableSeats <= 10
                ? "bg-amber-500"
                : "bg-emerald-500"
            }`}
            style={{ width: `${seatFillPercent}%` }}
          />
        </div>
      </div>

      {/* Pricing & Booking Controls */}
      <div className="mt-5 border-t border-slate-100 pt-4">
        <div className="flex items-baseline justify-between">
          <div>
            <span className="text-xs font-medium text-slate-500">
              Ticket price
            </span>
            <p className="text-xl font-bold text-slate-900">
              {formatCurrency(ticketPrice)}
            </p>
          </div>

          {bookable && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                aria-label="Decrease ticket quantity"
                disabled={isBooking || Number(tickets) <= 1}
                onClick={() =>
                  handleQuantityChange(Math.max(1, Number(tickets || 1) - 1))
                }
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Minus className="h-3.5 w-3.5" aria-hidden="true" />
              </button>

              <input
                type="number"
                min={1}
                max={availableSeats}
                step={1}
                value={tickets}
                disabled={isBooking}
                aria-label="Ticket quantity"
                onChange={(e) => handleQuantityChange(e.target.value)}
                className="h-8 w-14 rounded-lg border border-slate-300 text-center text-sm font-semibold text-slate-900 focus:border-indigo-500 focus:outline-none"
              />

              <button
                type="button"
                aria-label="Increase ticket quantity"
                disabled={isBooking || Number(tickets) >= availableSeats}
                onClick={() =>
                  handleQuantityChange(
                    Math.min(availableSeats, Number(tickets || 0) + 1)
                  )
                }
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>

        {bookingError && (
          <Alert
            variant="error"
            message={bookingError}
            className="mt-3 py-2 text-xs"
            onDismiss={() => setBookingError("")}
          />
        )}

        <div className="mt-3">
          {!bookable ? (
            <Button fullWidth variant="secondary" disabled>
              {started ? "Event Already Started" : "Sold Out"}
            </Button>
          ) : isAuthenticated ? (
            <Button
              fullWidth
              isLoading={isBooking}
              onClick={handleBookClick}
            >
              <Ticket className="h-4 w-4" aria-hidden="true" />
              {isBooking
                ? "Booking..."
                : `Book ${clampedTickets} · ${formatCurrency(totalPrice)}`}
            </Button>
          ) : (
            <Button
              fullWidth
              variant="secondary"
              onClick={handleBookClick}
            >
              Sign in to Book
            </Button>
          )}
        </div>
      </div>
    </article>
  );
}
