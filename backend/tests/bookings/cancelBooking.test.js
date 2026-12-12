const { randomUUID } = require("crypto");
const expressApp = require("../../src/app");
const request = require("supertest");
const jwt = require("jsonwebtoken");
const { pool } = require("../db");

const TEST_DATABASE = "event_ticket_booking_test";
const runId = randomUUID();
const ownerEmail = `cancel-owner-${runId}@example.com`;
const otherEmail = `cancel-other-${runId}@example.com`;

let ownerId;
let otherId;
let ownerToken;
let otherToken;
let upcomingEventId;
let pastEventId;
let upcomingBookingId;
let pastBookingId;
const createdEventIds = [];

function assertTestDatabase() {
  if (process.env.DB_NAME !== TEST_DATABASE) {
    throw new Error(`Refusing to modify database other than ${TEST_DATABASE}`);
  }
}

async function cleanupTestData() {
  if (createdEventIds.length > 0) {
    await pool.query(
      "DELETE FROM bookings WHERE event_id = ANY($1::bigint[])",
      [createdEventIds]
    );
    await pool.query(
      "DELETE FROM events WHERE id = ANY($1::bigint[])",
      [createdEventIds]
    );
    createdEventIds.length = 0;
  }

  await pool.query(
    "DELETE FROM users WHERE email = ANY($1::varchar[])",
    [[ownerEmail, otherEmail]]
  );
}

