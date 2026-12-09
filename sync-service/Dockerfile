# syntax=docker/dockerfile:1

FROM node:22-alpine AS builder
WORKDIR /app

# Build tools for native better-sqlite3 addon if no musl prebuild is available
RUN apk add --no-cache python3 make g++

COPY package.json package-lock.json* ./
RUN npm ci --omit=dev || npm install --omit=dev

FROM node:22-alpine AS runner
WORKDIR /app

# Install sqlite3 CLI for host/container health & WAL-safe backup compatibility
RUN apk add --no-cache sqlite

ENV NODE_ENV=production \
    PORT=3000 \
    DB_PATH=/data/sync.sqlite3

RUN mkdir -p /data && chown -R node:node /data /app

COPY --from=builder --chown=node:node /app/node_modules ./node_modules
COPY --chown=node:node package.json ./
COPY --chown=node:node src ./src

USER node

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:' + (process.env.PORT || 3000) + '/healthz').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["node", "src/server.js"]
