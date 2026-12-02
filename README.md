# AnkitMart

The grocery shop at [ankitmart.in](https://ankitmart.in): a website, an admin panel and an Android app, all served by one API.

- What it does: [docs/requirements.md](docs/requirements.md)
- How it's built: [docs/tech-stack.md](docs/tech-stack.md)

## Getting started

You need Node 26 (`nvm use`) and pnpm (`npm install -g pnpm`).

```sh
pnpm install
pnpm dev          # the API on http://localhost:4000
```

Every setting has a working default for development. To change one, copy `apps/api/.env.example` to `apps/api/.env`.

## Commands

| Command | What it does |
|---|---|
| `pnpm dev` | Runs the API and restarts it on every change |
| `pnpm check` | Lint, format check, typecheck and all tests. Run it before every commit. |
| `pnpm fix` | Fixes formatting and the lint issues that can be fixed automatically |
| `pnpm test` | All tests |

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
