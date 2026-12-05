# Unhid

A drop-in SDK and hosted viewer that turns what you collect about your users
into a plain-language, auditable receipt -- the second product under the
[Haldor Systems](https://haldorsystems.ca) umbrella (after
[Svalinn](https://github.com/Conmust/Svalinn)).

Full product scoping: [Data Receipts -- Product Scoping](https://claude.ai/artifact/KxDMHPrrriUxNzLXC9fZgP)

## Layout

```
packages/sdk-node/   -- @unhid/sdk: the Node library a company integrates.
                        One function: receipt.log(event).
services/api/        -- Ingest API (receives + stores receipt events) and
                        the hosted viewer (renders them in plain language).
```

## MVP status

This is the SDK v0 + viewer phase, built standalone (not dogfooded on
Svalinn, which doesn't collect user data in the first place). Still
deliberately minimal:

- Node SDK only (Python planned once a design partner needs it).
- One Postgres table (`receipts`), no auto-instrumentation.
- A real companies/API-keys table with hashed keys (see below), but no
  self-serve signup UI yet -- keys are issued via CLI.
- The viewer route is gated by a signed, expiring link (`POST
  /v0/viewer-links`), not a login of its own -- the integrating company
  mints a link for one of its users and hands it to them. Expiry-only, no
  revocation before then (see `src/viewer-tokens.js`).
- Deploy-ready (Dockerfile + compose.yaml), but not deployed anywhere yet
  -- no hosted instance exists at a real URL.
- Per-API-key rate limiting on `/v0/receipts` and `/v0/viewer-links`
  (per-IP on the public viewer route), and a test suite (SDK + API) that
  runs in CI on every push/PR.

## Running locally

```bash
npm install

cp services/api/.env.example services/api/.env
# edit services/api/.env: set DATABASE_URL and VIEWER_LINK_SECRET
#   node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"

npm run migrate

# provision a company and its first API key (printed once -- store it)
npm run create-company --workspace=services/api -- "Acme Inc"

npm run dev:api
```

Then log a receipt from anywhere with the SDK, authenticated with the key
`create-company` printed, pointed at `http://localhost:3000/v0/receipts`.

To view a user's receipts, mint a link with that same API key:

```bash
curl -X POST http://localhost:3000/v0/viewer-links \
  -H "Authorization: Bearer <api_key>" -H "Content-Type: application/json" \
  -d '{"user_id": "user_1"}'
```

...and open the `url` it returns.

Manage keys with `npm run list-companies --workspace=services/api` and
`npm run revoke-key --workspace=services/api -- <key_prefix>`.

## Running with Docker

```bash
docker compose up -d --build

docker compose run --rm api node src/migrate.js
docker compose run --rm api node src/cli/create-company.js "Acme Inc"
```

The API is at `http://localhost:3000`. `compose.yaml` ships a dev-only
`VIEWER_LINK_SECRET` fallback so this works with zero setup -- set your own
in a `.env` file at the repo root (read automatically by Compose) for
anything beyond local experimentation.

`services/api/Dockerfile` builds just the API (the SDK is a library, not a
deployed service) and is deploy-ready for any container host (Railway, Fly,
Render, etc.) -- point it at that Dockerfile with build context at the repo
root, and provide `DATABASE_URL` and `VIEWER_LINK_SECRET`.

## Testing

```bash
npm test
```

Runs both workspaces' suites (SDK unit tests; API unit + integration tests
against a real Postgres via Fastify's `.inject()` -- no network socket
needed). The API suite expects a reachable Postgres and applies migrations
automatically (`pretest`); point `DATABASE_URL` at your own if you're not
using the one from "Running locally"/"Running with Docker". Runs in CI
(`.github/workflows/ci.yml`) on every push and PR against `main`.
