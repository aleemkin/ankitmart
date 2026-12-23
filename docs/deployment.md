# AnkitMart: Deployment

The website runs on Cloudflare; the API, MongoDB and MinIO (the uploaded images) run on one server with Docker. Nothing on the server is open to the internet: a Cloudflare Tunnel connects it to `api.ankitmart.in`.

Run every command from the root of the repo.

## The API

1. In the Cloudflare dashboard, create a tunnel (Networking → Tunnels) with the public hostname `api.ankitmart.in` pointing to `http://api:4000`. Copy its token.
2. On the server, install Docker, copy the repo there, and add two files. Neither is ever committed:

   ```sh
   cp deploy/.env.example deploy/.env    # fill in JWT_SECRET, MINIO_PASSWORD, FIREBASE_PROJECT_ID and TUNNEL_TOKEN
   # deploy/firebase.json: the service account key (Firebase console → Project settings → Service accounts)
   chmod 644 deploy/firebase.json        # the API runs as an ordinary user and has to read it
   ```

3. Start it, then create the admin account:

   ```sh
   docker compose -f deploy/docker-compose.yml up -d --build --wait
   docker compose -f deploy/docker-compose.yml exec -e ADMIN_USERNAME=ankit -e ADMIN_PASSWORD='a long password' api node src/scripts/set-admin.ts
   ```

`https://api.ankitmart.in/health` answers `{"status":"ok"}` when the API and its database work. The database starts empty: open `/admin` and fill in the settings (UPI ID, shop phone, fees), pincodes, slots, categories and products.

**To update**, pull the new code and run the same `up` command. Data stays in the `mongo-data` and `minio-data` volumes; `docker compose down -v` would delete them, so never use `-v` here. For the logs: `docker compose -f deploy/docker-compose.yml logs -f api`.

The API refuses to start when a production setting is missing, and names it in the log.

## The website

Copy `apps/web/.env.example` to `apps/web/.env.production.local` and fill in every value, with `VITE_API_URL=https://api.ankitmart.in`. In the Firebase console, add `ankitmart.in` to the authorised domains for phone login. Then:

```sh
pnpm --filter @ankitmart/web run deploy    # builds and uploads it (the first time, run `pnpm --filter @ankitmart/web exec wrangler login`)
```

The build stops if a setting is missing, because they're baked into the website. To try a build without them: `pnpm --filter @ankitmart/web exec vite build --mode development`.
