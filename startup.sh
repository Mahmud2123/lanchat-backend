#!/bin/bash
set -e

echo "=== LANCHAT Startup Script ==="

# Ensure the data directory exists (for SQLite)
DATA_DIR="${DB_PATH%/*}"
if [ -n "$DATA_DIR" ] && [ "$DATA_DIR" != "." ]; then
  echo "[startup] Ensuring data directory: $DATA_DIR"
  mkdir -p "$DATA_DIR"
fi

# Ensure uploads directory exists
UPLOAD_DIR="${UPLOAD_PATH:-./uploads}"
echo "[startup] Ensuring upload directory: $UPLOAD_DIR"
mkdir -p "$UPLOAD_DIR"

echo "[startup] Starting LANCHAT on port ${PORT:-3001}..."
exec node dist/main.js
