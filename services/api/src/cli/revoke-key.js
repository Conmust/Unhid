// Copyright © 2026 Trevor Mustatia. All rights reserved.
// Proprietary and confidential. Unauthorized copying, modification,
// distribution, or use of this file, via any medium, is strictly
// prohibited without prior written permission. See the repository's
// LICENSE file for the full terms.

'use strict';

// Revokes an API key by its display prefix (printed by create-company.js
// and shown in `list-keys`).
//
//   npm run revoke-key -- unhid_live_ab12cd

require('dotenv').config();
const { pool } = require('../db');

async function main() {
  const prefix = process.argv[2];
  if (!prefix) {
    console.error('Usage: npm run revoke-key -- <key_prefix>');
    process.exitCode = 1;
    return;
  }

  const { rowCount } = await pool.query(
    `UPDATE api_keys SET revoked_at = now()
     WHERE key_prefix = $1 AND revoked_at IS NULL`,
    [prefix]
  );

  if (rowCount === 0) {
    console.log(`No active key found with prefix "${prefix}".`);
  } else {
    console.log(`Revoked ${rowCount} key(s) with prefix "${prefix}".`);
  }

  await pool.end();
}

main().catch((err) => {
  console.error('[revoke-key] failed:', err);
  process.exit(1);
});
