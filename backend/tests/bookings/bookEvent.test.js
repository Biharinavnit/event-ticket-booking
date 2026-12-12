const { randomUUID } = require("crypto");
const expressApp = require("../../src/app");
const request = require("supertest");
const jwt = require("jsonwebtoken");
const { pool } = require("../db");

const TEST_DATABASE = "event_ticket_booking_test";
const runId = randomUUID();
const adminEmail = `booking-admin-${runId}@example.com`;
const userEmail = `booking-user-${runId}@example.com`;
const secondUserEmail = `booking-user2-${runId}@example.com`;

let adminId;
let userId;
let secondUserId;
let adminToken;
let userToken;
let secondUserToken;
let upcomingEventId;
let pastEventId;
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
    [[adminEmail, userEmail, secondUserEmail]]
  );
}

describe("POST /api/events/:id/book - Book Tickets", () => {
  beforeAll(() => {
    assertTestDatabase();
  });

  beforeEach(async () => {
    assertTestDatabase();
    await cleanupTestData();

    const adminRes = await pool.query(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES ($1, $2, $3, $4)
       RETURNING id`,
      ["Booking Admin", adminEmail, "hash", "admin"]
    );
    adminId = adminRes.rows[0].id;

    const userRes = await pool.query(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES ($1, $2, $3, $4)
       RETURNING id`,
      ["Booking User", userEmail, "hash", "user"]
    );
    userId = userRes.rows[0].id;

    const secondUserRes = await pool.query(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES ($1, $2, $3, $4)
       RETURNING id`,
      ["Booking User 2", secondUserEmail, "hash", "user"]
    );
    secondUserId = secondUserRes.rows[0].id;

    adminToken = jwt.sign(
      { id: adminId, role: "admin" },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );
    userToken = jwt.sign(
      { id: userId, role: "user" },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );
    secondUserToken = jwt.sign(
      { id: secondUserId, role: "user" },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );

    const upcomingRes = await pool.query(
      `INSERT INTO events (
        event_code, title, venue, category, event_date,
        ticket_price, total_seats, available_seats, created_by
      )
      VALUES ($1, $2, $3, $4, NOW() + INTERVAL '10 days', $5, $6, $7, $8)
      RETURNING id`,
      [
        `EVT-BOOK-${randomUUID()}`,
        "Rock Concert Live",
        "Mumbai Arena",
        "concert",
        450.5,
        10,
        4,
        adminId,
      ]
    );
    upcomingEventId = upcomingRes.rows[0].id;
    createdEventIds.push(upcomingEventId);

    const pastRes = await pool.query(
      `INSERT INTO events (
        event_code, title, venue, category, event_date,
        ticket_price, total_seats, available_seats, created_by
      )
      VALUES ($1, $2, $3, $4, NOW() - INTERVAL '2 days', $5, $6, $7, $8)
      RETURNING id`,
      [
        `EVT-PAST-${randomUUID()}`,
        "Past Concert",
        "Delhi Hall",
        "concert",
        300,
        20,
        20,
        adminId,
      ]
    );
    pastEventId = pastRes.rows[0].id;
    createdEventIds.push(pastEventId);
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

  test("books tickets, calculates booking-time total price, and decrements seats", async () => {
    const response = await request(expressApp)
      .post(`/api/events/${upcomingEventId}/book`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({ tickets: 2 });

    expect(response.statusCode).toBe(201);
    expect(response.body.booking).toMatchObject({
      tickets: 2,
      status: "confirmed",
    });
    expect(Number(response.body.booking.user_id)).toBe(Number(userId));
    expect(Number(response.body.booking.event_id)).toBe(
      Number(upcomingEventId)
    );
    expect(Number(response.body.booking.total_price)).toBe(901);
    expect(response.body.booking.booked_at).toBeTruthy();

    const eventRes = await pool.query(
      "SELECT available_seats FROM events WHERE id = $1",
      [upcomingEventId]
    );
    expect(eventRes.rows[0].available_seats).toBe(2);
  });

  test("preserves booking total_price snapshot even if event price changes later", async () => {
    const bookRes = await request(expressApp)
      .post(`/api/events/${upcomingEventId}/book`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({ tickets: 2 });

    expect(bookRes.statusCode).toBe(201);
    const bookingId = bookRes.rows ? bookRes.rows[0].id : bookRes.body.booking.id;

    await request(expressApp)
      .put(`/api/events/${upcomingEventId}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        event_code: `EVT-UPD-${randomUUID()}`,
        title: "Rock Concert Live",
        description: "Price raised",
        venue: "Mumbai Arena",
        category: "concert",
        event_date: "2099-12-15T10:00:00Z",
        ticket_price: 999,
        total_seats: 10,
      });

    const bookingDb = await pool.query(
      "SELECT total_price FROM bookings WHERE id = $1",
      [bookingId]
    );
    expect(Number(bookingDb.rows[0].total_price)).toBe(901);
  });

  test("rejects booking without authentication", async () => {
    const response = await request(expressApp)
      .post(`/api/events/${upcomingEventId}/book`)
      .send({ tickets: 1 });

    expect(response.statusCode).toBe(401);
  });

  test("returns 400 for invalid event ID", async () => {
    const response = await request(expressApp)
      .post("/api/events/not-a-number/book")
      .set("Authorization", `Bearer ${userToken}`)
      .send({ tickets: 1 });

    expect(response.statusCode).toBe(400);
  });

  test("returns 404 when event does not exist", async () => {
    const response = await request(expressApp)
      .post("/api/events/0/book")
      .set("Authorization", `Bearer ${userToken}`)
      .send({ tickets: 1 });

    expect(response.statusCode).toBe(404);
  });

  test.each([
    ["missing tickets field", {}],
    ["zero tickets", { tickets: 0 }],
    ["negative tickets", { tickets: -2 }],
    ["decimal tickets", { tickets: 1.5 }],
    ["non-numeric tickets", { tickets: "two" }],
  ])("rejects %s without modifying seats", async (_label, payload) => {
    const response = await request(expressApp)
      .post(`/api/events/${upcomingEventId}/book`)
      .set("Authorization", `Bearer ${userToken}`)
      .send(payload);

    expect(response.statusCode).toBe(400);

    const eventRes = await pool.query(
      "SELECT available_seats FROM events WHERE id = $1",
      [upcomingEventId]
    );
    expect(eventRes.rows[0].available_seats).toBe(4);
  });

  test("rejects booking more tickets than available seats without changing seat count", async () => {
    const response = await request(expressApp)
      .post(`/api/events/${upcomingEventId}/book`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({ tickets: 5 });

    expect(response.statusCode).toBe(400);

    const eventRes = await pool.query(
      "SELECT available_seats FROM events WHERE id = $1",
      [upcomingEventId]
    );
    expect(eventRes.rows[0].available_seats).toBe(4);
  });

  test("rejects booking for an event whose date/time has already passed", async () => {
    const response = await request(expressApp)
      .post(`/api/events/${pastEventId}/book`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({ tickets: 1 });

    expect(response.statusCode).toBe(400);

    const eventRes = await pool.query(
      "SELECT available_seats FROM events WHERE id = $1",
      [pastEventId]
    );
    expect(eventRes.rows[0].available_seats).toBe(20);
  });

  test("prevents overselling when concurrent requests book the remaining seats", async () => {
    const [res1, res2] = await Promise.all([
      request(expressApp)
        .post(`/api/events/${upcomingEventId}/book`)
        .set("Authorization", `Bearer ${userToken}`)
        .send({ tickets: 3 }),
      request(expressApp)
        .post(`/api/events/${upcomingEventId}/book`)
        .set("Authorization", `Bearer ${secondUserToken}`)
        .send({ tickets: 3 }),
    ]);

    const statuses = [res1.statusCode, res2.statusCode].sort((a, b) => a - b);
    expect(statuses).toEqual([201, 400]);

    const eventRes = await pool.query(
      "SELECT available_seats FROM events WHERE id = $1",
      [upcomingEventId]
    );
    expect(eventRes.rows[0].available_seats).toBe(1);

    const bookingsRes = await pool.query(
      "SELECT id FROM bookings WHERE event_id = $1",
      [upcomingEventId]
    );
    expect(bookingsRes.rows).toHaveLength(1);
  });
});
