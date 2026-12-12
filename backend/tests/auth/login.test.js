const request = require("supertest");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const app = require("../../src/app");
const { pool, clearUsers } = require("../db");

const testUser = {
  name: "Login Test User",
  email: "login-test@example.com",
  password: "CorrectPassword123!",
};

describe("POST /api/auth/login", () => {
  beforeEach(async () => {
    await clearUsers();

    const passwordHash = await bcrypt.hash(testUser.password, 10);
    await pool.query(
      `INSERT INTO users (name, email, password_hash)
       VALUES ($1, $2, $3)`,
      [testUser.name, testUser.email, passwordHash]
    );
  });

  afterAll(async () => {
    await pool.end();
  });

  test("should log in with a valid email and password", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({
        email: testUser.email,
        password: testUser.password,
      });

    expect(response.statusCode).toBe(200);
    expect(response.body.message).toBe("Login successful");
    expect(typeof response.body.token).toBe("string");
    expect(response.body.token).not.toBe("");

    const decodedToken = jwt.verify(
      response.body.token,
      process.env.JWT_SECRET
    );

    expect(response.body.user).toEqual(
      expect.objectContaining({
        id: expect.anything(),
        name: testUser.name,
        email: testUser.email,
        role: "user",
      })
    );
    expect(decodedToken).toMatchObject({
      id: response.body.user.id,
      role: response.body.user.role,
    });
    expect(response.body.user).not.toHaveProperty("password_hash");
  });

  test("should return 400 when email is missing", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({
        password: testUser.password,
      });

    expect(response.statusCode).toBe(400);
  });

  test("should return 400 when password is missing", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({
        email: testUser.email,
      });

    expect(response.statusCode).toBe(400);
  });

  test("should return 400 for an invalid email format", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({
        email: "invalid-email",
        password: testUser.password,
      });

    expect(response.statusCode).toBe(400);
  });

  test("should return 400 when password is empty", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({
        email: testUser.email,
        password: "",
      });

    expect(response.statusCode).toBe(400);
  });

  test("should return 401 when the email does not exist", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({
        email: "unknown@example.com",
        password: testUser.password,
      });

    expect(response.statusCode).toBe(401);
  });

  test("should return 401 when the password is incorrect", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({
        email: testUser.email,
        password: "WrongPassword123!",
      });

    expect(response.statusCode).toBe(401);
  });
});