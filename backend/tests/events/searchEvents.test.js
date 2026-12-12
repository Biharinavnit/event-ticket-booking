
const { randomUUID } = require("crypto");
const expressApp = require("../../src/app");
const request = require("supertest");
const { pool } = require("../db");

const TEST_DATABASE = "event_ticket_booking_test";
const runId = randomUUID();
const admin = {
  name: "Test Admin",
  email: `event-search-${runId}@example.com`,
};
const events = {
  java: {
    event_code: `EVT-${runId}-201`,
    title: `Java ${runId} Developer Conference`,
    venue: `Noida ${runId}`,
  },
  react: {
    event_code: `EVT-${runId}-202`,
    title: `React Workshop ${runId}`,
    venue: `Delhi ${runId}`,
  },
  past: {
    event_code: `EVT-${runId}-203`,
    title: `JavaScript ${runId} Meetup`,
    venue: `Noida ${runId}`,
  },
};
const eventCodes = Object.values(events).map((event) => event.event_code);

function assertTestDatabase() {
  if (process.env.DB_NAME !== TEST_DATABASE) {
    throw new Error(`Refusing to modify database other than ${TEST_DATABASE}`);
  }
}

async function cleanupTestData() {
  await pool.query(
    "DELETE FROM events WHERE event_code = ANY($1::varchar[])",
    [eventCodes]
  );
  await pool.query("DELETE FROM users WHERE email = $1", [admin.email]);
}

describe("GET /api/events/search - Search Events", () => {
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
      [admin.name, admin.email, "test-hash", "admin"]
    );

    await pool.query(
      `INSERT INTO events (
        event_code, title, venue, event_date,
        ticket_price, total_seats, available_seats, created_by
      )
      VALUES
        ($1, $2, $3, NOW() + INTERVAL '10 days', 499, 100, 100, $4),
        ($5, $6, $7, NOW() + INTERVAL '15 days', 299, 50, 50, $8),
        ($9, $10, $11, NOW() - INTERVAL '5 days', 199, 30, 30, $12)`,
      [
        events.java.event_code,
        events.java.title,
        events.java.venue,
        user.rows[0].id,
        events.react.event_code,
        events.react.title,
        events.react.venue,
        user.rows[0].id,
        events.past.event_code,
        events.past.title,
        events.past.venue,
        user.rows[0].id,
      ]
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

  test("searches upcoming events by title", async () => {
    const response = await request(expressApp)
      .get("/api/events/search")
      .query({ q: `Java ${runId}` });

    expect(response.statusCode).toBe(200);
    expect(response.body.events).toHaveLength(1);
    expect(response.body.events[0].event_code).toBe(events.java.event_code);
  });

  test("searches upcoming events by venue", async () => {
    const response = await request(expressApp)
      .get("/api/events/search")
      .query({ q: `Noida ${runId}` });

    expect(response.statusCode).toBe(200);
    expect(response.body.events).toHaveLength(1);
    expect(response.body.events[0].event_code).toBe(events.java.event_code);
  });

  test("does not return past events in search results", async () => {
    const response = await request(expressApp)
      .get("/api/events/search")
      .query({ q: `JavaScript ${runId}` });

    expect(response.statusCode).toBe(200);
    expect(response.body.events).toHaveLength(0);
  });

  test("returns an empty array when no event matches", async () => {
    const response = await request(expressApp)
      .get("/api/events/search")
      .query({ q: `Python ${runId}` });

    expect(response.statusCode).toBe(200);
    expect(response.body.events).toEqual([]);
  });
});