describe("POST /api/bookings/:id/cancel - Cancel Booking", () => {
  beforeAll(() => {
    assertTestDatabase();
  });

  beforeEach(async () => {
    assertTestDatabase();
    await cleanupTestData();

    const ownerRes = await pool.query(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES ($1, $2, $3, $4)
       RETURNING id`,
      ["Cancel Owner", ownerEmail, "hash", "user"]
    );
    ownerId = ownerRes.rows[0].id;

    const otherRes = await pool.query(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES ($1, $2, $3, $4)
       RETURNING id`,
      ["Cancel Other", otherEmail, "hash", "user"]
    );
    otherId = otherRes.rows[0].id;

    ownerToken = jwt.sign(
      { id: ownerId, role: "user" },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );
    otherToken = jwt.sign(
      { id: otherId, role: "user" },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );

    const upcomingEventRes = await pool.query(
      `INSERT INTO events (
        event_code, title, venue, category, event_date,
        ticket_price, total_seats, available_seats, created_by
      )
      VALUES ($1, $2, $3, $4, NOW() + INTERVAL '5 days', $5, $6, $7, $8)
      RETURNING id`,
      [
        `EVT-CAN-${randomUUID()}`,
        "Cancellable Concert",
        "Pune Dome",
        "concert",
        500,
        20,
        17,
        ownerId,
      ]
    );
    upcomingEventId = upcomingEventRes.rows[0].id;
    createdEventIds.push(upcomingEventId);

    const pastEventRes = await pool.query(
      `INSERT INTO events (
        event_code, title, venue, category, event_date,
        ticket_price, total_seats, available_seats, created_by
      )
      VALUES ($1, $2, $3, $4, NOW() - INTERVAL '1 hour', $5, $6, $7, $8)
      RETURNING id`,
      [
        `EVT-CAN-PAST-${randomUUID()}`,
        "Started Concert",
        "Pune Dome",
        "concert",
        500,
        20,
        18,
        ownerId,
      ]
    );
    pastEventId = pastEventRes.rows[0].id;
    createdEventIds.push(pastEventId);

    const upcomingBookingRes = await pool.query(
      `INSERT INTO bookings (user_id, event_id, tickets, total_price, status)
       VALUES ($1, $2, 3, 1500.00, 'confirmed')
       RETURNING id`,
      [ownerId, upcomingEventId]
    );
    upcomingBookingId = upcomingBookingRes.rows[0].id;

    const pastBookingRes = await pool.query(
      `INSERT INTO bookings (user_id, event_id, tickets, total_price, status)
       VALUES ($1, $2, 2, 1000.00, 'confirmed')
       RETURNING id`,
      [ownerId, pastEventId]
    );
    pastBookingId = pastBookingRes.rows[0].id;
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

  test("cancels a confirmed booking before event start and restores available seats", async () => {
    const response = await request(expressApp)
      .post(`/api/bookings/${upcomingBookingId}/cancel`)
      .set("Authorization", `Bearer ${ownerToken}`);

    expect(response.statusCode).toBe(200);
    expect(response.body.booking).toMatchObject({
      status: "cancelled",
      tickets: 3,
    });
    expect(response.body.available_seats).toBe(20);

    const bookingDb = await pool.query(
      "SELECT status FROM bookings WHERE id = $1",
      [upcomingBookingId]
    );
    expect(bookingDb.rows[0].status).toBe("cancelled");

    const eventDb = await pool.query(
      "SELECT available_seats FROM events WHERE id = $1",
      [upcomingEventId]
    );
    expect(eventDb.rows[0].available_seats).toBe(20);
  });

  test("rejects cancellation without authentication", async () => {
    const response = await request(expressApp).post(
      `/api/bookings/${upcomingBookingId}/cancel`
    );

    expect(response.statusCode).toBe(401);
  });

  test("returns 400 for an invalid booking ID", async () => {
    const response = await request(expressApp)
      .post("/api/bookings/not-a-number/cancel")
      .set("Authorization", `Bearer ${ownerToken}`);

    expect(response.statusCode).toBe(400);
  });

  test("returns 404 when the booking does not exist", async () => {
    const response = await request(expressApp)
      .post("/api/bookings/0/cancel")
      .set("Authorization", `Bearer ${ownerToken}`);

    expect(response.statusCode).toBe(404);
  });

  test("forbids cancelling a booking owned by another user", async () => {
    const response = await request(expressApp)
      .post(`/api/bookings/${upcomingBookingId}/cancel`)
      .set("Authorization", `Bearer ${otherToken}`);

    expect(response.statusCode).toBe(403);

    const bookingDb = await pool.query(
      "SELECT status FROM bookings WHERE id = $1",
      [upcomingBookingId]
    );
    expect(bookingDb.rows[0].status).toBe("confirmed");

    const eventDb = await pool.query(
      "SELECT available_seats FROM events WHERE id = $1",
      [upcomingEventId]
    );
    expect(eventDb.rows[0].available_seats).toBe(17);
  });

  test("rejects cancellation after the event has already started", async () => {
    const response = await request(expressApp)
      .post(`/api/bookings/${pastBookingId}/cancel`)
      .set("Authorization", `Bearer ${ownerToken}`);

    expect(response.statusCode).toBe(400);

    const bookingDb = await pool.query(
      "SELECT status FROM bookings WHERE id = $1",
      [pastBookingId]
    );
    expect(bookingDb.rows[0].status).toBe("confirmed");

    const eventDb = await pool.query(
      "SELECT available_seats FROM events WHERE id = $1",
      [pastEventId]
    );
    expect(eventDb.rows[0].available_seats).toBe(18);
  });

  test("rejects double cancellation without restoring seats twice", async () => {
    const firstResponse = await request(expressApp)
      .post(`/api/bookings/${upcomingBookingId}/cancel`)
      .set("Authorization", `Bearer ${ownerToken}`);

    const secondResponse = await request(expressApp)
      .post(`/api/bookings/${upcomingBookingId}/cancel`)
      .set("Authorization", `Bearer ${ownerToken}`);

    expect(firstResponse.statusCode).toBe(200);
    expect(secondResponse.statusCode).toBe(409);

    const eventDb = await pool.query(
      "SELECT available_seats FROM events WHERE id = $1",
      [upcomingEventId]
    );
    expect(eventDb.rows[0].available_seats).toBe(20);
  });

  test("restores seats exactly once under concurrent cancellation requests", async () => {
    const [res1, res2] = await Promise.all([
      request(expressApp)
        .post(`/api/bookings/${upcomingBookingId}/cancel`)
        .set("Authorization", `Bearer ${ownerToken}`),
      request(expressApp)
        .post(`/api/bookings/${upcomingBookingId}/cancel`)
        .set("Authorization", `Bearer ${ownerToken}`),
    ]);

    const statuses = [res1.statusCode, res2.statusCode].sort((a, b) => a - b);
    expect(statuses).toEqual([200, 409]);

    const eventDb = await pool.query(
      "SELECT available_seats FROM events WHERE id = $1",
      [upcomingEventId]
    );
    expect(eventDb.rows[0].available_seats).toBe(20);
  });
});
