// Copyright © 2026 Trevor Mustatia. All rights reserved.
// Proprietary and confidential. Unauthorized copying, modification,
// distribution, or use of this file, via any medium, is strictly
// prohibited without prior written permission. See the repository's
// LICENSE file for the full terms.

'use strict';

require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { pool } = require('./db');

async function main() {
  const dir = path.join(__dirname, '..', 'migrations');
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.sql')).sort();

  for (const file of files) {
    const sql = fs.readFileSync(path.join(dir, file), 'utf8');
    console.log(`[migrate] applying ${file}`);
    await pool.query(sql);
  }

  console.log('[migrate] done');
  await pool.end();
}

main().catch((err) => {
  console.error('[migrate] failed:', err);
  process.exit(1);
});
