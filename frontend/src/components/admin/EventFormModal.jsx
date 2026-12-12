import { useState } from "react";
import { EVENT_CATEGORIES } from "../../constants/events";
import { extractApiErrorMessage } from "../../utils/error";
import { toDateTimeLocalValue } from "../../utils/formatters";
import { validateEventForm } from "../../utils/validators";
import { Alert, Button, InputField, Modal } from "../common";

const EMPTY_FORM = {
  event_code: "",
  title: "",
  description: "",
  venue: "",
  category: "concert",
  event_date: "",
  ticket_price: "",
  total_seats: "",
};

function buildInitialState(event) {
  if (!event) return EMPTY_FORM;
  return {
    event_code: event.event_code || "",
    title: event.title || event.name || "",
    description: event.description || "",
    venue: event.venue || "",
    category: event.category || "concert",
    event_date: toDateTimeLocalValue(event.event_date),
    ticket_price:
      event.ticket_price !== undefined ? String(event.ticket_price) : "",
    total_seats:
      event.total_seats !== undefined ? String(event.total_seats) : "",
  };
}

function EventFormBody({ initialEvent, onClose, onSubmit, onBusyChange }) {
  const isEditing = Boolean(initialEvent);
  const [formValues, setFormValues] = useState(() =>
    buildInitialState(initialEvent)
  );
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormValues((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: "" }));
    }
    if (serverError) {
      setServerError("");
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setServerError("");

    const errors = validateEventForm(formValues);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setIsSubmitting(true);
    onBusyChange(true);
    try {
      await onSubmit(formValues);
      onClose();
    } catch (error) {
      setServerError(
        extractApiErrorMessage(
          error,
          isEditing ? "Failed to update event." : "Failed to create event."
        )
      );
    } finally {
      setIsSubmitting(false);
      onBusyChange(false);
    }
  };

  return (
    <div className="space-y-4">
      {serverError && (
        <Alert
          variant="error"
          message={serverError}
          onDismiss={() => setServerError("")}
        />
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <InputField
            name="event_code"
            label="Event Code"
            value={formValues.event_code}
            onChange={handleChange}
            placeholder="EVT-2026-01"
            error={fieldErrors.event_code}
            required
          />

          <div>
            <label
              htmlFor="event-category"
              className="mb-1.5 block text-sm font-medium text-slate-700"
            >
              Category <span className="text-rose-500">*</span>
            </label>
            <select
              id="event-category"
              name="category"
              value={formValues.category}
              onChange={handleChange}
              className={`block w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-slate-900 transition focus:outline-none focus:ring-4 ${
                fieldErrors.category
                  ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/15"
                  : "border-slate-300 focus:border-indigo-500 focus:ring-indigo-500/15"
              }`}
            >
              {EVENT_CATEGORIES.map((category) => (
                <option key={category.value} value={category.value}>
                  {category.label}
                </option>
              ))}
            </select>
            {fieldErrors.category && (
              <p className="mt-1.5 text-xs font-medium text-rose-600">
                {fieldErrors.category}
              </p>
            )}
          </div>
        </div>

        <InputField
          name="title"
          label="Event Title"
          value={formValues.title}
          onChange={handleChange}
          placeholder="Summer Indie Music Fest"
          error={fieldErrors.title}
          required
        />

        <div>
          <label
            htmlFor="event-description"
            className="mb-1.5 block text-sm font-medium text-slate-700"
          >
            Description
          </label>
          <textarea
            id="event-description"
            name="description"
            rows={3}
            value={formValues.description}
            onChange={handleChange}
            placeholder="Optional highlights, lineup, or venue instructions..."
            className="block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/15 focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <InputField
            name="venue"
            label="Venue"
            value={formValues.venue}
            onChange={handleChange}
            placeholder="JLN Stadium, New Delhi"
            error={fieldErrors.venue}
            required
          />

          <InputField
            name="event_date"
            label="Date & Time"
            type="datetime-local"
            value={formValues.event_date}
            onChange={handleChange}
            error={fieldErrors.event_date}
            required
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <InputField
            name="ticket_price"
            label="Ticket Price (INR)"
            type="number"
            value={formValues.ticket_price}
            onChange={handleChange}
            placeholder="499"
            error={fieldErrors.ticket_price}
            required
          />

          <InputField
            name="total_seats"
            label="Total Seats"
            type="number"
            value={formValues.total_seats}
            onChange={handleChange}
            placeholder="200"
            error={fieldErrors.total_seats}
            required
          />
        </div>

        <div className="flex flex-col-reverse gap-2.5 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" isLoading={isSubmitting}>
            {isEditing ? "Save Changes" : "Create Event"}
          </Button>
        </div>
      </form>
    </div>
  );
}

/**
 * Shared modal form for creating or updating an event (Admin only).
 */
export function EventFormModal({ isOpen, onClose, initialEvent, onSubmit }) {
  const isEditing = Boolean(initialEvent);
  const [isBusy, setIsBusy] = useState(false);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? "Edit Event" : "Create New Event"}
      subtitle={
        isEditing
          ? "Update event details, pricing, or total seat capacity."
          : "Publish a new upcoming event for ticket bookings."
      }
      size="lg"
      closeDisabled={isBusy}
    >
      {isOpen && (
        <EventFormBody
          key={initialEvent?.id ?? "create"}
          initialEvent={initialEvent}
          onClose={onClose}
          onSubmit={onSubmit}
          onBusyChange={setIsBusy}
        />
      )}
    </Modal>
  );
}
