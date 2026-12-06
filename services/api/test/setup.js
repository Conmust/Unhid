// Copyright © 2026 Trevor Mustatia. All rights reserved.
// Proprietary and confidential. Unauthorized copying, modification,
// distribution, or use of this file, via any medium, is strictly
// prohibited without prior written permission. See the repository's
// LICENSE file for the full terms.

'use strict';

// Loaded via `node -r ./test/setup.js` before any test file. Fills in
// defaults so `npm test` works against the same local Postgres used
// throughout local dev (see README's "Running locally"/"Running with
// Docker" sections) without requiring a separate .env.test.
process.env.DATABASE_URL ??= 'postgres://unhid:unhid_dev@localhost:5432/unhid_test';
process.env.VIEWER_LINK_SECRET ??= 'test_secret_do_not_use_outside_tests';
