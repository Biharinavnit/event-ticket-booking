const bookingService = require("../services/bookingService");
const {
  parseBookingId,
  validateBookTicketsPayload,
} = require("../utils/bookingValidators");
const { handleControllerError } = require("../utils/controllerError");
const { parseEventId } = require("../utils/eventValidators");

const bookEvent = async (req, res) => {
  try {
    const eventId = parseEventId(req.params.id);
    const tickets = validateBookTicketsPayload(req.body);

    const { booking, availableSeats } = await bookingService.bookEventTickets({
      eventId,
      userId: req.user.id,
      tickets,
    });

    return res.status(201).json({
      message: "Booking confirmed",
      booking,
      available_seats: availableSeats,
    });
  } catch (error) {
    return handleControllerError(res, error, "Book event");
  }
};

const getMyBookings = async (req, res) => {
  try {
    const bookings = await bookingService.listUserBookings(req.user.id);

    return res.status(200).json({
      message: "Bookings retrieved successfully",
      bookings,
    });
  } catch (error) {
    return handleControllerError(res, error, "Get user bookings");
  }
};

const cancelBooking = async (req, res) => {
  try {
    const bookingId = parseBookingId(req.params.id);
    const { booking, availableSeats } =
      await bookingService.cancelUserBooking({
        bookingId,
        userId: req.user.id,
      });

    return res.status(200).json({
      message: "Booking cancelled successfully",
      booking,
      available_seats: availableSeats,
    });
  } catch (error) {
    return handleControllerError(res, error, "Cancel booking");
  }
};

module.exports = {
  bookEvent,
  cancelBooking,
  getMyBookings,
};
