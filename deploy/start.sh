#!/usr/bin/env bash
# ZCode Sites start.sh — Qoshul B2B platforması (Next.js standalone + Prisma/SQLite
# + Rust qosul-media servisi: profil fotosu, qalereya, Reels).
# Foreground server on 0.0.0.0:$PORT; Rust media servisi fon rejimində :4000 portunda.
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")"

export NODE_ENV=production
export PORT="${PORT:-3000}"
# Different frameworks read different variables for the bind address; set all of them.
export HOST=0.0.0.0 HOSTNAME=0.0.0.0
# The instance has 1 GB; leave headroom for non-heap memory + Rust servisi.
export NODE_OPTIONS="${NODE_OPTIONS:---max-old-space-size=640}"

# Writable but temporary storage (lost when the instance is recycled).
export DATA_DIR="${DATA_DIR:-$PWD/data}"
mkdir -p "$DATA_DIR"

# SQLite: copy the demo seed database into writable storage on first boot.
if [ ! -f "$DATA_DIR/qosul.db" ]; then
  cp db/seed.db "$DATA_DIR/qosul.db"
fi
export QOSUL_DB_URL="file:$DATA_DIR/qosul.db"

# Session-signing secret: generated per instance, never packaged.
AUTH_SECRET_FILE="$DATA_DIR/auth-secret"
if [ ! -f "$AUTH_SECRET_FILE" ]; then
  node -e "process.stdout.write(require('crypto').randomBytes(32).toString('hex'))" > "$AUTH_SECRET_FILE"
fi
export AUTH_SECRET="$(cat "$AUTH_SECRET_FILE")"
export APP_NAME="Qoshul"

# --- Rust media servisi (qosul-media) — /api/media/* üçün 100% Rust backend ---
export MEDIA_PORT="${MEDIA_PORT:-4000}"
export QOSUL_APP_PORT="$PORT"                       # plan yoxlaması üçün daxili Next.js API-si
export QOSUL_MEDIA_DIR="${QOSUL_MEDIA_DIR:-$DATA_DIR/media}"
# QR check-in linkləri telefonla oxunanda açılan ümumi ünvan (ZCode Sites public URL).
export QOSUL_PUBLIC_URL="${QOSUL_PUBLIC_URL:-https://qosul-t71r.zai-ai.site}"
mkdir -p "$QOSUL_MEDIA_DIR"
# Fon rejimində işə salınır; Next.js /api/media/* sorğuları ona yönləndirir.
bin/qosul-media >> "$DATA_DIR/media.log" 2>&1 &

exec node server.js
