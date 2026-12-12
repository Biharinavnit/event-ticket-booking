import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { RefreshCw, Ticket } from "lucide-react";
import { BookingCard } from "../components/bookings";
import {
  Alert,
  Button,
  ConfirmDialog,
  EmptyState,
  Spinner,
} from "../components/common";
import { BOOKING_STATUS } from "../constants/events";
import { ROUTES } from "../constants/routes";
import { useBookings } from "../hooks/useBookings";
import { extractApiErrorMessage } from "../utils/error";

const FILTER_TABS = [
  { key: "all", label: "All" },
  { key: BOOKING_STATUS.CONFIRMED, label: "Confirmed" },
  { key: BOOKING_STATUS.CANCELLED, label: "Cancelled" },
];

export function MyBookings() {
  const {
    bookings,
    isLoading,
    error,
    cancellingId,
    refresh,
    cancelUserBooking,
  } = useBookings();

  const [statusFilter, setStatusFilter] = useState("all");
  const [bookingToCancel, setBookingToCancel] = useState(null);
  const [actionError, setActionError] = useState("");
  const [actionSuccess, setActionSuccess] = useState("");

  const stats = useMemo(() => {
    let confirmed = 0;
    let cancelled = 0;

    for (const item of bookings) {
      if (item.status === BOOKING_STATUS.CONFIRMED) confirmed += 1;
      if (item.status === BOOKING_STATUS.CANCELLED) cancelled += 1;
    }

    return { total: bookings.length, confirmed, cancelled };
  }, [bookings]);

  const filteredBookings = useMemo(() => {
    if (statusFilter === "all") return bookings;
    return bookings.filter((item) => item.status === statusFilter);
  }, [bookings, statusFilter]);

  const handleConfirmCancel = async () => {
    if (!bookingToCancel) return;

    setActionError("");
    setActionSuccess("");

    try {
      await cancelUserBooking(bookingToCancel.id);
      setActionSuccess(
        `Booking #${bookingToCancel.id} was cancelled and its seats were restored.`
      );
      setBookingToCancel(null);
    } catch (err) {
      setActionError(
        extractApiErrorMessage(err, "Unable to cancel this booking.")
      );
      setBookingToCancel(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
            Account History
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            My Bookings
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Review your reservations and cancel eligible bookings before an event starts.
          </p>
        </div>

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

      {/* Summary Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Total Bookings</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">
            {stats.total}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Confirmed</p>
          <p className="mt-1 text-2xl font-bold text-emerald-600">
            {stats.confirmed}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Cancelled</p>
          <p className="mt-1 text-2xl font-bold text-rose-600">
            {stats.cancelled}
          </p>
        </div>
      </div>

      {/* Status Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {FILTER_TABS.map((tab) => {
          const active = statusFilter === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setStatusFilter(tab.key)}
              className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
                active
                  ? "bg-indigo-600 text-white shadow-xs"
                  : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {actionSuccess && (
        <Alert
          variant="success"
          message={actionSuccess}
          onDismiss={() => setActionSuccess("")}
        />
      )}

      {actionError && (
        <Alert
          variant="error"
          message={actionError}
          onDismiss={() => setActionError("")}
        />
      )}

      {error && (
        <Alert
          variant="error"
          title="Unable to load bookings"
          message={error}
        />
      )}

      {isLoading ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white py-20">
          <Spinner size="lg" label="Loading your bookings..." />
          <p className="mt-3 text-sm font-medium text-slate-500">
            Loading your bookings...
          </p>
        </div>
      ) : filteredBookings.length === 0 ? (
        <EmptyState
          icon={Ticket}
          title={
            bookings.length === 0
              ? "No bookings yet"
              : `No ${statusFilter} bookings`
          }
          description={
            bookings.length === 0
              ? "Explore upcoming events and reserve your first tickets."
              : "Switch tabs to view your other bookings."
          }
          action={
            bookings.length === 0 ? (
              <Link
                to={ROUTES.EVENTS}
                className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
              >
                Browse Events
              </Link>
            ) : (
              <Button
                variant="secondary"
                onClick={() => setStatusFilter("all")}
              >
                Show All Bookings
              </Button>
            )
          }
        />
      ) : (
        <div className="space-y-4">
          {filteredBookings.map((booking) => (
            <BookingCard
              key={booking.id}
              booking={booking}
              isCancelling={cancellingId === booking.id}
              onRequestCancel={setBookingToCancel}
            />
          ))}
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(bookingToCancel)}
        onClose={() => setBookingToCancel(null)}
        onConfirm={handleConfirmCancel}
        title="Cancel this booking?"
        message={`Are you sure you want to cancel booking #${bookingToCancel?.id} (${
          bookingToCancel?.tickets
        } ticket${
          Number(bookingToCancel?.tickets) > 1 ? "s" : ""
        })? Your seats will be released immediately.`}
        confirmLabel="Yes, Cancel Booking"
        cancelLabel="Keep Booking"
        isLoading={Boolean(cancellingId)}
      />
    </div>
  );
}
