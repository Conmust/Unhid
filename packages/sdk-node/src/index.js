// Copyright © 2026 Trevor Mustatia. All rights reserved.
// Proprietary and confidential. Unauthorized copying, modification,
// distribution, or use of this file, via any medium, is strictly
// prohibited without prior written permission. See the repository's
// LICENSE file for the full terms.

'use strict';

/**
 * Unhid SDK (Node) -- MVP.
 *
 * One call site, one function: receipt.log(event). Every point in your
 * backend that collects, stores, or shares a piece of user data calls this
 * with a structured description. Events are batched in memory and POSTed to
 * the ingest API on an interval (or on demand via flush()).
 *
 * This SDK intentionally does nothing clever: no auto-instrumentation, no
 * ORM hooks, no retries beyond a simple one-shot. Deferred past MVP.
 */

const REQUIRED_FIELDS = ['user_id', 'field', 'purpose', 'retention_days'];

class UnhidClient {
  /**
   * @param {object} opts
   * @param {string} opts.apiKey - API key scoped to one company.
   * @param {string} [opts.ingestUrl] - Ingest endpoint. Defaults to the hosted Unhid ingest API.
   * @param {number} [opts.flushIntervalMs] - How often queued events are sent automatically.
   * @param {number} [opts.maxBatchSize] - Flush immediately once the queue reaches this size.
   */
  constructor(opts = {}) {
    if (!opts.apiKey) {
      throw new Error('[unhid] apiKey is required');
    }

    this.apiKey = opts.apiKey;
    this.ingestUrl = opts.ingestUrl || 'https://ingest.unhid.dev/v0/receipts';
    this.flushIntervalMs = opts.flushIntervalMs ?? 5000;
    this.maxBatchSize = opts.maxBatchSize ?? 50;

    this._queue = [];
    this._timer = setInterval(() => this.flush(), this.flushIntervalMs);
    // Don't let the flush timer keep the process alive on its own.
    if (typeof this._timer.unref === 'function') this._timer.unref();
  }

  /**
   * Log one receipt event. Validates shape synchronously; queues for batched
   * delivery. Never throws on network failure -- a dropped receipt should
   * never take down the call site that logged it.
   *
   * @param {object} event
   * @param {string} event.user_id
   * @param {string} event.field - what was collected (e.g. "email", "ip_address")
   * @param {string} event.purpose - why it was collected (e.g. "fraud_detection")
   * @param {number} event.retention_days - how long it's kept
   * @param {string[]} [event.shared_with] - third parties it's shared with, if any
   */
  log(event) {
    const missing = REQUIRED_FIELDS.filter((f) => event?.[f] === undefined);
    if (missing.length) {
      throw new Error(`[unhid] receipt.log is missing required field(s): ${missing.join(', ')}`);
    }

    this._queue.push({
      ...event,
      shared_with: event.shared_with ?? [],
      collected_at: event.collected_at ?? new Date().toISOString(),
    });

    if (this._queue.length >= this.maxBatchSize) {
      this.flush();
    }
  }

  /** Send everything currently queued. Safe to call manually (e.g. before process exit). */
  async flush() {
    if (this._queue.length === 0) return;

    const batch = this._queue;
    this._queue = [];

    try {
      const res = await fetch(this.ingestUrl, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify({ receipts: batch }),
      });

      if (!res.ok) {
        console.error(`[unhid] ingest responded ${res.status}; ${batch.length} receipt(s) dropped`);
      }
    } catch (err) {
      console.error('[unhid] failed to reach ingest API; receipt(s) dropped:', err.message);
    }
  }

  /** Stop the background flush timer and send anything left in the queue. */
  async close() {
    clearInterval(this._timer);
    await this.flush();
  }
}

module.exports = { UnhidClient };
