# ── Stage 1: Build ────────────────────────────────────────────────────────────
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

# ── Stage 2: Production (arm64-compatible Alpine) ─────────────────────────────
FROM node:20-alpine AS production
RUN apk add --no-cache python3 make g++ sqlite

WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev

COPY --from=builder /app/dist ./dist
COPY --from=builder /app/.env.example ./.env.example

RUN mkdir -p /data /app/uploads

ENV NODE_ENV=production
ENV DB_PATH=/data/lanchat.db
ENV PORT=3001

EXPOSE 3001

CMD ["node", "dist/main.js"]
