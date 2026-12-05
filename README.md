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

This is the SDK v0 + viewer phase: extracting what gets validated by
dogfooding the receipt model on Svalinn itself into a standalone library and
hosted viewer. Still deliberately minimal:

- Node SDK only (Python planned once a design partner needs it).
- One Postgres table (`receipts`), no auto-instrumentation.
- API-key auth is a placeholder (env-configured map, not a real
  companies/keys table yet).
- No end-user login on the viewer route yet -- a real deploy needs this
  gated behind whatever auth the integrating company already has.

## Running locally

```bash
npm install

cp services/api/.env.example services/api/.env
# edit services/api/.env: set DATABASE_URL and an UNHID_API_KEYS entry

npm run migrate
npm run dev:api
```

Then log a receipt from anywhere with the SDK pointed at
`http://localhost:3000/v0/receipts`, and view it at
`http://localhost:3000/<company_id>/receipts/<user_id>`.
