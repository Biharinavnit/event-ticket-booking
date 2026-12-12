
const path = require("path");
const dotenv = require("dotenv");

// Load test database configuration before importing the database pool.
dotenv.config({
  path: path.resolve(__dirname, "../.env.test"),
  override: true,
});
