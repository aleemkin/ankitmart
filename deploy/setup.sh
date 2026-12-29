#!/usr/bin/env bash
# Starts the AnkitMart server, or updates it to the newest version. Safe to run again.
# First fill in .env, and put the key file from Firebase in this folder.
# Only one computer may run the server: with two, customers' orders go to two different databases.
# To move it, follow "To move to another computer" in docs/deployment.md.
set -euo pipefail
cd "$(dirname "$0")"

stop() {
  echo
  echo "$1"
  exit 1
}

# What .env says for a name, without spaces or quotes.
setting() { sed -n "s/^$1=//p" .env | tail -1 | tr -d "[:space:]\"'"; }

command -v docker >/dev/null ||
  stop "Docker isn't installed. Install it, then run this again: https://docs.docker.com/get-started/get-docker/"
docker info >/dev/null 2>&1 ||
  stop "Docker isn't running, or needs permission. Start it, or on Linux try: sudo bash setup.sh"
[ -f .env ] || stop "The .env file is missing from this folder. Copy .env.example, name the copy .env and fill it in."

# Firebase gives its key a long name.
if [ ! -f firebase.json ]; then
  for key in *firebase-adminsdk*.json; do
    if [ -f "$key" ]; then mv "$key" firebase.json; break; fi
  done
fi
[ -f firebase.json ] || stop "Put the key file from Firebase in this folder: Project settings, Service accounts, Generate new private key."
chmod 644 firebase.json

for name in JWT_SECRET MINIO_PASSWORD; do
  if grep -qE "^$name=[[:space:]]*$" .env; then
    secret=$(head -c 32 /dev/urandom | od -An -tx1 | tr -d ' \n')
    sed -i.bak "s/^$name=.*/$name=$secret/" .env
    rm .env.bak
    echo "Made a new $name."
  fi
done

docker compose config --quiet || stop "Fill in the value named above in .env, then run this again."

# The commit the API was built from, but only while it works: that's the version to go back to.
working_version() {
  docker compose ps api --format '{{if eq .Health "healthy"}}{{.Label "org.opencontainers.image.revision"}}{{end}}' 2>/dev/null || true
}
started_version() {
  docker compose ps -a api --format '{{.Label "org.opencontainers.image.revision"}}' 2>/dev/null || true
}
before=$(working_version)

docker compose pull ||
  stop "Couldn't download the server. Nothing was changed. Check the internet, and API_VERSION in .env if you set it, then run this again."
if ! docker compose up -d --wait --wait-timeout 120; then
  if [ -n "$before" ] && [ "$before" != "$(started_version)" ]; then
    stop "The new version didn't start, so the shop is offline. To go back to the one before, write this line in .env, then run this again:
  API_VERSION=sha-${before:0:7}
To see why it didn't start: docker compose logs --tail 20 api tunnel"
  fi
  stop "The server didn't start, so the shop is offline. To see why: docker compose logs --tail 20 api tunnel
The first time, check the values in .env, above all TUNNEL_TOKEN. After an update, see \"To go back\" in docs/deployment.md."
fi

echo
echo "The first time, choose the admin login now. Later, just press Enter to keep the login you have:"
echo "typing a name here CHANGES the login, and logs the admin out of every phone and browser."
read -rp "New admin username (Enter = keep the login as it is): " ADMIN_USERNAME
if [ -n "$ADMIN_USERNAME" ]; then
  read -rsp "New admin password (at least 8 characters, hidden while you type): " ADMIN_PASSWORD
  echo
  export ADMIN_USERNAME ADMIN_PASSWORD
  docker compose exec -e ADMIN_USERNAME -e ADMIN_PASSWORD api node src/scripts/set-admin.ts ||
    stop "The admin login wasn't saved. Run this again to retry."
fi

echo
echo "The server is running. Check it at https://$(setting API_DOMAIN)/health"
[ -n "$ADMIN_USERNAME" ] || echo "If there is no admin login yet, run this again and choose one."
pinned=$(setting API_VERSION)
[ -z "$pinned" ] || echo "Note: API_VERSION in .env keeps the server on version $pinned. Remove that line to get updates again."
