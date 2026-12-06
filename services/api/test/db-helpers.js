// Copyright © 2026 Trevor Mustatia. All rights reserved.
// Proprietary and confidential. Unauthorized copying, modification,
// distribution, or use of this file, via any medium, is strictly
// prohibited without prior written permission. See the repository's
// LICENSE file for the full terms.

'use strict';

const { pool } = require('../src/db');

/** Wipes test data between tests. Call in a beforeEach, not afterEach --
 *  leaving the last test's data in place after a failure makes it easier
 *  to inspect by hand. */
async function resetDb() {
  await pool.query('TRUNCATE receipts, api_keys, companies RESTART IDENTITY CASCADE');
}

module.exports = { pool, resetDb };
