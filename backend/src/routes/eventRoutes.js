
const express = require("express");
const router = express.Router();

const authMiddleware = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/authorizeRoles");

const {
  createEvent,
  getAllEvents,
  searchEvents,
} = require("../controllers/eventController");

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

module.exports = router;
