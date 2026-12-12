
const expressApp = require("../../src/app");
const request = require("supertest");
const jwt = require("jsonwebtoken");
const { pool } = require("../db");

let adminId;
let adminToken;

describe("POST /api/events - Create Event", () => {
  // Verify that tests use the test database
  beforeAll(() => {
    expect(process.env.DB_NAME).toBe("event_ticket_booking_test");
  });

  // Run before every test
  beforeEach(async () => {
    await pool.query("DELETE FROM events");
    await pool.query("DELETE FROM users");

    const result = await pool.query(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES ($1, $2, $3, $4)
       RETURNING id`,
      ["Test Admin", "admin@example.com", "test-hash", "admin"]
    );

    adminId = result.rows[0].id;

    adminToken = jwt.sign(
      { id: adminId, role: "admin" },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );
  });

  // Clean database and close connection after all tests
  afterAll(async () => {
    await pool.query("DELETE FROM events");
    await pool.query("DELETE FROM users");
    await pool.end();
  });

  // TEST 1: Successful event creation
  test("creates an event when an authenticated admin submits valid data", async () => {
    const eventData = {
      event_code: "EVT001",
      title: "JavaScript Developer Conference",
      description: "A developer conference",
      venue: "Noida",
      category: "conference",
      event_date: "2099-06-15T10:00:00Z",
      ticket_price: 499,
      total_seats: 100,
    };

    const response = await request(expressApp)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send(eventData);

    expect(response.statusCode).toBe(201);

    expect(response.body.event).toMatchObject({
      event_code: "EVT001",
      title: "JavaScript Developer Conference",
      venue: "Noida",
      category: "conference",
      total_seats: 100,
      available_seats: 100,
    });

    const databaseResult = await pool.query(
      "SELECT * FROM events WHERE event_code = $1",
      ["EVT001"]
    );

    expect(databaseResult.rows).toHaveLength(1);
    expect(Number(databaseResult.rows[0].created_by)).toBe(Number(adminId));
  });

  // TEST 2: Reject unauthenticated users
  test("rejects event creation without authentication", async () => {
    const response = await request(expressApp)
      .post("/api/events")
      .send({
        event_code: "EVT002",
        title: "Test Event",
        venue: "Noida",
        event_date: "2099-06-15T10:00:00Z",
        ticket_price: 499,
        total_seats: 100,
      });

    expect(response.statusCode).toBe(401);
  });

  // TEST 3: Reject normal users
  test("rejects event creation by a normal user", async () => {
    const userToken = jwt.sign(
      { id: adminId, role: "user" },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );

    const response = await request(expressApp)
      .post("/api/events")
      .set("Authorization", `Bearer ${userToken}`)
      .send({
        event_code: "EVT003",
        title: "Test Event",
        venue: "Noida",
        event_date: "2099-06-15T10:00:00Z",
        ticket_price: 499,
        total_seats: 100,
      });

    expect(response.statusCode).toBe(403);
  });

  // TEST 4: Reject missing fields
  test("rejects an event with missing required fields", async () => {
    const response = await request(expressApp)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        event_code: "EVT004",
      });

    expect(response.statusCode).toBe(400);
  });

  // TEST 5: Reject negative ticket price
  test("rejects a negative ticket price", async () => {
    const response = await request(expressApp)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        event_code: "EVT005",
        title: "Test Event",
        venue: "Noida",
        event_date: "2099-06-15T10:00:00Z",
        ticket_price: -100,
        total_seats: 100,
      });

    expect(response.statusCode).toBe(400);
  });

  // TEST 6: Reject zero total seats
  test("rejects zero total seats", async () => {
    const response = await request(expressApp)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        event_code: "EVT006",
        title: "Test Event",
        venue: "Noida",
        event_date: "2099-06-15T10:00:00Z",
        ticket_price: 499,
        total_seats: 0,
      });

    expect(response.statusCode).toBe(400);
  });

  // TEST 7: Reject duplicate event codes
  test("rejects duplicate event codes", async () => {
    const eventData = {
      event_code: "EVT007",
      title: "Test Event",
      venue: "Noida",
      event_date: "2099-06-15T10:00:00Z",
      ticket_price: 499,
      total_seats: 100,
    };

    const firstResponse = await request(expressApp)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send(eventData);

    const secondResponse = await request(expressApp)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send(eventData);

    expect(firstResponse.statusCode).toBe(201);
    expect(secondResponse.statusCode).toBe(409);
  });

  // TEST 8: Reject invalid event dates
  test("rejects an invalid event date", async () => {
    const response = await request(expressApp)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        event_code: "EVT008",
        title: "Test Event",
        venue: "Noida",
        event_date: "invalid-date",
        ticket_price: 499,
        total_seats: 100,
      });

    expect(response.statusCode).toBe(400);
  });

  // TEST 9: Reject decimal seat counts
  test("rejects decimal total seats", async () => {
    const response = await request(expressApp)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        event_code: "EVT009",
        title: "Test Event",
        venue: "Noida",
        event_date: "2099-06-15T10:00:00Z",
        ticket_price: 499,
        total_seats: 10.5,
      });

    expect(response.statusCode).toBe(400);
  });

  // TEST 10: Reject empty event titles
  test("rejects an empty event title", async () => {
    const response = await request(expressApp)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        event_code: "EVT010",
        title: "   ",
        venue: "Noida",
        event_date: "2099-06-15T10:00:00Z",
        ticket_price: 499,
        total_seats: 100,
      });

    expect(response.statusCode).toBe(400);
  });

  // TEST 11: Reject empty ticket prices
  test("rejects an empty ticket price", async () => {
    const response = await request(expressApp)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        event_code: "EVT011",
        title: "Test Event",
        venue: "Noida",
        event_date: "2099-06-15T10:00:00Z",
        ticket_price: "",
        total_seats: 100,
      });

    expect(response.statusCode).toBe(400);
  });

  // TEST 12: Reject blank category when provided
  test("rejects an empty category string when provided", async () => {
    const response = await request(expressApp)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        event_code: "EVT012",
        title: "Test Event",
        venue: "Noida",
        category: "   ",
        event_date: "2099-06-15T10:00:00Z",
        ticket_price: 499,
        total_seats: 100,
      });

    expect(response.statusCode).toBe(400);
  });
});
