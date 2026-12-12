import { Calendar, Clock, MapPin, Ticket, XCircle } from "lucide-react";
import { BOOKING_STATUS } from "../../constants/events";
import { canCancelBooking, isEventStarted } from "../../utils/eventUtils";
import { formatCurrency, formatDateTime } from "../../utils/formatters";
import { Badge, Button } from "../common";

/**
 * Displays an individual user booking record with conditional cancellation action.
 */
export function BookingCard({
  booking,
  onRequestCancel,
  isCancelling = false,
}) {
  const isConfirmed = booking?.status === BOOKING_STATUS.CONFIRMED;
  const eventTitle =
    booking?.event_title ||
    booking?.title ||
    booking?.event_name ||
    booking?.event?.title ||
    booking?.event?.name ||
    "Event Booking";
  const eventCode = booking?.event_code || booking?.event?.event_code;
  const venue = booking?.venue || booking?.event?.venue;
  const eventDate = booking?.event_date || booking?.event?.event_date;
  const bookedAt = booking?.booked_at || booking?.created_at;
  const eventStarted = isEventStarted(eventDate);
  const cancellable = canCancelBooking(booking);

  return (
    <article className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:flex-row sm:items-center">
      <div className="min-w-0 flex-1 space-y-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={isConfirmed ? "emerald" : "rose"} className="capitalize">
            {booking?.status || "unknown"}
          </Badge>
          {eventCode && (
            <span className="font-mono text-xs text-slate-500">
              {eventCode}
            </span>
          )}
          <span className="text-xs text-slate-400">
            Booking #{booking?.id}
          </span>
        </div>

        <h2 className="truncate text-lg font-bold text-slate-900">
          {eventTitle}
        </h2>

        <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-slate-600">
          {eventDate && (
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-4 w-4 text-indigo-500" aria-hidden="true" />
              {formatDateTime(eventDate)}
            </span>
          )}
          {venue && (
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-indigo-500" aria-hidden="true" />
              {venue}
            </span>
          )}
          <span className="inline-flex items-center gap-1.5">
            <Ticket className="h-4 w-4 text-indigo-500" aria-hidden="true" />
            {booking?.tickets} {Number(booking?.tickets) === 1 ? "ticket" : "tickets"}
          </span>
          {bookedAt && (
            <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              Booked {formatDateTime(bookedAt)}
            </span>
          )}
        </div>
      </div>

      <div className="flex shrink-0 flex-row items-center justify-between gap-4 border-t border-slate-100 pt-4 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0">
        <div className="text-left sm:text-right">
          <span className="text-xs font-medium text-slate-500">
            Total Paid
          </span>
          <p className="text-xl font-bold text-slate-900">
            {formatCurrency(booking?.total_price)}
          </p>
        </div>

        {cancellable ? (
          <Button
            variant="danger"
            size="sm"
            isLoading={isCancelling}
            onClick={() => onRequestCancel(booking)}
          >
            <XCircle className="h-4 w-4" aria-hidden="true" />
            Cancel Booking
          </Button>
        ) : (
          <span className="text-xs font-medium text-slate-400">
            {!isConfirmed
              ? "Cancelled"
              : eventStarted
              ? "Event already started"
              : "Not cancellable"}
          </span>
        )}
      </div>
    </article>
  );
}
