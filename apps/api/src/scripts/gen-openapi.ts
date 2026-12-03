// Writes apps/api/openapi.json, which the Flutter app's API client is generated from.
// Run with `pnpm gen:openapi` after changing any route or schema.
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { buildOpenApiDocument } from "../lib/openapi.ts";
import "../routes.ts";

const file = fileURLToPath(new URL("../../openapi.json", import.meta.url));
writeFileSync(file, `${JSON.stringify(buildOpenApiDocument(), null, 2)}\n`);
console.log(`Wrote ${file}`);
