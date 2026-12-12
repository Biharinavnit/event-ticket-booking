
const express = require("express");
const request = require("supertest");
const jwt = require("jsonwebtoken");
const authMiddleware = require("../../src/middleware/authMiddleware");

const app = express();

app.get("/protected", authMiddleware, (req, res) => {
  res.status(200).json({
    message: "Protected route accessed",
    user: req.user,
  });
});

// Helper function to generate JWT tokens for testing.
const createToken = (options = {}) =>
  jwt.sign(
    { id: 1, role: "user" },
    process.env.JWT_SECRET,
    options
  );

describe("JWT authentication middleware", () => {
  test("allows access with a valid JWT", async () => {
    const token = createToken({ expiresIn: "1h" });

    const response = await request(app)
      .get("/protected")
      .set("Authorization", `Bearer ${token}`);

    expect(response.statusCode).toBe(200);
    expect(response.body.message).toBe("Protected route accessed");
    expect(response.body.user).toMatchObject({ id: 1, role: "user" });
  });

  test("returns 401 when the Authorization header is missing", async () => {
    const response = await request(app)
      .get("/protected");

    expect(response.statusCode).toBe(401);
  });

  test("returns 401 when the JWT is invalid", async () => {
    const response = await request(app)
      .get("/protected")
      .set("Authorization", "Bearer invalid-token");

    expect(response.statusCode).toBe(401);
  });

  test("returns 401 when the JWT has expired", async () => {
    const token = createToken({ expiresIn: "-1s" });

    const response = await request(app)
      .get("/protected")
      .set("Authorization", `Bearer ${token}`);

    expect(response.statusCode).toBe(401);
  });

  test("returns 401 when the Authorization header is malformed", async () => {
    const response = await request(app)
      .get("/protected")
      .set("Authorization", "Bearer");

    expect(response.statusCode).toBe(401);
  });
});
