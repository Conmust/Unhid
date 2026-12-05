'use strict';

require('dotenv').config();
const fastify = require('fastify')({ logger: true });
const { pool } = require('./db');

// Thin decoration so routes can call fastify.pg.query(...) without each
// pulling in db.js directly.
fastify.decorate('pg', pool);

fastify.get('/healthz', async () => ({ ok: true }));

fastify.register(require('./routes/ingest'));
fastify.register(require('./routes/viewer'));

const port = Number(process.env.PORT) || 3000;

fastify
  .listen({ port, host: '0.0.0.0' })
  .catch((err) => {
    fastify.log.error(err);
    process.exit(1);
  });
