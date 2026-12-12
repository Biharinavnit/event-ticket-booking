require("dotenv").config();

const bcrypt = require("bcryptjs");
const pool = require("./database");

const DEFAULT_ADMIN = {
  name: process.env.SEED_ADMIN_NAME || "EventPulse Admin",
  email: (process.env.SEED_ADMIN_EMAIL || "admin@eventpulse.local")
    .trim()
    .toLowerCase(),
  password: process.env.SEED_ADMIN_PASSWORD || "Admin@12345",
};

const SAMPLE_EVENTS = [
  {
    event_code: "EVT-CONF-2026",
    title: "Full-Stack Developer Summit 2026",
    description:
      "Hands-on workshops covering Node.js, PostgreSQL concurrency, and React architecture.",
    venue: "India Expo Centre, Noida",
    category: "conference",
    daysFromNow: 12,
    ticket_price: 999,
    total_seats: 150,
  },
  {
    event_code: "EVT-MUSIC-2026",
    title: "Midnight Indie Music Festival",
    description:
      "Live performances by top indie bands with open-air stage lighting and food stalls.",
    venue: "JLN Stadium, New Delhi",
    category: "concert",
    daysFromNow: 20,
    ticket_price: 1499,
    total_seats: 300,
  },
  {
    event_code: "EVT-SPRT-2026",
    title: "City Premier Night Marathon",
    description:
      "10K and Half-Marathon under floodlights with hydration zones and finisher medals.",
    venue: "Marine Drive, Mumbai",
    category: "sports",
    daysFromNow: 30,
    ticket_price: 699,
    total_seats: 200,
  },
];

async function seedAdminAndSampleEvents() {
  const passwordHash = await bcrypt.hash(DEFAULT_ADMIN.password, 10);

  const userRes = await pool.query(
    `INSERT INTO users (name, email, password_hash, role)
     VALUES ($1, $2, $3, 'admin')
     ON CONFLICT (email) DO UPDATE
       SET name = EXCLUDED.name,
           password_hash = EXCLUDED.password_hash,
           role = 'admin'
     RETURNING id, name, email, role`,
    [DEFAULT_ADMIN.name, DEFAULT_ADMIN.email, passwordHash]
  );

  const adminUser = userRes.rows[0];
  let seededEvents = 0;

  for (const item of SAMPLE_EVENTS) {
    const eventDate = new Date(
      Date.now() + item.daysFromNow * 24 * 60 * 60 * 1000
    );

    const insertRes = await pool.query(
      `INSERT INTO events (
        event_code, title, description, venue, category,
        event_date, ticket_price, total_seats, available_seats, created_by
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $8, $9)
      ON CONFLICT (event_code) DO NOTHING
      RETURNING id`,
      [
        item.event_code,
        item.title,
        item.description,
        item.venue,
        item.category,
        eventDate,
        item.ticket_price,
        item.total_seats,
        adminUser.id,
      ]
    );

    if (insertRes.rows.length > 0) {
      seededEvents += 1;
    }
  }

  console.log("Seeded admin user:", adminUser.email, `(role: ${adminUser.role})`);
  console.log("Sample events inserted:", seededEvents);
}

if (require.main === module) {
  seedAdminAndSampleEvents()
    .then(async () => {
      await pool.end();
      process.exit(0);
    })
    .catch(async (error) => {
      console.error("Seed failed:", error.message);
      await pool.end();
      process.exit(1);
    });
}

module.exports = { seedAdminAndSampleEvents };
