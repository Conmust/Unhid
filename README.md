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
- No end-user login on the viewer route yet -- a real deploy needs this
  gated behind whatever auth the integrating company already has.

## Running locally

```bash
npm install

cp services/api/.env.example services/api/.env
# edit services/api/.env: set DATABASE_URL

npm run migrate

# provision a company and its first API key (printed once -- store it)
npm run create-company --workspace=services/api -- "Acme Inc"

npm run dev:api
```

Then log a receipt from anywhere with the SDK, authenticated with the key
`create-company` printed, pointed at `http://localhost:3000/v0/receipts`,
and view it at `http://localhost:3000/<company_id>/receipts/<user_id>`.

Manage keys with `npm run list-companies --workspace=services/api` and
`npm run revoke-key --workspace=services/api -- <key_prefix>`.
