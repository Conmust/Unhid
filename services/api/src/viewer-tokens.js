// Copyright © 2026 Trevor Mustatia. All rights reserved.
// Proprietary and confidential. Unauthorized copying, modification,
// distribution, or use of this file, via any medium, is strictly
// prohibited without prior written permission. See the repository's
// LICENSE file for the full terms.

'use strict';

const crypto = require('crypto');

/**
 * Stateless, signed, expiring tokens that gate the per-user viewer route.
 *
 * There's no end-user login system of Unhid's own -- the integrating
 * company (who already authenticates its own users) calls
 * POST /v0/viewer-links with its API key to mint one of these for a
 * specific user, then sends that user the resulting link (e.g. from their
 * own account/settings page).
 *
 * MVP tradeoff: signed tokens are stateless, so a token can't be revoked
 * before it expires -- only short expiries limit the blast radius of a
 * leaked link. A revocation list is deliberately out of scope for now.
 */

function secret() {
  const s = process.env.VIEWER_LINK_SECRET;
  if (!s) {
    throw new Error(
      'VIEWER_LINK_SECRET is not set -- required to sign/verify viewer links'
    );
  }
  return s;
}

function sign(payload) {
  return crypto.createHmac('sha256', secret()).update(payload).digest('base64url');
}

/** Mints a token good until expiresAt (a Date) for one company_id + user_id. */
function createViewerToken({ companyId, userId, expiresAt }) {
  const payload = `${companyId}:${userId}:${Math.floor(expiresAt.getTime() / 1000)}`;
  const encodedPayload = Buffer.from(payload, 'utf8').toString('base64url');
  return `${encodedPayload}.${sign(payload)}`;
}

/**
 * Verifies a token against the company_id/user_id in the URL. Returns true
 * only if the signature matches, it hasn't expired, and it was issued for
 * exactly this company_id + user_id (a token for one user can't be reused
 * on another's receipts page).
 */
function verifyViewerToken(token, { companyId, userId }) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return false;

  const [encodedPayload, signature] = token.split('.');
  let payload;
  try {
    payload = Buffer.from(encodedPayload, 'base64url').toString('utf8');
  } catch {
    return false;
  }

  const expectedSignature = sign(payload);
  const sigBuf = Buffer.from(signature || '');
  const expectedBuf = Buffer.from(expectedSignature);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return false;
  }

  const [tokenCompanyId, tokenUserId, expEpoch] = payload.split(':');
  if (tokenCompanyId !== companyId || tokenUserId !== userId) return false;

  const expiresAtMs = Number(expEpoch) * 1000;
  if (!Number.isFinite(expiresAtMs) || Date.now() > expiresAtMs) return false;

  return true;
}

module.exports = { createViewerToken, verifyViewerToken };
