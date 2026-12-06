// Copyright © 2026 Trevor Mustatia. All rights reserved.
// Proprietary and confidential. Unauthorized copying, modification,
// distribution, or use of this file, via any medium, is strictly
// prohibited without prior written permission. See the repository's
// LICENSE file for the full terms.

'use strict';

const { describe, it, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');

const { UnhidClient } = require('../src/index');

// Swap global.fetch for a stub per test, and always restore it afterward
// so tests can't leak a stub into each other or into a real network call.
let originalFetch;
let calls;

beforeEach(() => {
  originalFetch = global.fetch;
  calls = [];
});

afterEach(() => {
  global.fetch = originalFetch;
});

function stubFetch(handler) {
  global.fetch = async (url, opts) => {
    calls.push({ url, opts });
    return handler(url, opts);
  };
}

function okResponse() {
  return { ok: true, status: 202 };
}

describe('UnhidClient construction', () => {
  it('throws without an apiKey', () => {
    assert.throws(() => new UnhidClient({}), /apiKey is required/);
  });

  it('does not throw with an apiKey', () => {
    const client = new UnhidClient({ apiKey: 'k' });
    client.close();
  });
});

describe('log()', () => {
  it('throws listing every missing required field', () => {
    const client = new UnhidClient({ apiKey: 'k' });
    try {
      assert.throws(
        () => client.log({ user_id: 'u1' }),
        /missing required field\(s\): field, purpose, retention_days/
      );
    } finally {
      client.close();
    }
  });

  it('queues a valid event and fills in defaults', () => {
    const client = new UnhidClient({ apiKey: 'k' });
    try {
      client.log({ user_id: 'u1', field: 'email', purpose: 'signup', retention_days: 30 });
      assert.equal(client._queue.length, 1);
      assert.deepEqual(client._queue[0].shared_with, []);
      assert.equal(typeof client._queue[0].collected_at, 'string');
    } finally {
      client.close();
    }
  });

  it('preserves an explicitly passed shared_with and collected_at', () => {
    const client = new UnhidClient({ apiKey: 'k' });
    try {
      client.log({
        user_id: 'u1',
        field: 'email',
        purpose: 'signup',
        retention_days: 30,
        shared_with: ['Stripe'],
        collected_at: '2026-01-01T00:00:00.000Z',
      });
      assert.deepEqual(client._queue[0].shared_with, ['Stripe']);
      assert.equal(client._queue[0].collected_at, '2026-01-01T00:00:00.000Z');
    } finally {
      client.close();
    }
  });

  it('auto-flushes once the queue reaches maxBatchSize', async () => {
    stubFetch(okResponse);
    const client = new UnhidClient({ apiKey: 'k', maxBatchSize: 2 });
    try {
      client.log({ user_id: 'u1', field: 'a', purpose: 'p', retention_days: 1 });
      assert.equal(client._queue.length, 1);
      client.log({ user_id: 'u1', field: 'b', purpose: 'p', retention_days: 1 });
      // flush() is async; give its microtask a turn to run.
      await Promise.resolve();
      assert.equal(client._queue.length, 0);
      assert.equal(calls.length, 1);
    } finally {
      client.close();
    }
  });
});

describe('flush()', () => {
  it('is a no-op with nothing queued', async () => {
    stubFetch(okResponse);
    const client = new UnhidClient({ apiKey: 'k' });
    try {
      await client.flush();
      assert.equal(calls.length, 0);
    } finally {
      client.close();
    }
  });

  it('POSTs the queued batch with the bearer token and clears the queue', async () => {
    stubFetch(okResponse);
    const client = new UnhidClient({ apiKey: 'sk_test_123', ingestUrl: 'https://example.test/v0/receipts' });
    try {
      client.log({ user_id: 'u1', field: 'email', purpose: 'signup', retention_days: 30 });
      client.log({ user_id: 'u1', field: 'ip', purpose: 'fraud', retention_days: 7 });
      await client.flush();

      assert.equal(calls.length, 1);
      assert.equal(calls[0].url, 'https://example.test/v0/receipts');
      assert.equal(calls[0].opts.method, 'POST');
      assert.equal(calls[0].opts.headers.authorization, 'Bearer sk_test_123');

      const body = JSON.parse(calls[0].opts.body);
      assert.equal(body.receipts.length, 2);
      assert.equal(client._queue.length, 0);
    } finally {
      client.close();
    }
  });

  it('never throws when the ingest API responds with an error status', async () => {
    stubFetch(() => ({ ok: false, status: 500 }));
    const client = new UnhidClient({ apiKey: 'k' });
    try {
      client.log({ user_id: 'u1', field: 'email', purpose: 'signup', retention_days: 30 });
      await assert.doesNotReject(() => client.flush());
      // The dropped batch is not re-queued -- MVP has no retry.
      assert.equal(client._queue.length, 0);
    } finally {
      client.close();
    }
  });

  it('never throws when the network request itself fails', async () => {
    global.fetch = async () => {
      throw new Error('network unreachable');
    };
    const client = new UnhidClient({ apiKey: 'k' });
    try {
      client.log({ user_id: 'u1', field: 'email', purpose: 'signup', retention_days: 30 });
      await assert.doesNotReject(() => client.flush());
    } finally {
      client.close();
    }
  });
});

describe('close()', () => {
  it('flushes anything left queued and stops the background timer', async () => {
    stubFetch(okResponse);
    const client = new UnhidClient({ apiKey: 'k' });
    client.log({ user_id: 'u1', field: 'email', purpose: 'signup', retention_days: 30 });
    await client.close();
    assert.equal(calls.length, 1);
    assert.equal(client._queue.length, 0);
  });
});
