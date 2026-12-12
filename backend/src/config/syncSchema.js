const fs = require("fs");
const path = require("path");
const dotenv = require("dotenv");
const { Client } = require("pg");

async function syncDatabase(envFilePath) {
  if (!fs.existsSync(envFilePath)) return;

  const envConfig = dotenv.parse(fs.readFileSync(envFilePath));
  const client = new Client({
    host: envConfig.DB_HOST,
    port: Number(envConfig.DB_PORT),
    database: envConfig.DB_NAME,
    user: envConfig.DB_USER,
    password: envConfig.DB_PASSWORD,
  });

  await client.connect();
  try {
    const schemaSql = fs.readFileSync(
      path.resolve(__dirname, "schema.sql"),
      "utf8"
    );
    await client.query(schemaSql);
    await client.query(`
      ALTER TABLE events
      ADD COLUMN IF NOT EXISTS category VARCHAR(50) NOT NULL DEFAULT 'other';
    `);
    console.log(`Synced schema for ${envConfig.DB_NAME}`);
  } finally {
    await client.end();
  }
}

async function main() {
  const backendRoot = path.resolve(__dirname, "../..");
  await syncDatabase(path.join(backendRoot, ".env"));
  await syncDatabase(path.join(backendRoot, ".env.test"));
}

if (require.main === module) {
  main().catch((error) => {
    console.error("Schema sync failed:", error.message);
    process.exit(1);
  });
}

module.exports = { syncDatabase };
