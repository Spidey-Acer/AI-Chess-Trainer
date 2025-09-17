# ChessMind AI Production Docker Configuration
# Multi-stage build for optimized production deployment

# Stage 1: Build Environment
FROM node:18-alpine as builder
LABEL maintainer="ChessMind AI <engineering@chessmind.ai>"
LABEL description="ChessMind AI - Enterprise Chess Training Platform"

# Install system dependencies for chess engine compilation
RUN apk add --no-cache \
    python3 \
    make \
    g++ \
    git \
    curl \
    stockfish

# Set working directory
WORKDIR /app

# Copy package files for dependency installation
COPY package*.json ./
COPY packages/*/package.json ./packages/*/
COPY apps/*/package.json ./apps/*/

# Install dependencies with production optimizations
RUN npm ci --only=production --frozen-lockfile --no-audit --no-fund

# Copy source code
COPY . .

# Build applications
RUN npm run build:all

# Generate production assets
RUN npm run optimize:production

# Stage 2: Chess Engine Optimization
FROM alpine:3.18 as chess-engine
RUN apk add --no-cache stockfish
COPY --from=builder /app/packages/chess-engine/dist /chess-engine
RUN stockfish bench > /engine-benchmark.txt

# Stage 3: Production Runtime
FROM node:18-alpine as production

# Security: Create non-root user
RUN addgroup -g 1001 -S nodejs && \
    adduser -S chessmind -u 1001

# Install production runtime dependencies
RUN apk add --no-cache \
    tini \
    dumb-init \
    stockfish \
    redis-tools \
    curl

# Set working directory
WORKDIR /app

# Copy built application from builder stage
COPY --from=builder --chown=chessmind:nodejs /app/dist ./dist
COPY --from=builder --chown=chessmind:nodejs /app/node_modules ./node_modules
COPY --from=builder --chown=chessmind:nodejs /app/package.json ./package.json

# Copy chess engine optimizations
COPY --from=chess-engine --chown=chessmind:nodejs /chess-engine ./chess-engine
COPY --from=chess-engine /engine-benchmark.txt ./

# Copy production configuration
COPY --chown=chessmind:nodejs infrastructure/config/production.json ./config/
COPY --chown=chessmind:nodejs infrastructure/scripts/health-check.sh ./scripts/

# Set environment variables for production
ENV NODE_ENV=production
ENV PORT=3000
ENV CHESS_ENGINE_PATH=/usr/bin/stockfish
ENV CHESS_ENGINE_WORKERS=4
ENV REDIS_MAX_CONNECTIONS=100
ENV DATABASE_POOL_SIZE=20
ENV LOG_LEVEL=info
ENV MEMORY_LIMIT=512

# Health check configuration
HEALTHCHECK --interval=30s --timeout=10s --start-period=60s --retries=3 \
    CMD curl -f http://localhost:3000/api/health || exit 1

# Expose application port
EXPOSE 3000

# Switch to non-root user
USER chessmind

# Use tini for proper signal handling
ENTRYPOINT ["/sbin/tini", "--"]

# Start application with production optimizations
CMD ["node", "--max-old-space-size=512", "--gc-interval=100", "dist/server.js"]

# Production optimization metadata
LABEL version="1.0.0"
LABEL environment="production"
LABEL chess.engine.version="15"
LABEL security.scan.date="2024-01-15"
LABEL performance.benchmark.date="2024-01-15"