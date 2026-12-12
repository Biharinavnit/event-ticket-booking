import { useState } from "react";
import { getEventTitle } from "../../utils/eventUtils";
import { extractApiErrorMessage } from "../../utils/error";
import { validateSeatsInput } from "../../utils/validators";
import { Alert, Button, InputField, Modal } from "../common";

function AddSeatsFormBody({ eventItem, onClose, onSubmit, onBusyChange }) {
  const [seats, setSeats] = useState("");
  const [fieldError, setFieldError] = useState("");
  const [serverError, setServerError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const currentAvailable = Number(eventItem.available_seats ?? 0);
  const currentTotal = Number(eventItem.total_seats ?? 0);
  const parsedAdd = Number(seats);
  const hasValidPreview = Number.isInteger(parsedAdd) && parsedAdd >= 1;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError("");

    const validationError = validateSeatsInput(seats);
    if (validationError) {
      setFieldError(validationError);
      return;
    }

    setIsSubmitting(true);
    onBusyChange(true);
    try {
      await onSubmit(eventItem.id, Number(seats));
      onClose();
    } catch (error) {
      setServerError(
        extractApiErrorMessage(error, "Unable to add seats to this event.")
      );
    } finally {
      setIsSubmitting(false);
      onBusyChange(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3.5 text-sm">
        <div>
          <span className="text-xs text-slate-500">Available Seats</span>
          <p className="text-lg font-bold text-slate-900">{currentAvailable}</p>
        </div>
        <div>
          <span className="text-xs text-slate-500">Total Capacity</span>
          <p className="text-lg font-bold text-slate-900">{currentTotal}</p>
        </div>
      </div>

      {serverError && (
        <Alert
          variant="error"
          message={serverError}
          onDismiss={() => setServerError("")}
        />
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <InputField
          name="seats"
          label="Additional Seats to Add"
          type="number"
          value={seats}
          onChange={(e) => {
            setSeats(e.target.value);
            if (fieldError) setFieldError("");
            if (serverError) setServerError("");
          }}
          placeholder="50"
          error={fieldError}
          hint={
            hasValidPreview
              ? `New capacity will be ${currentTotal + parsedAdd} seats (${
                  currentAvailable + parsedAdd
                } available).`
              : "Enter a whole number of at least 1."
          }
          required
        />

        <div className="flex flex-col-reverse gap-2.5 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" isLoading={isSubmitting}>
            Add Seats
          </Button>
        </div>
      </form>
    </div>
  );
}

/**
 * Modal for adding extra seats to an existing event (Admin only).
 */
export function AddSeatsModal({ isOpen, onClose, eventItem, onSubmit }) {
  const [isBusy, setIsBusy] = useState(false);

  return (
    <Modal
      isOpen={isOpen && Boolean(eventItem)}
      onClose={onClose}
      title="Add Event Seats"
      subtitle={eventItem ? getEventTitle(eventItem) : ""}
      size="sm"
      closeDisabled={isBusy}
    >
      {isOpen && eventItem && (
        <AddSeatsFormBody
          key={eventItem.id}
          eventItem={eventItem}
          onClose={onClose}
          onSubmit={onSubmit}
          onBusyChange={setIsBusy}
        />
      )}
    </Modal>
  );
}
