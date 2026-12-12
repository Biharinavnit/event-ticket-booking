import { Pencil, PlusCircle, Trash2 } from "lucide-react";
import { getEventTitle, isEventSoldOut } from "../../utils/eventUtils";
import { formatCurrency, formatDateTime } from "../../utils/formatters";
import { Badge, Button } from "../common";

/**
 * Responsive admin table (desktop) and card list (mobile) for event operations.
 */
export function AdminEventsTable({ events, onEdit, onAddSeats, onDelete }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
      {/* Desktop Table */}
      <div className="hidden overflow-x-auto md:block">
        <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
          <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-5 py-3.5">Event</th>
              <th className="px-5 py-3.5">Schedule &amp; Venue</th>
              <th className="px-5 py-3.5">Price</th>
              <th className="px-5 py-3.5">Seats</th>
              <th className="px-5 py-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {events.map((eventItem) => {
              const soldOut = isEventSoldOut(eventItem);
              return (
                <tr
                  key={eventItem.id}
                  className="transition hover:bg-slate-50/80"
                >
                  <td className="px-5 py-4">
                    <p className="font-semibold text-slate-900">
                      {getEventTitle(eventItem)}
                    </p>
                    <div className="mt-1 flex items-center gap-2">
                      <span className="font-mono text-xs text-slate-500">
                        {eventItem.event_code}
                      </span>
                      {eventItem.category && (
                        <Badge tone="indigo" className="capitalize">
                          {eventItem.category}
                        </Badge>
                      )}
                    </div>
                  </td>

                  <td className="px-5 py-4 text-slate-600">
                    <p className="font-medium text-slate-800">
                      {formatDateTime(eventItem.event_date)}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {eventItem.venue}
                    </p>
                  </td>

                  <td className="px-5 py-4 font-semibold text-slate-900">
                    {formatCurrency(eventItem.ticket_price)}
                  </td>

                  <td className="px-5 py-4">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-slate-900">
                        {eventItem.available_seats}
                      </span>
                      <span className="text-slate-400">
                        / {eventItem.total_seats}
                      </span>
                      {soldOut && <Badge tone="rose">Sold Out</Badge>}
                    </div>
                  </td>

                  <td className="px-5 py-4">
                    <div className="flex justify-end gap-1.5">
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => onAddSeats(eventItem)}
                      >
                        <PlusCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        Seats
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => onEdit(eventItem)}
                        aria-label={`Edit ${getEventTitle(eventItem)}`}
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        Edit
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                        onClick={() => onDelete(eventItem)}
                        aria-label={`Delete ${getEventTitle(eventItem)}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </Button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile Cards */}
      <div className="divide-y divide-slate-200 md:hidden">
        {events.map((eventItem) => (
          <div key={eventItem.id} className="space-y-3 p-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-semibold text-slate-900">
                  {getEventTitle(eventItem)}
                </p>
                <p className="font-mono text-xs text-slate-500">
                  {eventItem.event_code}
                </p>
              </div>
              {eventItem.category && (
                <Badge tone="indigo" className="capitalize">
                  {eventItem.category}
                </Badge>
              )}
            </div>

            <div className="text-xs text-slate-600">
              <p>{formatDateTime(eventItem.event_date)}</p>
              <p className="mt-0.5">{eventItem.venue}</p>
            </div>

            <div className="flex items-center justify-between text-sm">
              <span className="font-bold text-slate-900">
                {formatCurrency(eventItem.ticket_price)}
              </span>
              <span className="text-xs text-slate-600">
                Seats:{" "}
                <strong className="text-slate-900">
                  {eventItem.available_seats}
                </strong>{" "}
                / {eventItem.total_seats}
              </span>
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              <Button
                size="sm"
                variant="secondary"
                onClick={() => onAddSeats(eventItem)}
              >
                <PlusCircle className="h-3.5 w-3.5" aria-hidden="true" />
                Add Seats
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => onEdit(eventItem)}
              >
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                Edit
              </Button>
              <Button
                size="sm"
                variant="danger"
                onClick={() => onDelete(eventItem)}
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Delete
              </Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
