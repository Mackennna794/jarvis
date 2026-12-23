# Multi-stage non-root Dockerfile for @jarvis/api (Dual Live Brain Gateway)
FROM node:22-alpine AS builder
WORKDIR /app

COPY package.json package-lock.json tsconfig.base.json ./
COPY packages/shared/package.json packages/shared/
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/

RUN npm ci --workspace=@jarvis/shared --workspace=@jarvis/api --include-workspace-root=false

COPY packages/shared packages/shared
COPY apps/api apps/api

RUN npm run build --workspace=@jarvis/shared && npm run build --workspace=@jarvis/api

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV API_PORT=8787

RUN addgroup -S jarvis && adduser -S jarvis -G jarvis

COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/packages/shared/package.json ./packages/shared/package.json
COPY --from=builder /app/packages/shared/dist ./packages/shared/dist
COPY --from=builder /app/apps/api/package.json ./apps/api/package.json
COPY --from=builder /app/apps/api/dist ./apps/api/dist
COPY MEMORY.md PRD.md ARCHITECTURE.md RULES.md DESIGN.md ./

USER jarvis
EXPOSE 8787

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1:8787/api/health || exit 1

CMD ["node", "apps/api/dist/index.js"]
