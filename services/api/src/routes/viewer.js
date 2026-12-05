'use strict';

const { renderReceiptsPage } = require('../views/receipt-list');
const { verifyViewerToken } = require('../viewer-tokens');

/** @param {import('fastify').FastifyInstance} fastify */
async function viewerRoutes(fastify) {
  // Gated by a signed, expiring token minted via POST /v0/viewer-links --
  // see viewer-tokens.js for how it's checked and its tradeoffs.
  fastify.get('/:companyId/receipts/:userId', async (request, reply) => {
    const { companyId, userId } = request.params;
    const { token } = request.query;

    if (!verifyViewerToken(token, { companyId, userId })) {
      return reply.code(401).send({ error: 'missing, invalid, or expired viewer link' });
    }

    const { rows } = await fastify.pg.query(
      `SELECT field, purpose, retention_days, shared_with, collected_at
       FROM receipts
       WHERE company_id = $1 AND user_id = $2
       ORDER BY collected_at DESC
       LIMIT 200`,
      [companyId, userId]
    );

    reply.type('text/html').send(renderReceiptsPage({ userId, receipts: rows }));
  });
}

module.exports = viewerRoutes;
