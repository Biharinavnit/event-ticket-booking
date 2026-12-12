
const express = require("express");
const router = express.Router();

const authMiddleware = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/authorizeRoles");
const { createEvent } = require("../controllers/eventController");

router.post(
  "/",
  authMiddleware,
  authorizeRoles("admin"),
  createEvent
);

module.exports = router;
