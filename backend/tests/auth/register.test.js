
const request = require("supertest");
const app = require("../../src/app");
const { pool, clearUsers } = require("../db");

describe("POST /api/auth/register", () => {
  beforeEach(async () => {
    await clearUsers();
  });

  afterAll(async () => {
    await pool.end();
  });

  test("should register a user with valid details", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({
        name: "Test User",
        email: "test@example.com",
        password: "Password123!",
      });

    expect(response.statusCode).toBe(201);
    expect(response.body.user).toBeDefined();
    expect(response.body.user.email).toBe("test@example.com");
    expect(response.body.user.password).toBeUndefined();
    expect(response.body.user.password_hash).toBeUndefined();

    const result = await pool.query(
      "SELECT * FROM users WHERE email = $1",
      ["test@example.com"]
    );

    expect(result.rows).toHaveLength(1);
    expect(result.rows[0].password_hash).not.toBe("Password123!");
  });

  test("should return 400 when required fields are missing", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({
        name: "Test User",
      });

    expect(response.statusCode).toBe(400);
  });

  test("should return 400 for an invalid email", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({
        name: "Test User",
        email: "invalid-email",
        password: "Password123!",
      });

    expect(response.statusCode).toBe(400);
  });

  test("should trim and lowercase email before validating and registering", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({
        name: "Test User",
        email: "  TEST@EXAMPLE.COM  ",
        password: "Password123!",
      });

    expect(response.statusCode).toBe(201);
    expect(response.body.user.email).toBe("test@example.com");
  });

  test("should return 400 when name is empty after trimming", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({
        name: "   ",
        email: "test@example.com",
        password: "Password123!",
      });

    expect(response.statusCode).toBe(400);
  });

  test.each(["name", "email", "password"])(
    "should return 400 when %s is not a string",
    async (field) => {
      const body = {
        name: "Test User",
        email: "test@example.com",
        password: "Password123!",
      };
      body[field] = 123;

      const response = await request(app)
        .post("/api/auth/register")
        .send(body);

      expect(response.statusCode).toBe(400);
    }
  );

  test.each([
    ["an absent body", (requestBuilder) => requestBuilder],
    [
      "a null body",
      (requestBuilder) =>
        requestBuilder.set("Content-Type", "application/json").send("null"),
    ],
    ["an array body", (requestBuilder) => requestBuilder.send([])],
  ])("should return 400 for %s", async (_description, sendBody) => {
    const response = await sendBody(
      request(app).post("/api/auth/register")
    );

    expect(response.statusCode).toBe(400);
  });

  test("should return 409 when email already exists", async () => {
    await pool.query(
      `INSERT INTO users (name, email, password_hash)
       VALUES ($1, $2, $3)`,
      ["Existing User", "existing@example.com", "test-hash"]
    );

    const response = await request(app)
      .post("/api/auth/register")
      .send({
        name: "Another User",
        email: "existing@example.com",
        password: "Password123!",
      });

    expect(response.statusCode).toBe(409);
  });
});
