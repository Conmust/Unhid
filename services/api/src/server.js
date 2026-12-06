// Copyright © 2026 Trevor Mustatia. All rights reserved.
// Proprietary and confidential. Unauthorized copying, modification,
// distribution, or use of this file, via any medium, is strictly
// prohibited without prior written permission. See the repository's
// LICENSE file for the full terms.

'use strict';

require('dotenv').config();

if (!process.env.VIEWER_LINK_SECRET) {
  console.error('[unhid] VIEWER_LINK_SECRET must be set -- it signs viewer links. Refusing to start.');
  process.exit(1);
}

const { buildApp } = require('./app');

const port = Number(process.env.PORT) || 3000;

buildApp()
  .then((fastify) => fastify.listen({ port, host: '0.0.0.0' }))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
