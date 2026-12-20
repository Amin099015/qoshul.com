#!/usr/bin/env bash
# Qoshul — production stage hazırlığı (ZCode Sites / standalone çıxış)
# İşə salınma: bash scripts/stage.sh
# Nəticə: .zcode-site/stage/ — server.js, minimal node_modules (linux x64),
#         .next/static, public/, db/seed.db (demo), start.sh
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."

echo "1/4 — Production build (output: standalone) + Rust media servisi..."
rm -rf .next
npm run build
# Rust media servisi (qosul-media) — musl statik linux x86-64 binariyası
if [ ! -f rust-media/target/x86_64-unknown-linux-musl/release/qosul-media ]; then
  echo "⚠ qosul-media binariyası tapılmadı — cargo build --release --target x86_64-unknown-linux-musl işə salın"
  exit 1
fi

echo "2/4 — Stage qovluğu təmizlənir..."
rm -rf .zcode-site/stage
mkdir -p .zcode-site/stage

echo "3/4 — Fayllar kopyalanır..."
# Standalone server + minimal node_modules (trace: .prisma daxil edilib — next.config.ts)
cp -r .next/standalone/. .zcode-site/stage/
# Buildin kopyaladığı .env-i sil — sirr yoxdur, env start.sh-dən gəlir
rm -f .zcode-site/stage/.env
# Prisma CLI-only qovluğu (schema-engine, 36MB) runtime-da lazım deyil
rm -rf .zcode-site/stage/node_modules/@prisma/engines
# Statik aktivlər + public
mkdir -p .zcode-site/stage/.next
cp -r .next/static .zcode-site/stage/.next/static
cp -r public .zcode-site/stage/public
# Demo seed bazası — start.sh ilk açılışda $DATA_DIR-a kopyalayır
mkdir -p .zcode-site/stage/db
cp prisma/dev.db .zcode-site/stage/db/seed.db
# Rust media servisi (profil fotosu / qalereya / Reels) — statik musl binariyası
mkdir -p .zcode-site/stage/bin
cp rust-media/target/x86_64-unknown-linux-musl/release/qosul-media .zcode-site/stage/bin/qosul-media
chmod +x .zcode-site/stage/bin/qosul-media
# Başlanğıc skripti (repo-da saxlanılır — deploy/start.sh)
cp deploy/start.sh .zcode-site/stage/start.sh
chmod +x .zcode-site/stage/start.sh

echo "3.5 — Prisma runtime sığortaları..."
# (a) NFT trace-dən sonra packer bəzi faylları itirə bilər: generasiya olunmuş
#     .prisma/client/index.js  require('@prisma/client/runtime/library.js')
#     outer node_modules-dan axtarır. Nested copy həmin require-i həmişə yerli
#     .prisma/client/node_modules altında tapılmağa məcbur edir.
SM="$PWD/.zcode-site/stage/node_modules/.prisma/client/node_modules/@prisma/client"
mkdir -p "$SM/runtime"
for f in library.js binary.js library.mjs; do
  cp ".zcode-site/stage/node_modules/@prisma/client/runtime/$f" "$SM/runtime/$f" 2>/dev/null || true
done
# (b) Turbopack alias symlink-i real qovluğa çevrilir — packer symlink qəribəliklərinə
#     qarşı dəyişən sayılır. Chunks '@prisma/client-<hash>' adını tələb edir.
ALIAS=".zcode-site/stage/.next/node_modules/@prisma"
HASHED=$(ls -d "$ALIAS"/client-* 2>/dev/null | head -1)
if [ -n "$HASHED" ]; then
  rm -rf "$HASHED"
  mkdir -p "$HASHED"
  cp -r .zcode-site/stage/node_modules/@prisma/client/. "$HASHED/"
fi

echo "4/4 — Ölçü hesabatı..."
du -sh .zcode-site/stage
find .zcode-site/stage -type f | wc -l
echo "OK — stage hazır: .zcode-site/stage"
