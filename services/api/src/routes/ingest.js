// Copyright © 2026 Trevor Mustatia. All rights reserved.
// Proprietary and confidential. Unauthorized copying, modification,
// distribution, or use of this file, via any medium, is strictly
// prohibited without prior written permission. See the repository's
// LICENSE file for the full terms.

'use strict';

const { companyForApiKey } = require('../auth');
const { bearerToken } = require('../bearer');

const receiptSchema = {
  type: 'object',
  required: ['user_id', 'field', 'purpose', 'retention_days', 'collected_at'],
  properties: {
    user_id: { type: 'string', minLength: 1 },
    field: { type: 'string', minLength: 1 },
    purpose: { type: 'string', minLength: 1 },
    retention_days: { type: 'integer', minimum: 0 },
    shared_with: { type: 'array', items: { type: 'string' }, default: [] },
    source: { type: 'string' },
    collected_at: { type: 'string', format: 'date-time' },
  },
};

const bodySchema = {
  type: 'object',
  required: ['receipts'],
  properties: {
    receipts: { type: 'array', items: receiptSchema, minItems: 1, maxItems: 500 },
  },
};

/** @param {import('fastify').FastifyInstance} fastify */
async function ingestRoutes(fastify) {
  fastify.post(
    '/v0/receipts',
    {
      schema: { body: bodySchema },
      // Keyed by API key (not IP) so one company's traffic can't exhaust
      // another's, and a key still has its own ceiling behind a shared IP.
      config: {
        rateLimit: {
          max: 120,
          timeWindow: '1 minute',
          keyGenerator: (request) => bearerToken(request) || request.ip,
        },
      },
    },
    async (request, reply) => {
      const companyId = await companyForApiKey(fastify.pg, bearerToken(request));

      if (!companyId) {
        return reply.code(401).send({ error: 'invalid or missing API key' });
      }

      const { receipts } = request.body;
      const values = [];
      const rows = receipts.map((r, i) => {
        const base = i * 7;
        values.push(
          companyId,
          r.user_id,
          r.field,
          r.purpose,
          r.retention_days,
          r.shared_with ?? [],
          r.collected_at
        );
        return `($${base + 1}, $${base + 2}, $${base + 3}, $${base + 4}, $${base + 5}, $${base + 6}, $${base + 7})`;
      });

      const sql = `
        INSERT INTO receipts (company_id, user_id, field, purpose, retention_days, shared_with, collected_at)
        VALUES ${rows.join(', ')}
      `;

      await fastify.pg.query(sql, values);

      return reply.code(202).send({ accepted: receipts.length });
    }
  );
}

module.exports = ingestRoutes;
