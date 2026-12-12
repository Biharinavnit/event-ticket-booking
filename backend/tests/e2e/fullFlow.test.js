const { randomUUID } = require("crypto");
const bcrypt = require("bcryptjs");
const request = require("supertest");
const expressApp = require("../../src/app");
const { pool } = require("../db");

const TEST_DATABASE = "event_ticket_booking_test";
const runId = randomUUID();
const adminEmail = `e2e-admin-${runId}@example.com`;
const userEmail = `e2e-user-${runId}@example.com`;
const eventCode = `EVT-E2E-${runId.slice(0, 8)}`;

function assertTestDatabase() {
  if (process.env.DB_NAME !== TEST_DATABASE) {
    throw new Error(`Refusing to modify database other than ${TEST_DATABASE}`);
  }
}

async function cleanupTestData() {
  await pool.query(
    `DELETE FROM bookings
     WHERE user_id IN (SELECT id FROM users WHERE email = ANY($1::varchar[]))`,
    [[adminEmail, userEmail]]
  );
  await pool.query("DELETE FROM events WHERE event_code = $1", [eventCode]);
  await pool.query(
    "DELETE FROM users WHERE email = ANY($1::varchar[])",
    [[adminEmail, userEmail]]
  );
}

describe("Complete End-to-End Application Flow", () => {
  beforeAll(async () => {
    assertTestDatabase();
    await cleanupTestData();

    const adminHash = await bcrypt.hash("AdminPass@123", 10);
    await pool.query(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES ($1, $2, $3, 'admin')`,
      ["E2E Admin", adminEmail, adminHash]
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

  test("executes full Admin + User journey end-to-end with seat & rule integrity", async () => {
    // 1. Admin logs in
    const adminLoginRes = await request(expressApp)
      .post("/api/auth/login")
      .send({ email: adminEmail, password: "AdminPass@123" });
    expect(adminLoginRes.statusCode).toBe(200);
    expect(adminLoginRes.body.user.role).toBe("admin");
    const adminToken = adminLoginRes.body.token;

    // 2. Admin creates an upcoming event
    const createRes = await request(expressApp)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        event_code: eventCode,
        title: "E2E Symphony Night",
        description: "Orchestral showcase",
        venue: "NCPA Mumbai",
        category: "concert",
        event_date: "2099-08-15T19:00:00Z",
        ticket_price: 800,
        total_seats: 10,
      });
    expect(createRes.statusCode).toBe(201);
    const eventId = createRes.body.event.id;

    // 3. New user registers and logs in
    const registerRes = await request(expressApp)
      .post("/api/auth/register")
      .send({
        name: "E2E User",
        email: userEmail,
        password: "UserPass@123",
      });
    expect(registerRes.statusCode).toBe(201);
    expect(registerRes.body.user.role).toBe("user");

    const userLoginRes = await request(expressApp)
      .post("/api/auth/login")
      .send({ email: userEmail, password: "UserPass@123" });
    expect(userLoginRes.statusCode).toBe(200);
    const userToken = userLoginRes.body.token;

    // 4. User browses & searches events
    const listRes = await request(expressApp).get("/api/events");
    expect(listRes.statusCode).toBe(200);
    expect(listRes.body.events.some((e) => e.id === eventId)).toBe(true);

    const searchRes = await request(expressApp)
      .get("/api/events/search")
      .query({ q: "Symphony", category: "concert", minPrice: 500, maxPrice: 1000 });
    expect(searchRes.statusCode).toBe(200);
    expect(searchRes.body.events.some((e) => e.id === eventId)).toBe(true);

    // 5. User books 3 tickets
    const bookRes = await request(expressApp)
      .post(`/api/events/${eventId}/book`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({ tickets: 3 });
    expect(bookRes.statusCode).toBe(201);
    expect(Number(bookRes.body.booking.total_price)).toBe(2400);
    expect(bookRes.body.available_seats).toBe(7);
    const bookingId = bookRes.body.booking.id;

    // 6. User views their booking history
    const myBookingsRes = await request(expressApp)
      .get("/api/bookings/me")
      .set("Authorization", `Bearer ${userToken}`);
    expect(myBookingsRes.statusCode).toBe(200);
    expect(myBookingsRes.body.bookings).toHaveLength(1);
    expect(myBookingsRes.body.bookings[0]).toMatchObject({
      id: bookingId,
      tickets: 3,
      status: "confirmed",
      event_code: eventCode,
    });

    // 7. Admin adds 10 more seats (7 + 10 = 17 available, 20 total)
    const addSeatsRes = await request(expressApp)
      .post(`/api/events/${eventId}/add-seats`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ seats: 10 });
    expect(addSeatsRes.statusCode).toBe(200);
    expect(addSeatsRes.body.event.total_seats).toBe(20);
    expect(addSeatsRes.body.event.available_seats).toBe(17);

    // 8. Admin updates the event details while preserving sold seats (3 sold)
    const updateRes = await request(expressApp)
      .put(`/api/events/${eventId}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        event_code: eventCode,
        title: "E2E Symphony Gala",
        description: "Updated orchestral showcase",
        venue: "NCPA Mumbai",
        category: "concert",
        event_date: "2099-08-15T19:00:00Z",
        ticket_price: 950,
        total_seats: 20,
      });
    expect(updateRes.statusCode).toBe(200);
    expect(updateRes.body.event.available_seats).toBe(17);

    // 9. User cancels booking -> seats restored (17 + 3 = 20)
    const cancelRes = await request(expressApp)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set("Authorization", `Bearer ${userToken}`);
    expect(cancelRes.statusCode).toBe(200);
    expect(cancelRes.body.booking.status).toBe("cancelled");
    expect(cancelRes.body.available_seats).toBe(20);

    // 10. Deleting an event with historical bookings is blocked cleanly (409)
    const deleteBlockedRes = await request(expressApp)
      .delete(`/api/events/${eventId}`)
      .set("Authorization", `Bearer ${adminToken}`);
    expect(deleteBlockedRes.statusCode).toBe(409);
  });
});
