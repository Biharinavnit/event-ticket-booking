const { randomUUID } = require("crypto");
const expressApp = require("../../src/app");
const request = require("supertest");
const jwt = require("jsonwebtoken");
const { pool } = require("../db");

const TEST_DATABASE = "event_ticket_booking_test";
const runId = randomUUID();
const adminEmail = `event-update-${runId}@example.com`;
const initialEventCode = `EVT-${randomUUID()}`;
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
    await pool.query("DELETE FROM events WHERE id = $1", [id]);
  }
  createdEventIds.length = 0;
  await pool.query("DELETE FROM users WHERE email = $1", [adminEmail]);
}

function validUpdateData() {
  return {
    event_code: `EVT-${randomUUID()}`,
    title: "Updated Event",
    description: "Updated event description",
    venue: "Updated Venue",
    event_date: "2099-12-15T10:00:00Z",
    ticket_price: 699,
    total_seats: 120,
  };
}

describe("PUT /api/events/:id - Update Event", () => {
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
      ["Event Update Admin", adminEmail, "test-hash", "admin"]
    );
    adminId = user.rows[0].id;

    const event = await pool.query(
      `INSERT INTO events (
        event_code, title, description, venue, event_date,
        ticket_price, total_seats, available_seats, created_by
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      RETURNING id`,
      [
        initialEventCode,
        "Original Event",
        "Original description",
        "Original Venue",
        "2099-10-10T10:00:00Z",
        499,
        100,
        80,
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

  test("updates an event and preserves the number of sold seats", async () => {
    const updateData = { ...validUpdateData(), category: "theatre" };

    const response = await request(expressApp)
      .put(`/api/events/${eventId}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send(updateData);

    expect(response.statusCode).toBe(200);
    expect(response.body.event).toMatchObject({
      event_code: updateData.event_code,
      title: updateData.title,
      venue: updateData.venue,
      category: "theatre",
      total_seats: 120,
      available_seats: 100,
    });

    const result = await pool.query(
      `SELECT event_code, title, venue, ticket_price,
              total_seats, available_seats
       FROM events
       WHERE id = $1`,
      [eventId]
    );

    expect(result.rows).toHaveLength(1);
    expect(result.rows[0].event_code).toBe(updateData.event_code);
    expect(result.rows[0].title).toBe(updateData.title);
    expect(result.rows[0].venue).toBe(updateData.venue);
    expect(Number(result.rows[0].ticket_price)).toBe(updateData.ticket_price);
    expect(result.rows[0].total_seats).toBe(updateData.total_seats);
    expect(result.rows[0].available_seats).toBe(100);
  });

  test("rejects event updates without authentication", async () => {
    const response = await request(expressApp)
      .put(`/api/events/${eventId}`)
      .send(validUpdateData());

    expect(response.statusCode).toBe(401);
  });

  test("rejects event updates from non-admin users", async () => {
    const userToken = jwt.sign(
      { id: adminId, role: "user" },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );

    const response = await request(expressApp)
      .put(`/api/events/${eventId}`)
      .set("Authorization", `Bearer ${userToken}`)
      .send(validUpdateData());

    expect(response.statusCode).toBe(403);
  });

  test("returns 400 for an invalid event ID", async () => {
    const response = await request(expressApp)
      .put("/api/events/not-a-number")
      .set("Authorization", `Bearer ${adminToken}`)
      .send(validUpdateData());

    expect(response.statusCode).toBe(400);
  });

  test("returns 404 when the event does not exist", async () => {
    const response = await request(expressApp)
      .put("/api/events/0")
      .set("Authorization", `Bearer ${adminToken}`)
      .send(validUpdateData());

    expect(response.statusCode).toBe(404);
  });

  test("returns 400 when required update fields are missing", async () => {
    const response = await request(expressApp)
      .put(`/api/events/${eventId}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ title: "Incomplete update" });

    expect(response.statusCode).toBe(400);
  });

  test("returns 409 when the event code is already in use", async () => {
    const duplicateCode = `EVT-${randomUUID()}`;
    const duplicateEvent = await pool.query(
      `INSERT INTO events (
        event_code, title, venue, event_date,
        ticket_price, total_seats, available_seats, created_by
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING id`,
      [
        duplicateCode,
        "Existing Event",
        "Existing Venue",
        "2099-11-10T10:00:00Z",
        300,
        50,
        50,
        adminId,
      ]
    );
    createdEventIds.push(duplicateEvent.rows[0].id);

    const response = await request(expressApp)
      .put(`/api/events/${eventId}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ ...validUpdateData(), event_code: duplicateCode });

    expect(response.statusCode).toBe(409);
  });

  test.each([
    ["an invalid date", "not-a-date"],
    ["a past date", "2000-01-01T00:00:00Z"],
  ])("returns 400 for %s", async (_description, eventDate) => {
    const response = await request(expressApp)
      .put(`/api/events/${eventId}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ ...validUpdateData(), event_date: eventDate });

    expect(response.statusCode).toBe(400);
  });

  test.each([
    ["a negative ticket price", "ticket_price", -1],
    ["zero seats", "total_seats", 0],
    ["a fractional seat count", "total_seats", 12.5],
  ])("returns 400 for %s", async (_description, field, value) => {
    const response = await request(expressApp)
      .put(`/api/events/${eventId}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ ...validUpdateData(), [field]: value });

    expect(response.statusCode).toBe(400);
  });

  test("rejects a total seat count below the number already sold", async () => {
    const response = await request(expressApp)
      .put(`/api/events/${eventId}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ ...validUpdateData(), total_seats: 19 });

    expect(response.statusCode).toBe(400);
  });
});
