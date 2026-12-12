const { randomUUID } = require("crypto");
const expressApp = require("../../src/app");
const request = require("supertest");
const jwt = require("jsonwebtoken");
const { pool } = require("../db");

const TEST_DATABASE = "event_ticket_booking_test";
const runId = randomUUID();
const adminEmail = `event-seats-${runId}@example.com`;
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

describe("POST /api/events/:id/add-seats - Add Event Seats", () => {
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
      ["Add Seats Admin", adminEmail, "test-hash", "admin"]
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
        `EVT-SEATS-${randomUUID()}`,
        "Seat Expansion Event",
        "Main Arena",
        "concert",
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

  test("adds seats atomically and preserves sold seats when requested by admin", async () => {
    const response = await request(expressApp)
      .post(`/api/events/${eventId}/add-seats`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ seats: 50 });

    expect(response.statusCode).toBe(200);
    expect(response.body.event).toMatchObject({
      total_seats: 150,
      available_seats: 130,
    });

    const dbResult = await pool.query(
      "SELECT total_seats, available_seats FROM events WHERE id = $1",
      [eventId]
    );
    expect(dbResult.rows[0]).toEqual({
      total_seats: 150,
      available_seats: 130,
    });
  });

  test("rejects adding seats without authentication", async () => {
    const response = await request(expressApp)
      .post(`/api/events/${eventId}/add-seats`)
      .send({ seats: 25 });

    expect(response.statusCode).toBe(401);
  });

  test("rejects adding seats by non-admin users", async () => {
    const userToken = jwt.sign(
      { id: adminId, role: "user" },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );

    const response = await request(expressApp)
      .post(`/api/events/${eventId}/add-seats`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({ seats: 25 });

    expect(response.statusCode).toBe(403);
  });

  test("returns 400 for an invalid event ID", async () => {
    const response = await request(expressApp)
      .post("/api/events/not-a-number/add-seats")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ seats: 25 });

    expect(response.statusCode).toBe(400);
  });

  test("returns 404 when the event does not exist", async () => {
    const response = await request(expressApp)
      .post("/api/events/0/add-seats")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ seats: 25 });

    expect(response.statusCode).toBe(404);
  });

  test.each([
    ["missing seats field", {}],
    ["zero seats", { seats: 0 }],
    ["negative seats", { seats: -10 }],
    ["decimal seats", { seats: 12.5 }],
    ["non-numeric seats", { seats: "abc" }],
    ["empty string seats", { seats: "" }],
  ])("returns 400 for %s", async (_label, payload) => {
    const response = await request(expressApp)
      .post(`/api/events/${eventId}/add-seats`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send(payload);

    expect(response.statusCode).toBe(400);
  });
});
