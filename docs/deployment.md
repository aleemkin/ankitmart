# AnkitMart: Deployment

The website runs on Cloudflare; the API, MongoDB and MinIO (the uploaded images) run on one computer with Docker, "the server" below. Nothing on the server is open to the internet: a Cloudflare Tunnel connects it to `api.ankitmart.in`.

## The API

The server can run Windows, macOS or Linux, on an Intel or AMD processor (not ARM, such as newer Macs). It needs only Docker: [Docker Desktop](https://docs.docker.com/get-started/get-docker/) on Windows and macOS, Docker Engine on Linux. The commands below are the same everywhere.

1. In the Cloudflare dashboard, create a tunnel (Networking → Tunnels) with the public hostname `api.ankitmart.in` pointing to `http://api:4000`. Copy its token.
2. On the server, make a folder with these three files. The last two are secret and never committed:

   | File | Where it comes from |
   |---|---|
   | `docker-compose.yml` | [deploy/docker-compose.yml](../deploy/docker-compose.yml) |
   | `.env` | [deploy/.env.example](../deploy/.env.example), renamed, with every value filled in |
   | `firebase.json` | The service account key (Firebase console → Project settings → Service accounts), renamed |

3. Open a terminal in that folder. Start it, then create the admin account:

   ```sh
   docker compose up -d --wait
   docker compose exec -e ADMIN_USERNAME=ankit -e "ADMIN_PASSWORD=a long password" api node src/scripts/set-admin.ts
   ```

On Linux, run `chmod 644 firebase.json` if the API can't read the key: it runs as an ordinary user. On Windows and macOS, Docker Desktop starts only after someone signs in, so turn on "Start Docker Desktop when you sign in", and turn off sleep.

`https://api.ankitmart.in/health` answers `{"status":"ok"}` when the API and its database work. The database starts empty: open `/admin` and fill in the settings (UPI ID, shop phone, fees), pincodes, slots, categories and products.

**The API's image** is public: `ghcr.io/aleemkin/ankitmart-api`. GitHub checks every push to `main` and then publishes it, so the server only downloads it. It holds the code and no settings, keys or data.

**To update**, once GitHub has finished (`gh run watch`, or the Actions tab):

```sh
docker compose pull api
docker compose up -d --wait
```

**To go back** to an older version, set `API_VERSION` in `.env` to its tag, such as `sha-a0275cf` (the commit), and run the same `up` command. Every version is listed under Packages on the repo's page.

**After a restart** Docker starts everything again by itself, and the tunnel keeps its address, because the address belongs to its token.

Data stays in the `mongo-data` and `minio-data` volumes; `docker compose down -v` would delete them, so never use `-v` here. For the logs: `docker compose logs -f api`.

The API refuses to start when a production setting is missing, and names it in the log.

## The website

Run these from the root of the repo. Copy `apps/web/.env.example` to `apps/web/.env.production.local` and fill in every value, with `VITE_API_URL=https://api.ankitmart.in`. In the Firebase console, add `ankitmart.in` to the authorised domains for phone login. Then:

```sh
pnpm --filter @ankitmart/web run deploy --domain ankitmart.in    # builds and uploads it (the first time, run `pnpm --filter @ankitmart/web exec wrangler login`)
```

The build stops if a setting is missing, because they're baked into the website. To try a build without them: `pnpm --filter @ankitmart/web exec vite build --mode development`.

## The Android app

The build needs three files. Neither the key nor the Firebase file is ever committed.

1. **Settings:** in `apps/mobile`, copy `env.example.json` to `env.json`. It already has the live API's address.
2. **Firebase:** in the Firebase console, add an Android app with the package name `com.ankitmart.app`, and save its `google-services.json` in `apps/mobile/android/app/`.
3. **The upload key**, which signs what you send to Google Play. Make it once and keep a copy somewhere safe:

   ```sh
   keytool -genkeypair -v -keystore ~/ankitmart-upload.jks -alias upload -keyalg RSA -keysize 2048 -validity 10000
   ```

   Then create `apps/mobile/android/key.properties`:

   ```properties
   storeFile=/home/you/ankitmart-upload.jks
   storePassword=…
   keyAlias=upload
   keyPassword=…
   ```

Build it, and upload `build/app/outputs/bundle/release/app-release.aab` in the Play Console:

```sh
cd apps/mobile
flutter build appbundle --dart-define-from-file=env.json
```

With the upload key in place, the build stops if a setting or the Firebase file is missing. Raise `version` in `pubspec.yaml` for every upload.

**Update the live API before you release a new app version.** The app may need something the API didn't have before, such as `appTheme` in the settings.

**Phone login needs the app's fingerprints.** In the Firebase console (Project settings → Your apps), add the SHA-1 and SHA-256 of the upload key (`keytool -list -v -keystore ~/ankitmart-upload.jks`) and of Google's own signing key (in the Play Console, under app signing). Without the second one, login fails in the app installed from the Play Store.

**The Play Console also asks for:**

- the foreground service declaration, with a short video of the admin sharing the location during a delivery;
- the data safety form: precise location (address pins and the admin's position), name, phone number, addresses, orders and crash reports;
- the account deletion link, `https://ankitmart.in/account/delete`, and the privacy policy, `https://ankitmart.in/privacy`;
- the admin login for Google's reviewers, under App access.
