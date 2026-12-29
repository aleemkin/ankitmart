# AnkitMart: Deployment

The website runs on Cloudflare; the API, MongoDB and MinIO (the uploaded images) run on one computer with Docker, "the server" below. Nothing on the server is open to the internet: a Cloudflare Tunnel connects it to `api.ankitmart.in`. If your domain is another one, use it wherever this guide says `ankitmart.in`.

## Firebase, once

Phone login needs all of this, in the [Firebase console](https://console.firebase.google.com):

1. Upgrade the project to the **Blaze plan**. Without it, no SMS is sent.
2. Authentication → Sign-in method: turn on **Phone**.
3. Authentication → Settings → SMS region policy: allow **India only**. Otherwise strangers can make the shop pay for SMS sent abroad.
4. Authentication → Settings → Authorised domains: add the website's address, `ankitmart.in`.
5. In Google Cloud → Billing → Budgets & alerts, set a **budget alert** for the project.

## The API

The server can run Windows, macOS or Linux, on an Intel or AMD processor (not ARM, such as newer Macs). It needs only Docker: [Docker Desktop](https://docs.docker.com/get-started/get-docker/) on Windows and macOS, Docker Engine on Linux.

**Docker must start with the computer**, or the shop stays offline after a power cut:

- Windows and macOS: turn on "Start Docker Desktop when you sign in", and turn off sleep. Docker starts only after someone signs in.
- Linux: run `sudo systemctl enable --now docker` once. With a desktop, also turn off automatic suspend in the power settings. A laptop sleeps when its lid is closed too, and the shop is offline while it does.

### First start

1. In the Cloudflare dashboard, create a tunnel (Networking → Tunnels) with the public hostname `api.ankitmart.in` pointing to `http://api:4000`. Copy its token.
2. On the server, make a folder with these files. `.env` and the key are secret and never committed:

   | File | Where it comes from |
   |---|---|
   | `docker-compose.yml` | [deploy/docker-compose.yml](../deploy/docker-compose.yml) |
   | `setup.bat` (Windows) or `setup.sh` (macOS, Linux) | [deploy/](../deploy/) |
   | `.env` | [deploy/.env.example](../deploy/.env.example), renamed and filled in. Leave `JWT_SECRET` and `MINIO_PASSWORD` empty: setup makes them. |
   | `firebase.json` | The service account key (Firebase console → Project settings → Service accounts), from the same Firebase project. Setup renames it. |

3. Run setup: double-click `setup.bat`, or run `bash setup.sh` in a terminal. It downloads the server, starts it and asks for the admin login. **Choose your own username and password: this login opens every customer's details.**

`https://api.ankitmart.in/health` answers `{"status":"ok"}` when the API and its database work. The database starts empty: open `/admin` and fill in the settings (UPI ID, shop phone, fees), pincodes, slots, categories and products. Don't open without the shop phone: customers are told to call it when something goes wrong.

### To update

GitHub checks every push to `main` and then publishes the API's image, `ghcr.io/aleemkin/ankitmart-api`. It's public, and holds the code but no settings, keys or data. Once GitHub has finished (`gh run watch`, or the Actions tab), run setup again and press Enter at the admin question: typing a name there changes the login and logs the admin out everywhere.

If `deploy/docker-compose.yml` changed since your last update, copy the new one to the server first. Setup downloads the API, not this file.

### To go back

If an update doesn't start, setup shows the line to write in `.env`, such as `API_VERSION=sha-a0275cf`. Write it and run setup again. Every version is listed under Packages on the repo's page.

The server then stays on that version. Remove the line to get updates again.

### Keep a copy

**Everything is on this one computer: orders, customers, products and pictures. If its disk breaks or it's stolen, they are gone.** Nothing makes a copy by itself. Once a week, open a terminal in the server's folder and run:

```sh
docker compose exec mongo mongodump --quiet --db ankitmart --archive=/tmp/ankitmart.gz --gzip
docker compose cp mongo:/tmp/ankitmart.gz ankitmart.gz
docker compose cp minio:/data/. photos
```

Then put `ankitmart.gz` and the `photos` folder on a USB stick or another computer. Keep them safe: they hold customers' names, phone numbers and addresses. Keep a copy of `.env` and `firebase.json` too.

**To put the copy back**, place both in the server's folder. This replaces what is there now, and the shop is offline until the last step:

```sh
docker compose stop
docker compose up -d --wait mongo minio
docker compose cp ankitmart.gz mongo:/tmp/ankitmart.gz
docker compose exec mongo mongorestore --quiet --archive=/tmp/ankitmart.gz --gzip --drop
docker compose cp photos/. minio:/data
docker compose restart minio
```

Then run setup, and press Enter at the admin question: the login comes back with the copy.

### To move to another computer

**Only one computer may run the server.** With two, customers' orders go to two different databases.

1. On the old computer, run `docker compose stop tunnel`. The shop is now offline, so no order can get lost. Make a copy (see [Keep a copy](#keep-a-copy)), then run `docker compose down`.
2. Copy the whole folder to the new computer, with `.env` as it is.
3. On the new computer, put the copy back as above, and run setup.

### By hand

Setup only runs these, which work on every system:

```sh
docker compose pull
docker compose up -d --wait
docker compose exec -e ADMIN_USERNAME=your-name -e "ADMIN_PASSWORD=your own password" api node src/scripts/set-admin.ts
```

- The logs: `docker compose logs -f api`. The API refuses to start when a setting is missing or wrong, and names it there.
- On Linux, run `chmod 644 firebase.json` if the API can't read the key: it runs as an ordinary user.
- **Never use `docker compose down -v`:** it deletes all orders, products and pictures (the `mongo-data` and `minio-data` volumes).

## The website

Run these from the root of the repo. Copy `apps/web/.env.example` to `apps/web/.env.production.local` and fill in every value, with `VITE_API_URL=https://api.ankitmart.in`. Then:

```sh
pnpm --filter @ankitmart/web run deploy --domain ankitmart.in    # builds and uploads it (the first time, run `pnpm --filter @ankitmart/web exec wrangler login`)
```

The build stops if a setting is missing, because they're baked into the website. To try a build without them: `pnpm --filter @ankitmart/web exec vite build --mode development`.

**www:** in Cloudflare, add a proxied DNS record for `www` (type AAAA, value `100::`), then a redirect rule from `www.ankitmart.in` to `https://ankitmart.in` that keeps the path. Don't add www as a second address of the website: the API accepts only the one in `DOMAIN`.

## The Android app

The build needs three files. Neither the key nor the Firebase file is ever committed.

1. **Settings:** in `apps/mobile`, copy `env.example.json` to `env.json`. If the shop isn't on `ankitmart.in`, change both addresses, each with `https://`: `API_URL` is the API, and `WEBSITE_URL` the website, whose admin panel the app opens.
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

**Update the API first, then the website, then the app.** A new website or app may need something the old API doesn't have. Phones keep old versions of the app for months, so the API must never remove or rename something it already returns, or make a new request field required.

**Phone login needs the app's fingerprints.** In the Firebase console (Project settings → Your apps), add the SHA-1 and SHA-256 of the upload key (`keytool -list -v -keystore ~/ankitmart-upload.jks`) and of Google's own signing key (in the Play Console, under app signing). Without the second one, login fails in the app installed from the Play Store.

**The Play Console also asks for:**

- the foreground service declaration, with a short video of the admin sharing the location during a delivery;
- the data safety form: precise location (address pins and the admin's position), name, phone number, addresses, orders and crash reports;
- the account deletion link, `https://ankitmart.in/account/delete`, and the privacy policy, `https://ankitmart.in/privacy`;
- the admin login for Google's reviewers, under App access. It opens the real shop, with every customer's name, phone number and address, so send the first review before the shop has real customers: with sample products and one made-up order that is out for delivery. Change the password after a review. Google can check the app again at any time, so **whenever you change the admin password, change it in App access at the same moment**.
