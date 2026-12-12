
const pool = require("../src/config/database");

async function clearUsers() {
  await pool.query("DELETE FROM users");
}

module.exports = {
  pool,
  clearUsers,
};
