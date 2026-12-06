// Copyright © 2026 Trevor Mustatia. All rights reserved.
// Proprietary and confidential. Unauthorized copying, modification,
// distribution, or use of this file, via any medium, is strictly
// prohibited without prior written permission. See the repository's
// LICENSE file for the full terms.

'use strict';

const { describe, it, before, beforeEach, after } = require('node:test');
const assert = require('node:assert/strict');

const { pool, resetDb } = require('./db-helpers');
const { buildApp } = require('../src/app');
const { generateApiKey } = require('../src/keys');

let app;

async function makeCompanyWithKey(name = 'Routes Test Co') {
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

describe('routes', () => {
  before(async () => {
    app = await buildApp({ pgPool: pool, logger: false });
    await app.ready();
  });

  beforeEach(resetDb);

  after(async () => {
    await app.close();
    await pool.end();
  });

  describe('POST /v0/receipts', () => {
    it('rejects a missing API key', async () => {
      const res = await app.inject({
        method: 'POST',
        url: '/v0/receipts',
        payload: {
          receipts: [
            { user_id: 'u1', field: 'email', purpose: 'signup', retention_days: 1, collected_at: '2026-01-01T00:00:00Z' },
          ],
        },
      });
      assert.equal(res.statusCode, 401);
    });

    it('rejects an unknown API key', async () => {
      const res = await app.inject({
        method: 'POST',
        url: '/v0/receipts',
        headers: { authorization: 'Bearer unhid_live_nope' },
        payload: {
          receipts: [
            { user_id: 'u1', field: 'email', purpose: 'signup', retention_days: 1, collected_at: '2026-01-01T00:00:00Z' },
          ],
        },
      });
      assert.equal(res.statusCode, 401);
    });

    it('rejects a payload missing required fields', async () => {
      const { key } = await makeCompanyWithKey();
      const res = await app.inject({
        method: 'POST',
        url: '/v0/receipts',
        headers: { authorization: `Bearer ${key.raw}` },
        payload: { receipts: [{ user_id: 'u1' }] },
      });
      assert.equal(res.statusCode, 400);
    });

    it('accepts a valid batch and persists it', async () => {
      const { companyId, key } = await makeCompanyWithKey();
      const res = await app.inject({
        method: 'POST',
        url: '/v0/receipts',
        headers: { authorization: `Bearer ${key.raw}` },
        payload: {
          receipts: [
            {
              user_id: 'u1',
              field: 'email',
              purpose: 'signup',
              retention_days: 30,
              shared_with: ['Stripe'],
              collected_at: '2026-01-01T00:00:00Z',
            },
          ],
        },
      });
      assert.equal(res.statusCode, 202);
      assert.deepEqual(JSON.parse(res.payload), { accepted: 1 });

      const { rows } = await pool.query('SELECT * FROM receipts WHERE company_id = $1', [companyId]);
      assert.equal(rows.length, 1);
      assert.equal(rows[0].field, 'email');
      assert.deepEqual(rows[0].shared_with, ['Stripe']);
    });

    it('rejects a key that was revoked after issuance', async () => {
      const { key } = await makeCompanyWithKey();
      await pool.query('UPDATE api_keys SET revoked_at = now() WHERE key_hash = $1', [key.hash]);
      const res = await app.inject({
        method: 'POST',
        url: '/v0/receipts',
        headers: { authorization: `Bearer ${key.raw}` },
        payload: {
          receipts: [
            { user_id: 'u1', field: 'email', purpose: 'signup', retention_days: 1, collected_at: '2026-01-01T00:00:00Z' },
          ],
        },
      });
      assert.equal(res.statusCode, 401);
    });
  });

  describe('POST /v0/viewer-links', () => {
    it('rejects an invalid API key', async () => {
      const res = await app.inject({
        method: 'POST',
        url: '/v0/viewer-links',
        headers: { authorization: 'Bearer unhid_live_nope' },
        payload: { user_id: 'u1' },
      });
      assert.equal(res.statusCode, 401);
    });

    it('mints a link with a url and expiry for a valid key', async () => {
      const { companyId, key } = await makeCompanyWithKey();
      const res = await app.inject({
        method: 'POST',
        url: '/v0/viewer-links',
        headers: { authorization: `Bearer ${key.raw}` },
        payload: { user_id: 'u1' },
      });
      assert.equal(res.statusCode, 201);
      const body = JSON.parse(res.payload);
      assert.ok(body.url.startsWith(`/${companyId}/receipts/u1?token=`));
      assert.ok(new Date(body.expires_at).getTime() > Date.now());
    });
  });

  describe('GET /:companyId/receipts/:userId', () => {
    async function mintLink(key, userId) {
      const res = await app.inject({
        method: 'POST',
        url: '/v0/viewer-links',
        headers: { authorization: `Bearer ${key.raw}` },
        payload: { user_id: userId },
      });
      return JSON.parse(res.payload).url;
    }

    it('rejects a request with no token', async () => {
      const { companyId } = await makeCompanyWithKey();
      const res = await app.inject({ method: 'GET', url: `/${companyId}/receipts/u1` });
      assert.equal(res.statusCode, 401);
    });

    it('rejects a token minted for a different user', async () => {
      const { companyId, key } = await makeCompanyWithKey();
      const url = await mintLink(key, 'u1');
      const wrongUserUrl = url.replace('/u1?', '/someone_else?');
      const res = await app.inject({ method: 'GET', url: wrongUserUrl });
      assert.equal(res.statusCode, 401);
      void companyId;
    });

    it('renders the receipts page for a valid link', async () => {
      const { companyId, key } = await makeCompanyWithKey();
      await app.inject({
        method: 'POST',
        url: '/v0/receipts',
        headers: { authorization: `Bearer ${key.raw}` },
        payload: {
          receipts: [
            { user_id: 'u1', field: 'email', purpose: 'signup', retention_days: 30, collected_at: '2026-01-01T00:00:00Z' },
          ],
        },
      });

      const url = await mintLink(key, 'u1');
      const res = await app.inject({ method: 'GET', url });
      assert.equal(res.statusCode, 200);
      assert.match(res.payload, /email/);
      assert.match(res.payload, /signup/);
      void companyId;
    });

    it('shows the empty state for a user with no receipts', async () => {
      const { key } = await makeCompanyWithKey();
      const url = await mintLink(key, 'brand_new_user');
      const res = await app.inject({ method: 'GET', url });
      assert.equal(res.statusCode, 200);
      assert.match(res.payload, /Nothing on file yet/);
    });
  });
});
