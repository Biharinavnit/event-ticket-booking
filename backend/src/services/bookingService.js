const pool = require("../config/database");
const { withTransaction } = require("../config/transaction");
const AppError = require("../utils/AppError");

/**
 * Books tickets inside a row-locked transaction to prevent overselling
 * under concurrent requests.
 */
async function bookEventTickets({ eventId, userId, tickets }) {
  return withTransaction(async (client) => {
    const eventResult = await client.query(
      `SELECT id, event_date, ticket_price, available_seats
       FROM events
       WHERE id = $1
       FOR UPDATE`,
      [eventId]
    );
    const event = eventResult.rows[0];

    if (!event) {
      throw new AppError("Event not found", 404);
    }

    if (new Date(event.event_date) <= new Date()) {
      throw new AppError("Cannot book tickets for a past or started event", 400);
    }

    if (Number(event.available_seats) < tickets) {
      throw new AppError("Not enough seats available", 400);
    }

    const updatedEventResult = await client.query(
      `UPDATE events
       SET available_seats = available_seats - $1
       WHERE id = $2
       RETURNING available_seats`,
      [tickets, eventId]
    );

    const totalPrice = Number(
      (Number(event.ticket_price) * tickets).toFixed(2)
    );

    const bookingResult = await client.query(
      `INSERT INTO bookings (user_id, event_id, tickets, total_price, status)
       VALUES ($1, $2, $3, $4, 'confirmed')
       RETURNING id, user_id, event_id, tickets, total_price, status, booked_at`,
      [userId, eventId, tickets, totalPrice]
    );

    return {
      booking: bookingResult.rows[0],
      availableSeats: updatedEventResult.rows[0].available_seats,
    };
  });
}

/**
 * Returns all bookings belonging to the specified user with event metadata.
 */
async function listUserBookings(userId) {
  const result = await pool.query(
    `SELECT
       b.id,
       b.user_id,
       b.event_id,
       b.tickets,
       b.total_price,
       b.status,
       b.booked_at,
       e.event_code,
       e.title,
       e.venue,
       e.category,
       e.event_date,
       e.ticket_price
     FROM bookings b
     INNER JOIN events e ON e.id = b.event_id
     WHERE b.user_id = $1
     ORDER BY b.booked_at DESC, b.id DESC`,
    [userId]
  );

  return result.rows;
}

/**
 * Cancels an eligible booking inside a row-locked transaction, ensuring
 * ownership, deadline before event start, single cancellation, and atomic
 * seat restoration.
 */
async function cancelUserBooking({ bookingId, userId }) {
  return withTransaction(async (client) => {
    const bookingLookup = await client.query(
      `SELECT
         b.id,
         b.user_id,
         b.event_id,
         b.tickets,
         b.total_price,
         b.status,
         b.booked_at,
         e.event_date
       FROM bookings b
       INNER JOIN events e ON e.id = b.event_id
       WHERE b.id = $1
       FOR UPDATE OF b, e`,
      [bookingId]
    );

    const booking = bookingLookup.rows[0];
    if (!booking) {
      throw new AppError("Booking not found", 404);
    }

    if (String(booking.user_id) !== String(userId)) {
      throw new AppError("You are not authorized to cancel this booking", 403);
    }

    if (booking.status === "cancelled") {
      throw new AppError("Booking is already cancelled", 409);
    }

    if (new Date(booking.event_date) <= new Date()) {
      throw new AppError(
        "Cannot cancel a booking after the event has started",
        400
      );
    }

    const updatedBookingResult = await client.query(
      `UPDATE bookings
       SET status = 'cancelled'
       WHERE id = $1
       RETURNING id, user_id, event_id, tickets, total_price, status, booked_at`,
      [bookingId]
    );

    const updatedEventResult = await client.query(
      `UPDATE events
       SET available_seats = available_seats + $1
       WHERE id = $2
       RETURNING available_seats`,
      [booking.tickets, booking.event_id]
    );

    return {
      booking: updatedBookingResult.rows[0],
      availableSeats: updatedEventResult.rows[0].available_seats,
    };
  });
}

module.exports = {
  bookEventTickets,
  cancelUserBooking,
  listUserBookings,
};
