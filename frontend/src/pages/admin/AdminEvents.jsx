import { useMemo, useState } from "react";
import { CalendarDays, Plus, RefreshCw } from "lucide-react";
import {
  AddSeatsModal,
  AdminEventsTable,
  EventFormModal,
} from "../../components/admin";
import {
  Alert,
  Button,
  ConfirmDialog,
  EmptyState,
  Spinner,
} from "../../components/common";
import { useEvents } from "../../hooks/useEvents";
import {
  addEventSeats,
  createEvent,
  deleteEvent,
  updateEvent,
} from "../../services/eventService";
import { getEventTitle, isEventSoldOut } from "../../utils/eventUtils";
import { extractApiErrorMessage } from "../../utils/error";

export function AdminEvents() {
  const { events, isLoading, error, refresh } = useEvents();

  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [seatsEvent, setSeatsEvent] = useState(null);
  const [deletingEvent, setDeletingEvent] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const metrics = useMemo(() => {
    let availableSeats = 0;
    let soldOutCount = 0;

    for (const item of events) {
      availableSeats += Number(item.available_seats ?? 0);
      if (isEventSoldOut(item)) soldOutCount += 1;
    }

    return {
      totalEvents: events.length,
      availableSeats,
      soldOutCount,
    };
  }, [events]);

  const openCreateModal = () => {
    setEditingEvent(null);
    setFormModalOpen(true);
  };

  const openEditModal = (eventItem) => {
    setEditingEvent(eventItem);
    setFormModalOpen(true);
  };

  const handleSaveEvent = async (payload) => {
    if (editingEvent) {
      await updateEvent(editingEvent.id, payload);
      setFeedback({
        variant: "success",
        message: `Updated "${payload.title.trim()}" successfully.`,
      });
    } else {
      await createEvent(payload);
      setFeedback({
        variant: "success",
        message: `Created "${payload.title.trim()}" successfully.`,
      });
    }
    await refresh();
  };

  const handleAddSeats = async (eventId, seats) => {
    await addEventSeats(eventId, seats);
    setFeedback({
      variant: "success",
      message: `Added ${seats} seat${seats > 1 ? "s" : ""} successfully.`,
    });
    await refresh();
  };

  const handleConfirmDelete = async () => {
    if (!deletingEvent) return;

    setIsDeleting(true);
    setFeedback(null);

    try {
      await deleteEvent(deletingEvent.id);
      setFeedback({
        variant: "success",
        message: `Deleted "${getEventTitle(deletingEvent)}" successfully.`,
      });
      setDeletingEvent(null);
      await refresh();
    } catch (err) {
      setFeedback({
        variant: "error",
        message: extractApiErrorMessage(err, "Unable to delete this event."),
      });
      setDeletingEvent(null);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
            Admin Console
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Manage Events
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Create upcoming events, update details, manage seat capacity, or remove events.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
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

          <Button onClick={openCreateModal}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Create Event
          </Button>
        </div>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Upcoming Events</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">
            {metrics.totalEvents}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">
            Available Seats
          </p>
          <p className="mt-1 text-2xl font-bold text-emerald-600">
            {metrics.availableSeats}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Sold Out</p>
          <p className="mt-1 text-2xl font-bold text-rose-600">
            {metrics.soldOutCount}
          </p>
        </div>
      </div>

      {feedback && (
        <Alert
          variant={feedback.variant}
          message={feedback.message}
          onDismiss={() => setFeedback(null)}
        />
      )}

      {error && (
        <Alert
          variant="error"
          title="Unable to load events"
          message={error}
        />
      )}

      {isLoading ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white py-20">
          <Spinner size="lg" label="Loading events..." />
          <p className="mt-3 text-sm font-medium text-slate-500">
            Loading events...
          </p>
        </div>
      ) : events.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title="No upcoming events yet"
          description="Publish your first event so users can browse and book tickets."
          action={
            <Button onClick={openCreateModal}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              Create Event
            </Button>
          }
        />
      ) : (
        <AdminEventsTable
          events={events}
          onEdit={openEditModal}
          onAddSeats={setSeatsEvent}
          onDelete={setDeletingEvent}
        />
      )}

      <EventFormModal
        isOpen={formModalOpen}
        onClose={() => setFormModalOpen(false)}
        initialEvent={editingEvent}
        onSubmit={handleSaveEvent}
      />

      <AddSeatsModal
        isOpen={Boolean(seatsEvent)}
        onClose={() => setSeatsEvent(null)}
        eventItem={seatsEvent}
        onSubmit={handleAddSeats}
      />

      <ConfirmDialog
        isOpen={Boolean(deletingEvent)}
        onClose={() => setDeletingEvent(null)}
        onConfirm={handleConfirmDelete}
        title="Delete event?"
        message={`This will permanently remove "${getEventTitle(
          deletingEvent
        )}" (${deletingEvent?.event_code}). This action cannot be undone.`}
        confirmLabel="Delete Event"
        isLoading={isDeleting}
      />
    </div>
  );
}
