// Copyright © 2026 Trevor Mustatia. All rights reserved.
// Proprietary and confidential. Unauthorized copying, modification,
// distribution, or use of this file, via any medium, is strictly
// prohibited without prior written permission. See the repository's
// LICENSE file for the full terms.

'use strict';

const rateLimit = require('@fastify/rate-limit');

/**
 * Builds a Fastify instance without binding a port -- separated from
 * server.js so tests can exercise the whole app via `.inject()` and pass
 * in their own pg pool, without starting a real listener.
 *
 * @param {object} [opts]
 * @param {import('pg').Pool} [opts.pgPool] - defaults to the shared pool from db.js
 * @param {boolean|object} [opts.logger] - defaults to true; pass false to quiet tests
 */
async function buildApp(opts = {}) {
  const fastify = require('fastify')({
    logger:
      opts.logger ?? {
        // Fastify logs every request/response by default -- redact the
        // bearer token so API keys never land in logs.
        redact: ['req.headers.authorization'],
      },
  });

  const pgPool = opts.pgPool || require('./db').pool;
  fastify.decorate('pg', pgPool);

  // Global default; the ingest and viewer-links routes set a tighter,
  // per-API-key limit of their own (see those route files).
  await fastify.register(rateLimit, {
    max: 300,
    timeWindow: '1 minute',
  });

  fastify.get('/healthz', async () => ({ ok: true }));

  fastify.register(require('./routes/ingest'));
  fastify.register(require('./routes/viewer-links'));
  fastify.register(require('./routes/viewer'));

  return fastify;
}

module.exports = { buildApp };
