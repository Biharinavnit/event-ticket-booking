
const pool = require("../config/database");

// =========================================
// 1. CREATE EVENT (ADMIN ONLY)
// =========================================

const createEvent = async (req, res) => {
  try {
    const {
      event_code,
      title,
      description,
      venue,
      event_date,
      ticket_price,
      total_seats,
    } = req.body;

    // 1. Validate required fields
    if (
      typeof event_code !== "string" ||
      !event_code.trim() ||
      typeof title !== "string" ||
      !title.trim() ||
      typeof venue !== "string" ||
      !venue.trim() ||
      !event_date ||
      ticket_price === undefined ||
      total_seats === undefined
    ) {
      return res.status(400).json({
        message: "All required event fields must be provided",
      });
    }

    // 2. Convert price and seats into numbers
    const price = Number(ticket_price);
    const seats = Number(total_seats);

    // 3. Validate ticket price
    if (
      ticket_price === null ||
      (typeof ticket_price === "string" && !ticket_price.trim()) ||
      !Number.isFinite(price) ||
      price < 0
    ) {
      return res.status(400).json({
        message: "Ticket price must be a non-negative number",
      });
    }

    // 4. Validate total seats
    if (!Number.isInteger(seats) || seats < 1) {
      return res.status(400).json({
        message: "Total seats must be a positive integer",
      });
    }

    // 5. Validate event date
    const eventDate = new Date(event_date);

    if (
      typeof event_date !== "string" ||
      Number.isNaN(eventDate.getTime()) ||
      eventDate <= new Date()
    ) {
      return res.status(400).json({
        message: "Event date must be in the future",
      });
    }

    // 6. Insert event into PostgreSQL
    const result = await pool.query(
      `INSERT INTO events (
        event_code,
        title,
        description,
        venue,
        event_date,
        ticket_price,
        total_seats,
        available_seats,
        created_by
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $7, $8)
      RETURNING *`,
      [
        event_code.trim(),
        title.trim(),
        description || null,
        venue.trim(),
        eventDate,
        price,
        seats,
        req.user.id,
      ]
    );

    // 7. Send success response
    return res.status(201).json({
      message: "Event created successfully",
      event: result.rows[0],
    });

  } catch (error) {
    // 8. Handle duplicate event code
    if (error.code === "23505") {
      return res.status(409).json({
        message: "Event code already exists",
      });
    }

    // 9. Handle unexpected errors
    console.error("Create event error:", error.message);

    return res.status(500).json({
      message: "Internal server error",
    });
  }
};


// =========================================
// 2. GET ALL UPCOMING EVENTS
// =========================================

const getAllEvents = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT
        id,
        event_code,
        title,
        description,
        venue,
        event_date,
        ticket_price,
        total_seats,
        available_seats,
        created_at
       FROM events
       WHERE event_date > NOW()
       ORDER BY event_date ASC`
    );

    return res.status(200).json({
      message: "Events retrieved successfully",
      events: result.rows,
    });

  } catch (error) {
    console.error("Get events error:", error.message);

    return res.status(500).json({
      message: "Internal server error",
    });
  }
};


// =========================================
// 3. SEARCH UPCOMING EVENTS
// =========================================

const searchEvents = async (req, res) => {
  try {
    const { q } = req.query;

    // 1. Validate search query
    if (typeof q !== "string" || !q.trim()) {
      return res.status(400).json({
        message: "Search query is required",
      });
    }

    // 2. Prepare search keyword
    const searchTerm = `%${q.trim()}%`;

    // 3. Search by title or venue
    const result = await pool.query(
      `SELECT
        id,
        event_code,
        title,
        description,
        venue,
        event_date,
        ticket_price,
        total_seats,
        available_seats,
        created_at
       FROM events
       WHERE event_date > NOW()
         AND (
           title ILIKE $1
           OR venue ILIKE $1
         )
       ORDER BY event_date ASC`,
      [searchTerm]
    );

    // 4. Send search results
    return res.status(200).json({
      message: "Events search completed successfully",
      events: result.rows,
    });

  } catch (error) {
    console.error("Search events error:", error.message);

    return res.status(500).json({
      message: "Internal server error",
    });
  }
};


// =========================================
// EXPORT CONTROLLERS
// =========================================

module.exports = {
  createEvent,
  getAllEvents,
  searchEvents,
};
