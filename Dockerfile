# syntax=docker/dockerfile:1

FROM node:22-alpine AS base
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
RUN corepack enable && corepack prepare pnpm@9.0.0 --activate
WORKDIR /app

# ---------------------------------------------------------------------------
# Builder: install workspace dependencies and build all apps & packages
# ---------------------------------------------------------------------------
FROM base AS builder

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml turbo.json .npmrc ./
COPY apps/api/package.json ./apps/api/
COPY apps/db-worker/package.json ./apps/db-worker/
COPY apps/engine/package.json ./apps/engine/
COPY apps/market-maker/package.json ./apps/market-maker/
COPY apps/web/package.json ./apps/web/
COPY apps/websocket/package.json ./apps/websocket/
COPY packages/database/package.json ./packages/database/
COPY packages/eslint-config/package.json ./packages/eslint-config/
COPY packages/typescript-config/package.json ./packages/typescript-config/
COPY packages/ui/package.json ./packages/ui/

RUN pnpm install --frozen-lockfile

COPY apps ./apps
COPY packages ./packages

# Generate Prisma client and build @repo/db first
ENV DATABASE_URL="postgresql://postgres:postgres@localhost:5432/cryptolattice"
RUN pnpm --filter @repo/db db:generate && pnpm --filter @repo/db build

# Build Node services
RUN pnpm --filter backend exec tsc -b \
  && pnpm --filter engine exec tsc -b \
  && pnpm --filter db-worker build \
  && pnpm --filter websocket build \
  && pnpm --filter market-maker build

# Build web frontend
ARG VITE_API_URL=http://localhost:3001/api/v1
ARG VITE_WS_URL=ws://localhost:8081
ENV VITE_API_URL=$VITE_API_URL
ENV VITE_WS_URL=$VITE_WS_URL
RUN pnpm --filter web build

# ---------------------------------------------------------------------------
# Shared Node runtime base (reuses built workspace)
# ---------------------------------------------------------------------------
FROM base AS node-runner
COPY --from=builder /app /app

FROM node-runner AS api
EXPOSE 3001
CMD ["node", "apps/api/dist/index.js"]

FROM node-runner AS engine
WORKDIR /app/apps/engine
CMD ["node", "dist/index.js"]

FROM node-runner AS db-worker
CMD ["node", "apps/db-worker/dist/index.js"]

FROM node-runner AS websocket
EXPOSE 8081
CMD ["node", "apps/websocket/dist/index.js"]

FROM node-runner AS market-maker
CMD ["node", "apps/market-maker/dist/index.js"]

FROM node-runner AS db-init
CMD ["sh", "-c", "pnpm --filter @repo/db db:push && node apps/db-worker/dist/TimescaleDB/seedTimescale.js"]

# ---------------------------------------------------------------------------
# Web frontend (Nginx serving Vite static build)
# ---------------------------------------------------------------------------
FROM nginx:alpine AS web
COPY --from=builder /app/apps/web/dist /usr/share/nginx/html
RUN printf 'server {\n\
  listen 80;\n\
  root /usr/share/nginx/html;\n\
  index index.html;\n\
  location / {\n\
    try_files $uri $uri/ /index.html;\n\
  }\n\
}\n' > /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
