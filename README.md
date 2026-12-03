# AnkitMart

The grocery shop at [ankitmart.in](https://ankitmart.in): a website, an admin panel and an Android app, all served by one API.

- What it does: [docs/requirements.md](docs/requirements.md)
- How it's built: [docs/tech-stack.md](docs/tech-stack.md)

## Getting started

You need Node 26 (`nvm use`), pnpm (`npm install -g pnpm`) and Docker.

```sh
pnpm install
pnpm db:up        # MongoDB in Docker (single-node replica set)
pnpm dev          # the API on http://localhost:4000
```

Every setting has a working default for development. To change one, copy `apps/api/.env.example` to `apps/api/.env`.

## Commands

| Command | What it does |
|---|---|
| `pnpm dev` | Runs the API and restarts it on every change |
| `pnpm check` | Lint, format check, typecheck and all tests. Run it before every commit. |
| `pnpm fix` | Fixes formatting and the lint issues that can be fixed automatically |
| `pnpm test` | All tests (the API tests need `pnpm db:up`) |
| `pnpm gen:openapi` | Rewrites `apps/api/openapi.json`. Run it after changing a route or schema; a test fails if you forget. |
| `pnpm db:up` / `pnpm db:down` | Starts or stops MongoDB. Data is kept in a Docker volume. |

The OpenAPI spec of the running API is at http://localhost:4000/openapi.json (not in production).

## Code layout

```
apps/api/    the API: one folder per module in src/modules
shared/      zod schemas, types and money helpers: import them from "#shared"
docs/        requirements and tech stack
```

`shared/` is a plain folder, not a package. Each app maps `#shared` to it in its `package.json` (`imports`).

## Conventions

- **File names:** `kebab-case.ts`.
- **Size:** keep files to roughly 250 lines.
- **Before committing:** `pnpm check`.

## Adding an API route

Every route is declared once with `defineRoute` (`apps/api/src/lib/route.ts`). That one definition validates the input, checks the response, and adds the route to the OpenAPI spec that the Flutter client is generated from.

```ts
defineRoute(router, {
  method: "get",
  path: "/hello/:name",
  summary: "Say hello",
  tags: ["Example"],
  params: z.object({ name: z.string() }),
  response: z.object({ message: z.string() }),
  handler: ({ params }) => ({ message: `Hello ${params.name}` }),
});
```

- Schemas the website or app also use go in `shared/`. Give each one a name with `.meta({ id: "ApiError" })`, so it becomes a named type in the spec.
- Throw `AppError` (or `notFound()`) from `apps/api/src/lib/errors.ts` for errors the client should see. Anything else becomes a 500 and is logged.
