#!/usr/bin/env bash
# ZCode Sites stage hazırlığı — Next.js standalone + Prisma düzəlişləri.
# İstifadə: bash scripts/build-stage.sh  (kök qovluqdan)
# Növbəti addım: node <skill>/zcode-site.mjs deploy .zcode-site/stage --site <id>
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."

# 1. Təmiz stage
rm -rf .zcode-site
mkdir -p .zcode-site/stage/db

# 2. Təzə seed DB (local dev.db → stage/db/seed.db — start.sh onu /data-yə köçürür)
QOSUL_DB_URL="file:./dev.db" node scripts/seed.mjs >/dev/null
cp prisma/dev.db .zcode-site/stage/db/seed.db

# 3. Standalone çıxışı + statik + public
cp -r .next/standalone/. .zcode-site/stage/
rm -rf .zcode-site/stage/.next/cache .zcode-site/stage/.env .zcode-site/stage/.env.*
cp -r .next/static .zcode-site/stage/.next/static
cp -r public .zcode-site/stage/public

# 4. PRISMA DÜZƏLİŞİ (ZCode unpacker-in symlink davranışına qarşı):
#    a) Turbopack-in xarici modul stub-u (.next/node_modules/@prisma/client-<hash>)
#       symlinkdir — bulud dereference edir, amma hədəf qovluq (node_modules/@prisma/client)
#       paketdən düşə bilər. Ona görə stub-u real minimal qovluğa çeviririk:
STUB=$(find .zcode-site/stage/.next/node_modules/@prisma -maxdepth 1 -mindepth 1 -type l | head -1 || true)
if [ -n "${STUB}" ]; then
  TARGET_PATH=$(readlink "${STUB}")           # ../../../node_modules/@prisma/client
  STUB_DIR=$(dirname "${STUB}")
  SRC_DIR=".zcode-site/stage/${TARGET_PATH/#..\/..\/../}"  # .zcode-site/stage/node_modules/@prisma/client
  rm -f "${STUB}"
  mkdir -p "${STUB}"
  cp "${SRC_DIR}/package.json" "${SRC_DIR}/default.js" "${STUB}/"
fi

#    b) .prisma/client/index.js ' @prisma/client/runtime/library.js' tələb edir —
#       həlli node_modules/@prisma/client üzərindən gedir. Ən yaxın node_modules
#       fallback-i .prisma daxilində qoyuruq (platforma bu yolu pozmur):
FALLBACK=".zcode-site/stage/node_modules/.prisma/client/node_modules/@prisma/client"
mkdir -p "${FALLBACK}/runtime"
cp .next/standalone/node_modules/@prisma/client/package.json "${FALLBACK}/"
cp .next/standalone/node_modules/@prisma/client/runtime/library.js "${FALLBACK}/runtime/"
cp .next/standalone/node_modules/@prisma/client/runtime/library.js ".zcode-site/stage/node_modules/@prisma/client/runtime/" 2>/dev/null || true

# 5. start.sh
cp deploy/start.sh .zcode-site/stage/start.sh
chmod +x .zcode-site/stage/start.sh

echo "✓ Stage hazır: $(find .zcode-site/stage -type f | wc -l) fayl, $(du -sh .zcode-site/stage | cut -f1)"
