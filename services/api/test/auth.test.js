// Copyright © 2026 Trevor Mustatia. All rights reserved.
// Proprietary and confidential. Unauthorized copying, modification,
// distribution, or use of this file, via any medium, is strictly
// prohibited without prior written permission. See the repository's
// LICENSE file for the full terms.

'use strict';

const { describe, it, beforeEach, after } = require('node:test');
const assert = require('node:assert/strict');

const { pool, resetDb } = require('./db-helpers');
const { companyForApiKey } = require('../src/auth');
const { generateApiKey } = require('../src/keys');

async function makeCompanyWithKey(name = 'Test Co') {
  const { rows } = await pool.query('INSERT INTO companies (name) VALUES ($1) RETURNING id', [name]);
  const companyId = rows[0].id;
  const key = generateApiKey();
  await pool.query('INSERT INTO api_keys (company_id, key_prefix, key_hash) VALUES ($1, $2, $3)', [
    companyId,
    key.prefix,
    key.hash,
  ]);
  return { companyId, key };
}

describe('companyForApiKey', () => {
  beforeEach(resetDb);
  after(() => pool.end());

  it('resolves a valid key to its company_id', async () => {
    const { companyId, key } = await makeCompanyWithKey();
    assert.equal(await companyForApiKey(pool, key.raw), companyId);
  });

  it('returns null for an unknown key', async () => {
    assert.equal(await companyForApiKey(pool, 'unhid_live_not_a_real_key'), null);
  });

  it('returns null for a revoked key', async () => {
    const { key } = await makeCompanyWithKey();
    await pool.query('UPDATE api_keys SET revoked_at = now() WHERE key_hash = $1', [key.hash]);
    assert.equal(await companyForApiKey(pool, key.raw), null);
  });

  it('returns null for a missing/empty token', async () => {
    assert.equal(await companyForApiKey(pool, null), null);
    assert.equal(await companyForApiKey(pool, ''), null);
  });

  it('keeps two companies keys independent', async () => {
    const a = await makeCompanyWithKey('A');
    const b = await makeCompanyWithKey('B');
    assert.equal(await companyForApiKey(pool, a.key.raw), a.companyId);
    assert.equal(await companyForApiKey(pool, b.key.raw), b.companyId);
  });
});
