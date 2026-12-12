const { randomUUID } = require("crypto");
const expressApp = require("../../src/app");
const request = require("supertest");
const jwt = require("jsonwebtoken");
const { pool } = require("../db");

const TEST_DATABASE = "event_ticket_booking_test";
const runId = randomUUID();
const ownerEmail = `mybookings-owner-${runId}@example.com`;
const otherEmail = `mybookings-other-${runId}@example.com`;

let ownerId;
let otherId;
let ownerToken;
let otherToken;
let eventId;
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

describe("GET /api/bookings/me - User Booking History", () => {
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
      ["Owner User", ownerEmail, "hash", "user"]
    );
    ownerId = ownerRes.rows[0].id;

    const otherRes = await pool.query(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES ($1, $2, $3, $4)
       RETURNING id`,
      ["Other User", otherEmail, "hash", "user"]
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

    const eventRes = await pool.query(
      `INSERT INTO events (
        event_code, title, venue, category, event_date,
        ticket_price, total_seats, available_seats, created_by
      )
      VALUES ($1, $2, $3, $4, NOW() + INTERVAL '12 days', $5, $6, $7, $8)
      RETURNING id`,
      [
        `EVT-HIST-${randomUUID()}`,
        "Tech Summit 2026",
        "Bengaluru Expo",
        "conference",
        750,
        100,
        95,
        ownerId,
      ]
    );
    eventId = eventRes.rows[0].id;
    createdEventIds.push(eventId);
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

  test("returns only the authenticated user's bookings with event details", async () => {
    await pool.query(
      `INSERT INTO bookings (user_id, event_id, tickets, total_price, status)
       VALUES
         ($1, $3, 2, 1500.00, 'confirmed'),
         ($2, $3, 3, 2250.00, 'confirmed')`,
      [ownerId, otherId, eventId]
    );

    const response = await request(expressApp)
      .get("/api/bookings/me")
      .set("Authorization", `Bearer ${ownerToken}`);

    expect(response.statusCode).toBe(200);
    expect(response.body.bookings).toHaveLength(1);
    expect(response.body.bookings[0]).toMatchObject({
      tickets: 2,
      status: "confirmed",
      title: "Tech Summit 2026",
      venue: "Bengaluru Expo",
      category: "conference",
    });
    expect(Number(response.body.bookings[0].total_price)).toBe(1500);
    expect(Number(response.body.bookings[0].user_id)).toBe(Number(ownerId));
  });

  test("returns an empty array when the user has no bookings", async () => {
    const response = await request(expressApp)
      .get("/api/bookings/me")
      .set("Authorization", `Bearer ${otherToken}`);

    expect(response.statusCode).toBe(200);
    expect(response.body.bookings).toEqual([]);
  });

  test("rejects unauthenticated requests", async () => {
    const response = await request(expressApp).get("/api/bookings/me");
    expect(response.statusCode).toBe(401);
  });
});
