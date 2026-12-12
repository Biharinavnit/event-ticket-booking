const expressApp = require("../../src/app");
const request = require("supertest");

describe("App Hardening - Health, CORS, 404, and Error Middleware", () => {
  test("GET /api/health returns 200 ok", async () => {
    const response = await request(expressApp).get("/api/health");

    expect(response.statusCode).toBe(200);
    expect(response.body).toEqual({ status: "ok" });
  });

  test("sets CORS headers for allowed frontend origin", async () => {
    const response = await request(expressApp)
      .get("/api/health")
      .set("Origin", "http://localhost:5173");

    expect(response.statusCode).toBe(200);
    expect(response.headers["access-control-allow-origin"]).toBe(
      "http://localhost:5173"
    );
  });

  test("returns 400 JSON for malformed JSON request bodies", async () => {
    const response = await request(expressApp)
      .post("/api/auth/login")
      .set("Content-Type", "application/json")
      .send('{"email": "bad-json"');

    expect(response.statusCode).toBe(400);
    expect(response.body).toEqual({
      message: "Invalid JSON payload",
    });
  });

  test("returns 404 JSON for unknown routes", async () => {
    const response = await request(expressApp).get("/api/unknown-endpoint");

    expect(response.statusCode).toBe(404);
    expect(response.body.message).toMatch(/Route not found/i);
  });
});
