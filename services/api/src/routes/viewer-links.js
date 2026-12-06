// Copyright © 2026 Trevor Mustatia. All rights reserved.
// Proprietary and confidential. Unauthorized copying, modification,
// distribution, or use of this file, via any medium, is strictly
// prohibited without prior written permission. See the repository's
// LICENSE file for the full terms.

'use strict';

const { companyForApiKey } = require('../auth');
const { bearerToken } = require('../bearer');
const { createViewerToken } = require('../viewer-tokens');

const DEFAULT_TTL_DAYS = 30;
const MAX_TTL_DAYS = 365;

const bodySchema = {
  type: 'object',
  required: ['user_id'],
  properties: {
    user_id: { type: 'string', minLength: 1 },
    expires_in_days: { type: 'integer', minimum: 1, maximum: MAX_TTL_DAYS },
  },
};

/** @param {import('fastify').FastifyInstance} fastify */
async function viewerLinksRoutes(fastify) {
  // Authenticated with the company's own API key -- the company mints a
  // link for one of its users (e.g. from that user's account/settings
  // page) and hands the resulting URL to them. See viewer-tokens.js for
  // why these are stateless (expiry-only, no revocation).
  fastify.post(
    '/v0/viewer-links',
    {
      schema: { body: bodySchema },
      config: {
        rateLimit: {
          max: 60,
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

      const { user_id: userId, expires_in_days: ttlDays = DEFAULT_TTL_DAYS } = request.body;
      const expiresAt = new Date(Date.now() + ttlDays * 24 * 60 * 60 * 1000);
      const token = createViewerToken({ companyId, userId, expiresAt });
      const path = `/${companyId}/receipts/${encodeURIComponent(userId)}?token=${token}`;
      const base = process.env.PUBLIC_BASE_URL;

      return reply.code(201).send({
        url: base ? `${base.replace(/\/$/, '')}${path}` : path,
        expires_at: expiresAt.toISOString(),
      });
    }
  );
}

module.exports = viewerLinksRoutes;
