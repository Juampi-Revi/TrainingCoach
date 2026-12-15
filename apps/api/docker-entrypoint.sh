#!/bin/sh
set -e

echo "[api] boot $(date -u +%Y-%m-%dT%H:%M:%SZ)"
echo "[api] node $(node -v) pwd=$(pwd)"

# Snapshot the real container env before Next starts. Next inlines process.env at
# `next build`, so Dockploy runtime vars never reach the compiled server bundle.
if node -e "require('fs').writeFileSync('/tmp/tcr-runtime-env.json', JSON.stringify(process.env))"; then
  echo "[api] wrote /tmp/tcr-runtime-env.json"
else
  echo "[api] WARN: could not snapshot runtime env"
fi

if [ -z "${DATABASE_URL:-}" ]; then
  echo "[api] ERROR: DATABASE_URL is empty"
  exit 1
fi
echo "[api] DATABASE_URL host=$(node -e "try{const u=new URL(process.env.DATABASE_URL);console.log(u.hostname+':'+u.port)}catch(e){console.log('unparseable')}")"

cd /repo/apps/api
echo "[api] prisma migrate deploy"
/repo/node_modules/.bin/prisma migrate deploy --schema=/repo/apps/api/prisma/schema.prisma
echo "[api] prisma migrate ok"

if [ ! -d /repo/apps/api/.next ]; then
  echo "[api] ERROR: missing /repo/apps/api/.next"
  exit 1
fi

export PORT="${PORT:-3003}"
# Docker sets HOSTNAME to the container id. Never use that as the listen address.
BIND_HOST="${API_BIND_HOST:-0.0.0.0}"
echo "[api] next start -H ${BIND_HOST} -p ${PORT}"
exec /repo/node_modules/.bin/next start -H "$BIND_HOST" -p "$PORT"
