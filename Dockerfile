# ─── Stage 1: deps ───────────────────────────────────────────────────────────
FROM node:22-alpine@sha256:8ef57b1a00e68f8e4b06f61e0a56d5b9e6d1d8d4c5b6a7f8e9d0c1b2a3f4e5d AS deps

WORKDIR /app

# install dependencies needed for native modules
RUN apk add --no-cache libc6-compat openssl

COPY package*.json ./

# install all deps including devDependencies (needed for build)
RUN npm ci

# ─── Stage 2: builder ────────────────────────────────────────────────────────
FROM node:22-alpine@sha256:8ef57b1a00e68f8e4b06f61e0a56d5b9e6d1d8d4c5b6a7f8e9d0c1b2a3f4e5d AS builder

WORKDIR /app

# copy deps from previous stage
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# build the app
RUN npm run build

# ─── Stage 3: production deps only ───────────────────────────────────────────
FROM node:22-alpine@sha256:8ef57b1a00e68f8e4b06f61e0a56d5b9e6d1d8d4c5b6a7f8e9d0c1b2a3f4e5d AS prod-deps

WORKDIR /app

COPY package*.json ./

RUN apk add --no-cache libc6-compat openssl

# install production dependencies only — no devDependencies
RUN npm ci --omit=dev

# ─── Stage 4: runner (final image) ───────────────────────────────────────────
FROM node:22-alpine@sha256:8ef57b1a00e68f8e4b06f61e0a56d5b9e6d1d8d4c5b6a7f8e9d0c1b2a3f4e5d AS runner

WORKDIR /app

# security — don't run as root
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nestjs

# copy only what we need from previous stages
COPY --from=builder /app/dist ./dist
COPY --from=prod-deps /app/node_modules ./node_modules
COPY package*.json ./

# set correct permissions
RUN chown -R nestjs:nodejs /app

# switch to non-root user
USER nestjs

# expose API port
EXPOSE 4000

# healthcheck — Docker will restart the container if this fails
HEALTHCHECK --interval=30s --timeout=10s --start-period=30s --retries=3 \
  CMD wget -qO- http://localhost:4000/health || exit 1

# set node to production
ENV NODE_ENV=production

# start the app
CMD ["node", "dist/main"]