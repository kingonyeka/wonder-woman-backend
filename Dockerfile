# ─── Stage 1: deps ───────────────────────────────────────────────────────────
# Fix #13: The SHA256 digest in the original Dockerfile does not exist on
# Docker Hub and will cause the build to fail with "manifest unknown".
# Using a stable tag instead. Pin to a specific digest once you've confirmed
# the build works (run: docker pull node:22-alpine then copy the digest shown).
FROM node:22-alpine AS deps

WORKDIR /app

# Install native build deps (needed for bcrypt, pg native bindings, etc.)
RUN apk add --no-cache libc6-compat openssl

COPY package*.json ./

# Install ALL deps including devDependencies (needed for the TypeScript build)
RUN npm ci

# ─── Stage 2: builder ────────────────────────────────────────────────────────
FROM node:22-alpine AS builder

WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules
COPY . .

RUN npm run build

# ─── Stage 3: production deps only ───────────────────────────────────────────
FROM node:22-alpine AS prod-deps

WORKDIR /app

RUN apk add --no-cache libc6-compat openssl

COPY package*.json ./

# Production deps only — strips devDependencies from final image
RUN npm ci --omit=dev

# ─── Stage 4: runner (final image) ───────────────────────────────────────────
FROM node:22-alpine AS runner

WORKDIR /app

# Security — never run Node apps as root in production
RUN addgroup --system --gid 1001 nodejs \
 && adduser --system --uid 1001 nestjs

# Copy only the compiled output and prod dependencies
COPY --from=builder /app/dist ./dist
COPY --from=prod-deps /app/node_modules ./node_modules
COPY package*.json ./

# Set correct ownership before switching user
RUN chown -R nestjs:nodejs /app

USER nestjs

EXPOSE 4000

# Docker healthcheck — restarts the container if the API stops responding
HEALTHCHECK --interval=30s --timeout=10s --start-period=30s --retries=3 \
  CMD wget -qO- http://localhost:4000/health || exit 1

ENV NODE_ENV=production

CMD ["node", "dist/main"]