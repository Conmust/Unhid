'use strict';

const { pool } = require('../src/db');

/** Wipes test data between tests. Call in a beforeEach, not afterEach --
 *  leaving the last test's data in place after a failure makes it easier
 *  to inspect by hand. */
async function resetDb() {
  await pool.query('TRUNCATE receipts, api_keys, companies RESTART IDENTITY CASCADE');
}

module.exports = { pool, resetDb };
