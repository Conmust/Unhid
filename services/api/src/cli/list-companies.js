// Copyright © 2026 Trevor Mustatia. All rights reserved.
// Proprietary and confidential. Unauthorized copying, modification,
// distribution, or use of this file, via any medium, is strictly
// prohibited without prior written permission. See the repository's
// LICENSE file for the full terms.

'use strict';

// Lists companies and their API keys (by prefix only -- raw keys are never
// stored, so a lost key can't be recovered, only revoked and reissued).
//
//   npm run list-companies

require('dotenv').config();
const { pool } = require('../db');

async function main() {
  const { rows } = await pool.query(`
    SELECT c.id AS company_id, c.name, k.key_prefix, k.created_at, k.revoked_at
    FROM companies c
    LEFT JOIN api_keys k ON k.company_id = c.id
    ORDER BY c.created_at, k.created_at
  `);

  if (rows.length === 0) {
    console.log('No companies yet. Create one with: npm run create-company -- "<name>"');
  } else {
    for (const r of rows) {
      const status = r.revoked_at ? 'revoked' : 'active';
      console.log(`${r.name}  (${r.company_id})`);
      if (r.key_prefix) console.log(`  key: ${r.key_prefix}...  [${status}]`);
    }
  }

  await pool.end();
}

main().catch((err) => {
  console.error('[list-companies] failed:', err);
  process.exit(1);
});
