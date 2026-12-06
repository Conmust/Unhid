// Copyright © 2026 Trevor Mustatia. All rights reserved.
// Proprietary and confidential. Unauthorized copying, modification,
// distribution, or use of this file, via any medium, is strictly
// prohibited without prior written permission. See the repository's
// LICENSE file for the full terms.

'use strict';

const { hashApiKey } = require('./keys');

/**
 * Looks up the company_id for a bearer token against the api_keys table.
 * Returns null for a missing, unknown, or revoked key.
 */
async function companyForApiKey(pg, token) {
  if (!token) return null;

  const hash = hashApiKey(token);
  const { rows } = await pg.query(
    `SELECT company_id FROM api_keys WHERE key_hash = $1 AND revoked_at IS NULL`,
    [hash]
  );

  return rows[0]?.company_id ?? null;
}

module.exports = { companyForApiKey };
