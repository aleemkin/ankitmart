#!/usr/bin/env bash
# Puts a temporary copy online: the API through a Cloudflare quick tunnel, and the website on
# workers.dev. Run it again after restarting the computer: the tunnel gets a new address each time,
# while the website keeps its own. Needs `pnpm db:up`, and `wrangler login` once.
# Phone login needs a Firebase project: FIREBASE_PROJECT_ID and the website's VITE_FIREBASE_*
# values (see apps/web/.env.example) in deploy/.env.preview.
#   deploy/preview.sh        start or update it
#   deploy/preview.sh down   take the API offline (the website then can't load anything)
set -euo pipefail
cd "$(dirname "$0")/.."
compose() { docker compose --env-file deploy/.env.preview -f deploy/docker-compose.preview.yml "$@"; }
wrangler() { (cd apps/web && WRANGLER_HIDE_BANNER=true node_modules/.bin/wrangler "$@"); }

set -a; source deploy/.env.preview; set +a
: "${PREVIEW_URL:?Set the website address in deploy/.env.preview, such as https://ankitmart-preview.you.workers.dev}"
if [ "${1:-}" = down ]; then compose down; exit; fi

compose up -d --build --wait api
compose up -d --force-recreate tunnel
tunnel=
for _ in $(seq 30); do
  tunnel=$(compose logs tunnel 2>&1 | grep -oE 'https://[a-z0-9-]+\.trycloudflare\.com' | tail -1) && break
  sleep 1
done
[ -n "$tunnel" ] || { echo "The tunnel didn't start"; exit 1; }

(cd apps/web && VITE_API_URL="$PREVIEW_URL" node_modules/.bin/vite build --mode preview --outDir dist-preview)
wrangler deploy --config wrangler.preview.jsonc --var "API_ORIGIN:$tunnel"
# Cloudflare can take minutes to publish a new tunnel's address. Until then the website can't load anything.
echo "Waiting until the website reaches the API"
for _ in $(seq 60); do
  curl -fs -m 10 -o /dev/null "$PREVIEW_URL/health" && { echo "Ready: $PREVIEW_URL"; exit; }
  sleep 5
done
echo "$PREVIEW_URL doesn't reach the API yet. Try it again in some minutes, or run this script again."
exit 1
