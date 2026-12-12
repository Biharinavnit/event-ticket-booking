
const express = require("express");
const request = require("supertest");
const jwt = require("jsonwebtoken");
const authMiddleware = require("../../src/middleware/authMiddleware");
const authorizeRoles = require("../../src/middleware/authorizeRoles");

const app = express();

app.get(
  "/admin",
  authMiddleware,
  authorizeRoles("admin"),
  (req, res) => {
    res.status(200).json({ message: "Admin access granted" });
  }
);

const createToken = (role) =>
  jwt.sign(
    { id: 1, role },
    process.env.JWT_SECRET,
    { expiresIn: "1h" }
  );

describe("Role-based authorization middleware", () => {
  test("allows admin users to access admin routes", async () => {
    const token = createToken("admin");

    const response = await request(app)
      .get("/admin")
      .set("Authorization", `Bearer ${token}`);

    expect(response.statusCode).toBe(200);
  });

  test("denies normal users access to admin routes", async () => {
    const token = createToken("user");

    const response = await request(app)
      .get("/admin")
      .set("Authorization", `Bearer ${token}`);

    expect(response.statusCode).toBe(403);
  });

  test("denies unauthenticated users access to admin routes", async () => {
    const response = await request(app).get("/admin");

    expect(response.statusCode).toBe(401);
  });
});
