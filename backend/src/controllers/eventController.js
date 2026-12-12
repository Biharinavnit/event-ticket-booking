const eventService = require("../services/eventService");
const { handleControllerError } = require("../utils/controllerError");
const {
  parseEventId,
  validateAddSeatsPayload,
  validateCreateEventPayload,
  validateEventSearchFilters,
  validateUpdateEventPayload,
} = require("../utils/eventValidators");

const createEvent = async (req, res) => {
  try {
    const validated = validateCreateEventPayload(req.body);
    const event = await eventService.createEventRecord(validated, req.user.id);

    return res.status(201).json({
      message: "Event created successfully",
      event,
    });
  } catch (error) {
    return handleControllerError(res, error, "Create event");
  }
};

const getAllEvents = async (_req, res) => {
  try {
    const events = await eventService.listUpcomingEvents();

    return res.status(200).json({
      message: "Events retrieved successfully",
      events,
    });
  } catch (error) {
    return handleControllerError(res, error, "Get events");
  }
};

const searchEvents = async (req, res) => {
  try {
    const filters = validateEventSearchFilters(req.query);
    const events = await eventService.searchUpcomingEvents(filters);

    return res.status(200).json({
      message: "Events search completed successfully",
      events,
    });
  } catch (error) {
    return handleControllerError(res, error, "Search events");
  }
};

const updateEvent = async (req, res) => {
  try {
    const id = parseEventId(req.params.id);
    const validated = validateUpdateEventPayload(req.body);
    const event = await eventService.updateEventRecord(id, validated);

    return res.status(200).json({
      message: "Event updated successfully",
      event,
    });
  } catch (error) {
    return handleControllerError(res, error, "Update event");
  }
};

const deleteEvent = async (req, res) => {
  try {
    const id = parseEventId(req.params.id);
    const event = await eventService.deleteEventRecord(id);

    return res.status(200).json({
      message: "Event deleted successfully",
      event,
    });
  } catch (error) {
    return handleControllerError(res, error, "Delete event");
  }
};

const addSeats = async (req, res) => {
  try {
    const id = parseEventId(req.params.id);
    const seats = validateAddSeatsPayload(req.body);
    const event = await eventService.addSeatsToEvent(id, seats);

    return res.status(200).json({
      message: "Seats added successfully",
      event,
    });
  } catch (error) {
    return handleControllerError(res, error, "Add seats");
  }
};

module.exports = {
  addSeats,
  createEvent,
  deleteEvent,
  getAllEvents,
  searchEvents,
  updateEvent,
};
