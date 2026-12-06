// Copyright © 2026 Trevor Mustatia. All rights reserved.
// Proprietary and confidential. Unauthorized copying, modification,
// distribution, or use of this file, via any medium, is strictly
// prohibited without prior written permission. See the repository's
// LICENSE file for the full terms.

'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');

const { createViewerToken, verifyViewerToken } = require('../src/viewer-tokens');

const companyId = 'company_1';
const userId = 'user_1';

function inFuture(ms) {
  return new Date(Date.now() + ms);
}

describe('viewer tokens', () => {
  it('verifies a freshly minted, unexpired token', () => {
    const token = createViewerToken({ companyId, userId, expiresAt: inFuture(60_000) });
    assert.equal(verifyViewerToken(token, { companyId, userId }), true);
  });

  it('rejects an expired token', () => {
    const token = createViewerToken({ companyId, userId, expiresAt: inFuture(-1000) });
    assert.equal(verifyViewerToken(token, { companyId, userId }), false);
  });

  it('rejects a token checked against the wrong user_id', () => {
    const token = createViewerToken({ companyId, userId, expiresAt: inFuture(60_000) });
    assert.equal(verifyViewerToken(token, { companyId, userId: 'someone_else' }), false);
  });

  it('rejects a token checked against the wrong company_id', () => {
    const token = createViewerToken({ companyId, userId, expiresAt: inFuture(60_000) });
    assert.equal(verifyViewerToken(token, { companyId: 'other_company', userId }), false);
  });

  it('rejects a tampered signature', () => {
    const token = createViewerToken({ companyId, userId, expiresAt: inFuture(60_000) });
    const tampered = token.slice(0, -1) + (token.at(-1) === 'A' ? 'B' : 'A');
    assert.equal(verifyViewerToken(tampered, { companyId, userId }), false);
  });

  it('rejects a tampered payload (extending its own expiry)', () => {
    const token = createViewerToken({ companyId, userId, expiresAt: inFuture(-1000) });
    const [encodedPayload] = token.split('.');
    const payload = Buffer.from(encodedPayload, 'base64url').toString('utf8');
    const forgedPayload = payload.replace(/:\d+$/, `:${Math.floor(Date.now() / 1000) + 60}`);
    const forgedToken = `${Buffer.from(forgedPayload).toString('base64url')}.${token.split('.')[1]}`;
    assert.equal(verifyViewerToken(forgedToken, { companyId, userId }), false);
  });

  it('rejects garbage input without throwing', () => {
    assert.equal(verifyViewerToken('not-a-real-token', { companyId, userId }), false);
    assert.equal(verifyViewerToken('', { companyId, userId }), false);
    assert.equal(verifyViewerToken(undefined, { companyId, userId }), false);
    assert.equal(verifyViewerToken('..', { companyId, userId }), false);
  });
});
