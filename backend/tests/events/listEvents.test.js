
const expressApp = require("../../src/app");
const request = require("supertest");
const { pool } = require("../db");

describe("GET /api/events - List Events", () => {
  beforeAll(() => {
    expect(process.env.DB_NAME).toBe("event_ticket_booking_test");
  });

  beforeEach(async () => {
    await pool.query("DELETE FROM events");
    await pool.query("DELETE FROM users");

    const user = await pool.query(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES ($1, $2, $3, $4)
       RETURNING id`,
      ["Test Admin", "admin@example.com", "test-hash", "admin"]
    );

    await pool.query(
      `INSERT INTO events (
        event_code, title, venue, event_date,
        ticket_price, total_seats, available_seats, created_by
      )
      VALUES
        ('EVT101', 'Future Event', 'Noida', NOW() + INTERVAL '10 days', 499, 100, 100, $1),
        ('EVT102', 'Past Event', 'Delhi', NOW() - INTERVAL '10 days', 299, 50, 50, $1)`,
      [user.rows[0].id]
    );
  });

  afterAll(async () => {
    await pool.query("DELETE FROM events");
    await pool.query("DELETE FROM users");
    await pool.end();
  });

  test("returns all upcoming events", async () => {
    const response = await request(expressApp)
      .get("/api/events");

    expect(response.statusCode).toBe(200);
    expect(response.body).toHaveProperty("events");
    expect(Array.isArray(response.body.events)).toBe(true);
    expect(response.body.events).toHaveLength(1);
    expect(response.body.events[0].event_code).toBe("EVT101");
  });

  test("does not return events that have already started", async () => {
    const response = await request(expressApp)
      .get("/api/events");

    expect(response.statusCode).toBe(200);

    const eventCodes = response.body.events.map(
      (event) => event.event_code
    );

    expect(eventCodes).not.toContain("EVT102");
  });

  test("returns upcoming events in ascending date order", async () => {
    const response = await request(expressApp)
      .get("/api/events");

    expect(response.statusCode).toBe(200);

    const dates = response.body.events.map(
      (event) => new Date(event.event_date).getTime()
    );

    expect(dates).toEqual([...dates].sort((a, b) => a - b));
  });
});
