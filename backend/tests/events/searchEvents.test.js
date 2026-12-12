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
    category: "conference",
  },
  react: {
    event_code: `EVT-${runId}-202`,
    title: `React Workshop ${runId}`,
    venue: `Delhi ${runId}`,
    category: "workshop",
  },
  concert: {
    event_code: `EVT-${runId}-204`,
    title: `Indie Night ${runId}`,
    venue: `Mumbai ${runId}`,
    category: "concert",
  },
  past: {
    event_code: `EVT-${runId}-203`,
    title: `JavaScript ${runId} Meetup`,
    venue: `Noida ${runId}`,
    category: "conference",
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
  let day10Date;
  let day15Date;
  let day25Date;

  beforeAll(() => {
    assertTestDatabase();
  });

  beforeEach(async () => {
    assertTestDatabase();
    await cleanupTestData();

    const now = Date.now();
    day10Date = new Date(now + 10 * 24 * 60 * 60 * 1000);
    day15Date = new Date(now + 15 * 24 * 60 * 60 * 1000);
    day25Date = new Date(now + 25 * 24 * 60 * 60 * 1000);
    const pastDate = new Date(now - 5 * 24 * 60 * 60 * 1000);

    const user = await pool.query(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES ($1, $2, $3, $4)
       RETURNING id`,
      [admin.name, admin.email, "test-hash", "admin"]
    );
    const userId = user.rows[0].id;

    await pool.query(
      `INSERT INTO events (
        event_code, title, venue, category, event_date,
        ticket_price, total_seats, available_seats, created_by
      )
      VALUES
        ($1, $2, $3, $4, $5, 499, 100, 100, $6),
        ($7, $8, $9, $10, $11, 299, 50, 50, $6),
        ($12, $13, $14, $15, $16, 999, 200, 200, $6),
        ($17, $18, $19, $20, $21, 199, 30, 30, $6)`,
      [
        events.java.event_code,
        events.java.title,
        events.java.venue,
        events.java.category,
        day10Date,
        userId,
        events.react.event_code,
        events.react.title,
        events.react.venue,
        events.react.category,
        day15Date,
        events.concert.event_code,
        events.concert.title,
        events.concert.venue,
        events.concert.category,
        day25Date,
        events.past.event_code,
        events.past.title,
        events.past.venue,
        events.past.category,
        pastDate,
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

  test("filters upcoming events by category without requiring q", async () => {
    const response = await request(expressApp)
      .get("/api/events/search")
      .query({ category: "concert" });

    expect(response.statusCode).toBe(200);
    const matchingCodes = response.body.events.map((e) => e.event_code);
    expect(matchingCodes).toContain(events.concert.event_code);
    expect(matchingCodes).not.toContain(events.java.event_code);
    expect(matchingCodes).not.toContain(events.react.event_code);
  });

  test("filters upcoming events by date range", async () => {
    const startDate = new Date(day10Date.getTime() + 24 * 60 * 60 * 1000).toISOString();
    const endDate = new Date(day15Date.getTime() + 24 * 60 * 60 * 1000).toISOString();

    const response = await request(expressApp)
      .get("/api/events/search")
      .query({ q: runId, startDate, endDate });

    expect(response.statusCode).toBe(200);
    expect(response.body.events).toHaveLength(1);
    expect(response.body.events[0].event_code).toBe(events.react.event_code);
  });

  test("filters upcoming events by price range", async () => {
    const response = await request(expressApp)
      .get("/api/events/search")
      .query({ q: runId, minPrice: 400, maxPrice: 700 });

    expect(response.statusCode).toBe(200);
    expect(response.body.events).toHaveLength(1);
    expect(response.body.events[0].event_code).toBe(events.java.event_code);
  });

  test("combines keyword, category, date range, and price range filters", async () => {
    const response = await request(expressApp)
      .get("/api/events/search")
      .query({
        q: runId,
        category: "concert",
        minPrice: 800,
        maxPrice: 1200,
        startDate: day15Date.toISOString(),
      });

    expect(response.statusCode).toBe(200);
    expect(response.body.events).toHaveLength(1);
    expect(response.body.events[0].event_code).toBe(events.concert.event_code);
  });

  test.each([
    ["invalid startDate", { startDate: "not-a-date" }],
    ["invalid endDate", { endDate: "not-a-date" }],
    ["startDate after endDate", { startDate: "2099-12-20", endDate: "2099-12-10" }],
    ["invalid minPrice", { minPrice: "abc" }],
    ["negative maxPrice", { maxPrice: -5 }],
    ["minPrice greater than maxPrice", { minPrice: 500, maxPrice: 100 }],
  ])("returns 400 for %s", async (_label, query) => {
    const response = await request(expressApp)
      .get("/api/events/search")
      .query(query);

    expect(response.statusCode).toBe(400);
  });
});
