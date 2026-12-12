
const request = require("supertest");
const app = require("../../src/app");

describe("User Registration API", () => {

  test("should register a new user successfully", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({
        name: "Navnit",
        email: "navnit@example.com",
        password: "Navnit@123"
      });

    expect(response.statusCode).toBe(201);
    expect(response.body).toHaveProperty("user");
  });

  test("should reject registration with missing fields", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({
        email: "navnit@example.com"
      });

    expect(response.statusCode).toBe(400);
  });

  test("should reject an invalid email address", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({
        name: "Navnit",
        email: "invalid-email",
        password: "Navnit@123"
      });

    expect(response.statusCode).toBe(400);
  });

  test("should reject a duplicate email address", async () => {
    // This test will be fully integrated with the
    // database-backed test setup in the next stage.
    const response = await request(app)
      .post("/api/auth/register")
      .send({
        name: "Another User",
        email: "navnit@example.com",
        password: "Another@123"
      });

    expect(response.statusCode).toBe(409);
  });

});
