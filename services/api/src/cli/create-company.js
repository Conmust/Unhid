// Copyright © 2026 Trevor Mustatia. All rights reserved.
// Proprietary and confidential. Unauthorized copying, modification,
// distribution, or use of this file, via any medium, is strictly
// prohibited without prior written permission. See the repository's
// LICENSE file for the full terms.

'use strict';

// Creates a company and issues its first API key.
//
//   npm run create-company -- "Acme Inc"
//
// Prints the raw key exactly once. Only its hash is stored -- if it's
// lost, revoke it (npm run revoke-key -- <prefix>) and issue a new one.

require('dotenv').config();
const { pool } = require('../db');
const { generateApiKey } = require('../keys');

async function main() {
  const name = process.argv[2];
  if (!name) {
    console.error('Usage: npm run create-company -- "<company name>"');
    process.exitCode = 1;
    return;
  }

  const { rows } = await pool.query(
    `INSERT INTO companies (name) VALUES ($1) RETURNING id`,
    [name]
  );
  const companyId = rows[0].id;

  const key = generateApiKey();
  await pool.query(
    `INSERT INTO api_keys (company_id, key_prefix, key_hash) VALUES ($1, $2, $3)`,
    [companyId, key.prefix, key.hash]
  );

  console.log(`Company "${name}" created.`);
  console.log(`  company_id: ${companyId}`);
  console.log(`  API key:    ${key.raw}`);
  console.log('\nThis key will not be shown again -- store it now.');

  await pool.end();
}

main().catch((err) => {
  console.error('[create-company] failed:', err);
  process.exit(1);
});
