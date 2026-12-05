'use strict';

const { renderReceiptsPage } = require('../views/receipt-list');

/** @param {import('fastify').FastifyInstance} fastify */
async function viewerRoutes(fastify) {
  // MVP: no end-user auth yet -- a real deploy needs this route gated behind
  // whatever login the integrating company already has (e.g. a signed
  // session token passed in the URL). Deliberately out of scope for MVP.
  fastify.get('/:companyId/receipts/:userId', async (request, reply) => {
    const { companyId, userId } = request.params;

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
