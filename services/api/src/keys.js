// Copyright © 2026 Trevor Mustatia. All rights reserved.
// Proprietary and confidential. Unauthorized copying, modification,
// distribution, or use of this file, via any medium, is strictly
// prohibited without prior written permission. See the repository's
// LICENSE file for the full terms.

'use strict';

const crypto = require('crypto');

const PREFIX = 'unhid_live_';

/**
 * Generates a new API key. Returns the raw key (shown to the caller once,
 * never stored) plus the hash and display prefix that do get stored.
 */
function generateApiKey() {
  const secret = crypto.randomBytes(24).toString('base64url');
  const raw = `${PREFIX}${secret}`;
  return {
    raw,
    hash: hashApiKey(raw),
    prefix: raw.slice(0, PREFIX.length + 6),
  };
}

/** Stable, one-way hash used to look up a key without storing it in the clear. */
function hashApiKey(raw) {
  return crypto.createHash('sha256').update(raw).digest('hex');
}

module.exports = { generateApiKey, hashApiKey };
