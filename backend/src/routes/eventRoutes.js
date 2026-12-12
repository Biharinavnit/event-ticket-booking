
const express = require("express");
const router = express.Router();

const authMiddleware = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/authorizeRoles");

const {
  addSeats,
  createEvent,
  deleteEvent,
  getAllEvents,
  searchEvents,
  updateEvent,
} = require("../controllers/eventController");
const { bookEvent } = require("../controllers/bookingController");

router.get("/search", searchEvents);

// Public route: Get all upcoming events
router.get("/", getAllEvents);

// Admin-only route: Create event
router.post(
  "/",
  authMiddleware,
  authorizeRoles("admin"),
  createEvent
);

router.put(
  "/:id",
  authMiddleware,
  authorizeRoles("admin"),
  updateEvent
);

router.delete(
  "/:id",
  authMiddleware,
  authorizeRoles("admin"),
  deleteEvent
);

router.post(
  "/:id/add-seats",
  authMiddleware,
  authorizeRoles("admin"),
  addSeats
);

router.post("/:id/book", authMiddleware, bookEvent);

module.exports = router;
