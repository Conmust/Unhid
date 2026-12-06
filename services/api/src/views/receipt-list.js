// Copyright © 2026 Trevor Mustatia. All rights reserved.
// Proprietary and confidential. Unauthorized copying, modification,
// distribution, or use of this file, via any medium, is strictly
// prohibited without prior written permission. See the repository's
// LICENSE file for the full terms.

'use strict';

/**
 * Turns one receipt row into a plain-language sentence. No jargon, no
 * legalese -- this is the part a human actually reads.
 */
function describeReceipt(r) {
  const when = new Date(r.collected_at).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  let sentence = `We collected your <strong>${escapeHtml(r.field)}</strong> on ${when} to ${escapeHtml(r.purpose)}.`;

  sentence += ` It's kept for ${r.retention_days} day${r.retention_days === 1 ? '' : 's'}.`;

  if (r.shared_with && r.shared_with.length > 0) {
    sentence += ` Shared with: ${r.shared_with.map(escapeHtml).join(', ')}.`;
  } else {
    sentence += ` Not shared with anyone else.`;
  }

  return sentence;
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** Renders the full "everything collected about you" page for one user. */
function renderReceiptsPage({ userId, receipts }) {
  const items = receipts.length
    ? receipts.map((r) => `<li class="receipt">${describeReceipt(r)}</li>`).join('\n')
    : '<li class="empty">Nothing on file yet.</li>';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Your data receipts</title>
  <style>
    body { font-family: system-ui, sans-serif; max-width: 640px; margin: 2rem auto; padding: 0 1rem; color: #1a1a1a; }
    h1 { font-size: 1.4rem; }
    ul { list-style: none; padding: 0; }
    li.receipt { padding: 0.9rem 0; border-bottom: 1px solid #e5e5e5; line-height: 1.5; }
    li.empty { color: #666; font-style: italic; }
  </style>
</head>
<body>
  <h1>Everything collected about you</h1>
  <p>Newest first. ${escapeHtml(userId)}'s record.</p>
  <ul>
    ${items}
  </ul>
</body>
</html>`;
}

module.exports = { renderReceiptsPage };
