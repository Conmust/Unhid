# syntax=docker/dockerfile:1

# Built with the repo root as build context (npm workspaces need the root
# package.json + lockfile), e.g.:
#   docker build -f services/api/Dockerfile -t unhid-api .
# compose.yaml at the repo root does this for you.

FROM node:22-alpine AS base
WORKDIR /app

# ---- deps: install only the api workspace's dependencies ----
FROM base AS deps
COPY package.json package-lock.json ./
COPY services/api/package.json services/api/package.json
RUN --mount=type=cache,target=/root/.npm \
    npm ci --workspace=services/api --omit=dev

# ---- runtime ----
FROM base AS runtime
ENV NODE_ENV=production

RUN addgroup --system --gid 1001 appgroup && \
    adduser --system --uid 1001 --ingroup appgroup appuser

COPY --from=deps --chown=1001:1001 /app/node_modules ./node_modules
COPY --from=deps --chown=1001:1001 /app/services/api/package.json ./services/api/package.json
COPY --chown=1001:1001 services/api/src ./services/api/src
COPY --chown=1001:1001 services/api/migrations ./services/api/migrations

WORKDIR /app/services/api
USER appuser

EXPOSE 3000
# CMD (not ENTRYPOINT) so it's overridable, e.g. for a one-off migration:
#   docker run --rm --env-file .env unhid-api node src/migrate.js
CMD ["node", "src/server.js"]
