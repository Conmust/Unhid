'use strict';

/**
 * MVP auth: one API key per company, configured via env as JSON, e.g.
 *   UNHID_API_KEYS={"sk_live_abc123":"acme-inc","sk_live_xyz789":"svalinn"}
 *
 * This is a placeholder. Before onboarding real design partners, replace
 * with a proper companies/api_keys table (hashed keys, rotation, per-key
 * rate limits) -- deliberately out of scope for MVP.
 */

function loadApiKeys() {
  const raw = process.env.UNHID_API_KEYS;
  if (!raw) return {};
  try {
    return JSON.parse(raw);
  } catch (err) {
    console.error('[unhid] UNHID_API_KEYS is not valid JSON:', err.message);
    return {};
  }
}

const apiKeys = loadApiKeys();

/** Returns the company_id for a bearer token, or null if it's not recognized. */
function companyForApiKey(token) {
  return apiKeys[token] ?? null;
}

module.exports = { companyForApiKey };
