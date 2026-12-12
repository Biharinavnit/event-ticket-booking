const pool = require("../config/database");
const AppError = require("../utils/AppError");

const EVENT_SELECT_COLUMNS = `
  id,
  event_code,
  title,
  description,
  venue,
  category,
  event_date,
  ticket_price,
  total_seats,
  available_seats,
  created_at
`;

async function createEventRecord(data, userId) {
  try {
    const result = await pool.query(
      `INSERT INTO events (
        event_code,
        title,
        description,
        venue,
        category,
        event_date,
        ticket_price,
        total_seats,
        available_seats,
        created_by
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $8, $9)
      RETURNING *`,
      [
        data.event_code,
        data.title,
        data.description,
        data.venue,
        data.category,
        data.eventDate,
        data.price,
        data.seats,
        userId,
      ]
    );

    return result.rows[0];
  } catch (error) {
    if (error.code === "23505") {
      throw new AppError("Event code already exists", 409);
    }
    throw error;
  }
}

async function listUpcomingEvents() {
  const result = await pool.query(
    `SELECT ${EVENT_SELECT_COLUMNS}
     FROM events
     WHERE event_date > NOW()
     ORDER BY event_date ASC`
  );
  return result.rows;
}

async function searchUpcomingEvents(filters = {}) {
  const conditions = ["event_date > NOW()"];
  const params = [];

  if (filters.q) {
    params.push(`%${filters.q}%`);
    conditions.push(`(title ILIKE $${params.length} OR venue ILIKE $${params.length})`);
  }

  if (filters.category) {
    params.push(filters.category);
    conditions.push(`LOWER(category) = $${params.length}`);
  }

  if (filters.startDate) {
    params.push(filters.startDate);
    conditions.push(`event_date >= $${params.length}`);
  }

  if (filters.endDate) {
    params.push(filters.endDate);
    conditions.push(`event_date <= $${params.length}`);
  }

  if (filters.minPrice !== undefined) {
    params.push(filters.minPrice);
    conditions.push(`ticket_price >= $${params.length}`);
  }

  if (filters.maxPrice !== undefined) {
    params.push(filters.maxPrice);
    conditions.push(`ticket_price <= $${params.length}`);
  }

  const result = await pool.query(
    `SELECT ${EVENT_SELECT_COLUMNS}
     FROM events
     WHERE ${conditions.join(" AND ")}
     ORDER BY event_date ASC`,
    params
  );

  return result.rows;
}

async function updateEventRecord(id, data) {
  let client;
  let transactionStarted = false;

  try {
    client = await pool.connect();
    await client.query("BEGIN");
    transactionStarted = true;

    const existingResult = await client.query(
      `SELECT total_seats, available_seats
       FROM events
       WHERE id = $1
       FOR UPDATE`,
      [id]
    );
    const existingEvent = existingResult.rows[0];

    if (!existingEvent) {
      await client.query("ROLLBACK");
      transactionStarted = false;
      throw new AppError("Event not found", 404);
    }

    const soldSeats =
      Number(existingEvent.total_seats) -
      Number(existingEvent.available_seats);

    if (data.seats < soldSeats) {
      await client.query("ROLLBACK");
      transactionStarted = false;
      throw new AppError(
        "Total seats cannot be less than seats already sold",
        400
      );
    }

    const availableSeats = data.seats - soldSeats;
    const result = await client.query(
      `UPDATE events
       SET event_code = $1,
           title = $2,
           description = $3,
           venue = $4,
           category = $5,
           event_date = $6,
           ticket_price = $7,
           total_seats = $8,
           available_seats = $9
       WHERE id = $10
       RETURNING *`,
      [
        data.event_code,
        data.title,
        data.description,
        data.venue,
        data.category,
        data.eventDate,
        data.price,
        data.seats,
        availableSeats,
        id,
      ]
    );

    await client.query("COMMIT");
    transactionStarted = false;

    return result.rows[0];
  } catch (error) {
    if (transactionStarted) {
      try {
        await client.query("ROLLBACK");
      } catch (rollbackError) {
        console.error("Event update rollback error:", rollbackError.message);
      }
    }

    if (error.code === "23505") {
      throw new AppError("Event code already exists", 409);
    }

    throw error;
  } finally {
    if (client) {
      client.release();
    }
  }
}

async function deleteEventRecord(id) {
  try {
    const result = await pool.query(
      `DELETE FROM events
       WHERE id = $1
       RETURNING id, event_code, title`,
      [id]
    );

    if (result.rows.length === 0) {
      throw new AppError("Event not found", 404);
    }

    return result.rows[0];
  } catch (error) {
    if (error.code === "23503") {
      throw new AppError("Cannot delete event with existing bookings", 409);
    }
    throw error;
  }
}

async function addSeatsToEvent(id, seats) {
  const result = await pool.query(
    `UPDATE events
     SET total_seats = total_seats + $1,
         available_seats = available_seats + $1
     WHERE id = $2
     RETURNING *`,
    [seats, id]
  );

  if (result.rows.length === 0) {
    throw new AppError("Event not found", 404);
  }

  return result.rows[0];
}

module.exports = {
  addSeatsToEvent,
  createEventRecord,
  deleteEventRecord,
  listUpcomingEvents,
  searchUpcomingEvents,
  updateEventRecord,
};
