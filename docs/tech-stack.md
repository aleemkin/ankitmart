# AnkitMart: Tech Stack

What the app is built with, and what is left out on purpose. What it does is in [requirements.md](requirements.md).

## Overview

| Layer | Choice |
|---|---|
| Domains | `ankitmart.in` (website, admin panel at `/admin`), `api.ankitmart.in` (API) |
| Website | Vite + React + TypeScript SPA, hosted on Cloudflare Workers (static assets) |
| Android app | Flutter + GetX (customers, plus an admin mode) |
| Maps | OpenStreetMap tiles, no Google Maps (`flutter_map` in the app, Leaflet on the website) |
| API | Node.js (LTS) + Express 5 |
| Database | MongoDB 8, single node (single-node replica set) |
| Image storage | MinIO, single node (one Docker volume). Private: the API reads from it and serves the images at `/media/*`. The server is [`pgsty/silo`](https://github.com/pgsty/silo), the maintained fork of MinIO: MinIO archived its own repository and no longer publishes images. |
| Ingress | Cloudflare Tunnel (`cloudflared`) |
| DNS / Edge | Cloudflare DNS, DDoS protection, WAF (free plan) |
| Push notifications | Firebase Cloud Messaging, Android app only: customers and admin mode (FCM is free; the Firebase project is on Blaze because of phone OTP) |
| Crash reporting | Firebase Crashlytics |
| Deployment (backend) | Docker Compose on one server (`deploy/docker-compose.yml`): MongoDB, MinIO, the API and the tunnel. No port is open to the internet. GitHub Actions checks every push to `main`, then publishes the API's image on ghcr.io. |

## Backend (API)

| Purpose               | Library                                                       |
| --------------------- | ------------------------------------------------------------- |
| Language              | TypeScript (strict)                                           |
| Framework             | `express` v5                                                  |
| Validation            | `zod`                                                         |
| Security headers      | `helmet`                                                      |
| Rate limiting         | `express-rate-limit`                                          |
| Logging               | `pino`, `pino-http`                                           |
| File uploads          | `multer`                                                      |
| Image processing      | `sharp`                                                       |
| MongoDB               | `mongoose`                                                    |
| Image storage         | `@aws-sdk/client-s3` (MinIO speaks the S3 protocol; its own `minio` client has unpatched dependencies) |
| Password hashing      | `argon2`                                                      |
| Push notifications    | `firebase-admin`                                              |
| API spec              | OpenAPI generated from zod (`@asteasolutions/zod-to-openapi`) |
| Tests                 | Vitest + `supertest`, against the Docker MongoDB and MinIO with a throwaway database and bucket per test worker (so transactions are tested for real) |
| Lint / format         | Biome (one config shared with the website)                    |

## Website

| Purpose | Choice |
|---|---|
| Language | TypeScript |
| Build tool | Vite |
| UI | React |
| Routing | React Router (SPA mode) |
| Server data | TanStack Query |
| Styling | Tailwind CSS |
| Components | shadcn/ui |
| Forms | react-hook-form + zod |
| HTTP | `ky` (one client with a hook that refreshes the access token) |
| Maps (address pin) | `react-leaflet` + OpenStreetMap tiles |
| Icons | `lucide-react` (the shadcn/ui default) |
| Fonts | Plus Jakarta Sans (text), Fraunces (the website's headings) and Montserrat (the logo's name), self-hosted with Fontsource |
| Brand | The shop's logo from ankitmart.in (`apps/web/public/brand`). Green `#23754a` is the main colour, on a cream background `#fbf7f0`; orange `#b9520b` marks offers. Every colour is a token in `apps/web/src/index.css`. |
| UPI QR code | `qrcode.react` |
| Animations (empty states, home page cards) | `lottie-web` (its light SVG player), loaded only on pages that show one |
| Phone login | Firebase JS SDK, loaded only on the login page |
| Package manager | pnpm |
| Lint / format | Biome |
| Tests | Vitest + Testing Library (jsdom) |
| Deploy | `wrangler` |

## Android App (Flutter)

| Purpose | Package |
|---|---|
| State / routing / DI | `get` (GetX), pinned stable version |
| HTTP | `dio` |
| API client + models | Generated from the API's OpenAPI spec with OpenAPI Generator (`dart-dio`), run in Docker so no Java install is needed. No hand-written models. |
| Secure token storage | `flutter_secure_storage` |
| Simple settings | `shared_preferences` |
| Image display | `cached_network_image` |
| Push notifications | `firebase_messaging` |
| Crash reporting | `firebase_crashlytics` |
| Maps | `flutter_map` + OpenStreetMap tiles (set `userAgentPackageName`, as OSM's tile policy asks) |
| Location | `geolocator` (GPS, plus its Android foreground service for live tracking) |
| `tel:`, `geo:` and `upi://` links | `url_launcher` |
| Website's admin pages in admin mode | `webview_flutter`, with `image_picker` for uploading photos there |
| Animations (empty pages) | `lottie`, with the same files as the website |
| Order keys (UUID) | `uuid` |
| Festival themes | Drawn in code (`CustomPainter`), no picture files |

## Codebase

The goal is a codebase that is easy to maintain and quick to work in: one repo, one source of truth for data shapes, and the same layout in every part.

```
ankitmart/
├── apps/
│   ├── api/          Express API
│   ├── web/          React SPA: shop + admin panel (/admin)
│   └── mobile/       Flutter app: shop + admin mode
├── shared/           zod schemas, types and constants (order statuses, money helpers), a plain folder
├── seed/             the sample shop for development
├── deploy/           the live API: Docker Compose file, its settings and the setup scripts
├── docs/             requirements, tech stack and deployment
├── docker-compose.yml    MongoDB (single-node replica set) and MinIO for development
├── biome.json
└── pnpm-workspace.yaml   api and web; Flutter sits alongside
```

- **One source of truth:** the zod schemas in `shared/` drive everything:
  - the API's request validation;
  - the website's forms and response types, imported directly;
  - the OpenAPI spec, from which the Flutter client and models are generated (`pnpm gen:dart`).
  
  A field is changed once, and a mismatch shows up as a type error in the API, website or app instead of a bug in production.
- **API layout:** one folder per topic (`products`, `categories`, `banners`, `pincodes`, `slots`, `orders`, `users`, `auth`, `tracking`, `notifications`, …), each with its routes, service and mongoose model. Where the admin's part is large, it has its own files next to them (`orders.admin.routes.ts`). Routes stay thin (validate, call the service, respond); business rules live in services, where they are easy to test. One error handler returns every error in the same JSON shape.
- **Website layout:** `src/features/<feature>`, split into shop and admin, which never import from each other: what both use is in `components/` or `lib/`. Admin routes are lazy-loaded, so customers never download admin code.
- **Flutter layout:** `lib/core` (`api`, `device`, `state`, `text`, `theme`, `widgets`), which never imports from a feature, and `lib/features/shop/…` and `lib/features/admin/…`, each feature with its pages and GetX controllers. A page gets its controller from `Scoped`, so two product pages can be open at once.
- **Checks:** `pnpm check` runs Biome, the TypeScript compiler and Vitest; the app uses `flutter analyze` and `flutter test`. GitHub runs all of them on every push to `main`.
- **Local dev:** `pnpm db:up` starts MongoDB and MinIO, and `pnpm dev` runs the API and website with hot reload. Node and pnpm versions are pinned in the repo.

## Not Using

Translations (English only), `mongodb-memory-server` (its MongoDB binaries need OpenSSL 3; tests use the Docker MongoDB instead), Firebase App Check (no Play Integrity or reCAPTCHA setup), Cloudflare cache rules, Kubernetes, Workers VPC, Redis, message queues, microservices, multi-node DB/storage, Next.js, global state libraries on web, GetConnect / GetStorage, web push, automatic backups (a weekly copy by hand is in [deployment.md](deployment.md)), Google Maps (no SDKs, APIs or links), `flutter_background_geolocation` (needs a paid licence on Android), websockets for tracking (polling is enough).
