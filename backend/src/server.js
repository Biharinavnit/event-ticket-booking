const path = require("path");
require("dotenv").config({
  path: path.resolve(__dirname, "../.env"),
});

const app = require("./app");
const pool = require("./config/database");

const PORT = Number(process.env.PORT) || 5001;

let server;

async function startServer() {
  try {
    await pool.query("SELECT 1");
    console.log("PostgreSQL connection verified");

    server = app.listen(PORT, () => {
      console.log(`Server listening on http://localhost:${PORT}`);
    });

    server.on("error", (error) => {
      if (error.code === "EADDRINUSE") {
        console.error(
          `Port ${PORT} is already in use. Update PORT in backend/.env and try again.`
        );
      } else {
        console.error("Server error:", error.message);
      }
      process.exit(1);
    });
  } catch (error) {
    console.error("Failed to start server:", error.message);
    process.exit(1);
  }
}

async function shutdown(signal) {
  console.log(`Received ${signal}, shutting down gracefully...`);
  if (server) {
    server.close(async () => {
      await pool.end();
      process.exit(0);
    });
  } else {
    await pool.end();
    process.exit(0);
  }
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

startServer();
