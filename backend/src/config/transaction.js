const pool = require("./database");

/**
 * Runs an async operation inside a PostgreSQL transaction, committing on
 * success and rolling back on error while always releasing the client.
 */
async function withTransaction(work) {
  const client = await pool.connect();
  let transactionStarted = false;

  try {
    await client.query("BEGIN");
    transactionStarted = true;

    const result = await work(client);

    await client.query("COMMIT");
    transactionStarted = false;

    return result;
  } catch (error) {
    if (transactionStarted) {
      try {
        await client.query("ROLLBACK");
      } catch (rollbackError) {
        console.error("Transaction rollback error:", rollbackError.message);
      }
    }
    throw error;
  } finally {
    client.release();
  }
}

module.exports = { withTransaction };
