const { randomUUID } = require("crypto");
const expressApp = require("../../src/app");
const request = require("supertest");
const jwt = require("jsonwebtoken");
const { pool } = require("../db");

const TEST_DATABASE = "event_ticket_booking_test";
const runId = randomUUID();
const adminEmail = `event-delete-${runId}@example.com`;
let adminId;
let adminToken;
let eventId;
const createdEventIds = [];

function assertTestDatabase() {
  if (process.env.DB_NAME !== TEST_DATABASE) {
    throw new Error(`Refusing to modify database other than ${TEST_DATABASE}`);
  }
}

async function cleanupTestData() {
  for (const id of createdEventIds) {
    await pool.query("DELETE FROM bookings WHERE event_id = $1", [id]);
    await pool.query("DELETE FROM events WHERE id = $1", [id]);
  }
  createdEventIds.length = 0;
  await pool.query("DELETE FROM users WHERE email = $1", [adminEmail]);
}

describe("DELETE /api/events/:id - Delete Event", () => {
  beforeAll(() => {
    assertTestDatabase();
  });

  beforeEach(async () => {
    assertTestDatabase();
    await cleanupTestData();

    const user = await pool.query(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES ($1, $2, $3, $4)
       RETURNING id`,
      ["Event Delete Admin", adminEmail, "test-hash", "admin"]
    );
    adminId = user.rows[0].id;

    const event = await pool.query(
      `INSERT INTO events (
        event_code, title, venue, category, event_date,
        ticket_price, total_seats, available_seats, created_by
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      RETURNING id`,
      [
        `EVT-DEL-${randomUUID()}`,
        "Event To Delete",
        "Test Venue",
        "concert",
        "2099-10-10T10:00:00Z",
        499,
        100,
        100,
        adminId,
      ]
    );
    eventId = event.rows[0].id;
    createdEventIds.push(eventId);

    adminToken = jwt.sign(
      { id: adminId, role: "admin" },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );
  });

  afterAll(async () => {
    try {
      if (process.env.DB_NAME === TEST_DATABASE) {
        await cleanupTestData();
      }
    } finally {
      await pool.end();
    }
  });

  test("deletes an existing event when requested by an admin", async () => {
    const response = await request(expressApp)
      .delete(`/api/events/${eventId}`)
      .set("Authorization", `Bearer ${adminToken}`);

    expect(response.statusCode).toBe(200);
    expect(response.body.message).toMatch(/deleted/i);

    const dbResult = await pool.query("SELECT id FROM events WHERE id = $1", [
      eventId,
    ]);
    expect(dbResult.rows).toHaveLength(0);
  });

  test("rejects deletion without authentication", async () => {
    const response = await request(expressApp).delete(`/api/events/${eventId}`);

    expect(response.statusCode).toBe(401);
  });

  test("rejects deletion by non-admin users", async () => {
    const userToken = jwt.sign(
      { id: adminId, role: "user" },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );

    const response = await request(expressApp)
      .delete(`/api/events/${eventId}`)
      .set("Authorization", `Bearer ${userToken}`);

    expect(response.statusCode).toBe(403);
  });

  test("returns 400 for an invalid event ID", async () => {
    const response = await request(expressApp)
      .delete("/api/events/not-a-number")
      .set("Authorization", `Bearer ${adminToken}`);

    expect(response.statusCode).toBe(400);
  });

  test("returns 404 when the event does not exist", async () => {
    const response = await request(expressApp)
      .delete("/api/events/0")
      .set("Authorization", `Bearer ${adminToken}`);

    expect(response.statusCode).toBe(404);
  });

  test("returns 409 when deleting an event that has existing bookings", async () => {
    await pool.query(
      `INSERT INTO bookings (user_id, event_id, tickets, total_price, status)
       VALUES ($1, $2, 1, 499.00, 'confirmed')`,
      [adminId, eventId]
    );

    const response = await request(expressApp)
      .delete(`/api/events/${eventId}`)
      .set("Authorization", `Bearer ${adminToken}`);

    expect(response.statusCode).toBe(409);
  });
});
