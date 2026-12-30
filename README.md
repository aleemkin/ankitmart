# AnkitMart

The grocery shop at [ankitmart.in](https://ankitmart.in): a website, an admin panel and an Android app, all served by one API.

- What it does: [docs/requirements.md](docs/requirements.md)
- How it's built: [docs/tech-stack.md](docs/tech-stack.md)
- How to put it live: [docs/deployment.md](docs/deployment.md)

## Getting started

You need Node 26, pnpm (`npm install -g pnpm`) and Docker.

```sh
pnpm install
pnpm db:up        # MongoDB and MinIO (image storage) in Docker
pnpm dev          # the API on http://localhost:4000 and the website on http://localhost:5173
```

The shop starts empty. In another terminal, create the admin account, then add a sample shop: 100 products, pincodes 400001 and 400005, delivery slots and banners.

```sh
export ADMIN_USERNAME=ankit ADMIN_PASSWORD='a long password'
pnpm admin:set
pnpm db:seed
```

Every setting has a working default for development. To change one, copy `apps/api/.env.example` to `apps/api/.env`, or `apps/web/.env.example` to `apps/web/.env.development.local`.

**Phone login in development** needs a Firebase project with test numbers, which log in with a fixed code and send no SMS. In the Firebase console, turn on Phone under Authentication → Sign-in method, and add numbers and codes there under "Phone numbers for testing". Under Settings → Authorised domains, add `localhost`. Then put the project's id in `apps/api/.env` (`FIREBASE_PROJECT_ID`) and the web app's values in `apps/web/.env.development.local` (`VITE_FIREBASE_…`). Without them everything else works, and the login page says that phone login isn't set up.

**The admin panel** is at http://localhost:5173/admin. To change the password, run `pnpm admin:set` again with the new one; that logs the admin out everywhere.

**The Android app** needs [Flutter](https://docs.flutter.dev/get-started/install) and an Android phone or emulator. With the API running, connect the phone to this computer's port, then start the app:

```sh
adb reverse tcp:4000 tcp:4000
cd apps/mobile && flutter run --dart-define=FIREBASE=true
```

That needs the Firebase project's `google-services.json` in `apps/mobile/android/app/` ([docs/deployment.md](docs/deployment.md#the-android-app)). Without it, leave out `--dart-define=FIREBASE=true`: the app runs without phone login.

Admin mode is in the app under Account → Shop admin login, with the same login as the admin panel.

## Commands

| Command | What it does |
|---|---|
| `pnpm dev` | Runs the API and the website with hot reload |
| `pnpm check` | Lint, format check, typecheck and all tests. Run it before every commit. |
| `pnpm fix` | Fixes formatting and the lint issues that can be fixed automatically |
| `pnpm test` | All tests (the API tests need `pnpm db:up`) |
| `pnpm gen:openapi` | Rewrites `apps/api/openapi.json`. Run it after changing a route or schema; a test fails if you forget. |
| `pnpm gen:dart` | Rewrites the Android app's API client from `openapi.json` (needs Docker and Flutter). Run it after `pnpm gen:openapi`. |
| `flutter analyze` / `flutter test` | The Android app's checks. Run them in `apps/mobile`. |
| `pnpm db:up` / `pnpm db:down` | Starts or stops MongoDB and MinIO. Data is kept in Docker volumes. To browse the images, open http://localhost:9001 (user `ankitmart`, password `ankitmart-dev`). |
| `pnpm db:seed` | Adds the sample shop to an empty one, through the running API. The products are in `seed/shop.json` and their pictures in `seed/photos/`. To start again from nothing, `docker compose down -v` deletes the whole development database and its images; then run `pnpm db:up`, `pnpm admin:set` and `pnpm db:seed`. |
| `pnpm admin:set` | Creates the admin account or changes its password (see above) |

The OpenAPI spec of the running API is at http://localhost:4000/openapi.json (not in production).

## Code layout

```
apps/api/    the API: one folder per topic in src/modules (routes, service, model)
apps/web/    the website and the admin panel
apps/mobile/ the Android app: the shop and admin mode
shared/      zod schemas, types and money helpers used by both: import them from "#shared"
seed/        the sample shop for development: a data file, pictures and one script that sends them to the API
deploy/      the live API: MongoDB, MinIO, the API and the Cloudflare Tunnel in Docker Compose, and the setup scripts
docs/        requirements, tech stack and deployment
```

`shared/` is a plain folder, not a package. Each app maps `#shared` to it in its `package.json` (`imports`), so a field renamed in the API is a type error in the website.

`apps/web/src`:

- `features/shop/…`: the customer pages, one folder per feature (catalog, cart, checkout, orders, account, location…). Each feature keeps its requests in its own `queries.ts`; `features/shop/queries.ts` holds what they share (cache keys, settings, the logged-in customer).
- `features/admin/…`: the admin panel, a separate download (customers never load it), laid out the same way, with the same topic names as the API. `features/admin/form/` holds what its forms share.
- `features/shop` and `features/admin` never import from each other. What both use is in `components/` or `lib/`.
- `components/ui/`: shadcn/ui components. `components/`: the app's own shared pieces (`Field`, `Panel`, `QueryState`, `ConfirmDialog`, …). The admin panel's own are in `features/admin/ui.tsx`.
- `lib/api.ts`: the HTTP client. It sends the access token, refreshes it once when it expires, and turns every error into an `ApiProblem` whose message can be shown as is.

`apps/mobile/lib`:

- `core/`: what every page shares. It never imports from a feature. `api/` has the API client and logins, `device/` what talks to Android and Firebase (push messages, links), `state/` what the app remembers (cart, delivery location), `text/` prices, dates and labels, and `widgets/` the common widgets. `theme/` holds the colours and the festival themes. A new theme also needs its name in `shared/settings.ts` and a colour sample in the admin panel's `AppThemePanel.tsx`, a greeting font, a launcher icon and splash screen (`flutter test tool/make_icons.dart`), its activity in `FestivalActivities.kt` and `MainActivity.showSplash`, and both entries in `AndroidManifest.xml`.
- `features/shop/…` and `features/admin/…`: one folder per feature, each page with its controller. A page with many parts has its own folder, such as `catalog/product/`.
- `test/` has the same folders as `lib/`. The stand-ins for the API and the phone are in `test/fakes/`.
- `go.dart`: every way to open a page. `packages/ankitmart_api` is generated: don't edit it.

## Conventions

- **File names:** React components are `PascalCase.tsx`, one exported component per file. Everything else is `kebab-case.ts`. shadcn's `components/ui/` keeps its own kebab-case.
- **Size:** keep files to roughly 250 lines. When a page grows, move its parts into a folder named after it (for example `catalog/product/Gallery.tsx`, `checkout/steps/DeliveryPicker.tsx`).
- **Requests:** pages call hooks from their feature's `queries.ts`, never `api` directly.
- **Styles:** colours are tokens in `src/index.css` (`bg-primary`, `text-ink-2`, `border-hairline`, …), never raw colour values. Custom buttons and links get the keyboard focus outline with the `focus-ring` utility.
- **API:** `*.routes.ts` only handles HTTP, `*.service.ts` holds the logic, `*.model.ts` the database. Business rules that refuse a request throw `refused(...)` with a message the customer can read.
- **Before committing:** `pnpm check`.

## Adding an API route

Every route is declared once with `defineRoute` (`apps/api/src/lib/route.ts`). That one definition validates the input, checks the response, and adds the route to the OpenAPI spec that the Flutter client is generated from.

```ts
defineRoute(router, {
  method: "get",
  path: "/products/:slug",
  summary: "Get one product",
  tags: ["Catalog"],
  params: z.object({ slug: z.string() }),
  response: Product,                  // a schema from "#shared"
  handler: ({ params }) => catalog.getProduct(params.slug),
});
```

- Schemas the website or app also use go in `shared/`. Give each one a name with `.meta({ id: "Product" })`, so it becomes a named type in the spec.
- Throw `AppError` (or `notFound()`, `conflict()`, …) from `apps/api/src/lib/errors.ts` for errors the client should see. Anything else becomes a 500 and is logged.
- Business rules live in the feature's service file, not in the route.
- Phones keep old versions of the app for months: never remove or rename something the API already returns, and never make a new request field required.
