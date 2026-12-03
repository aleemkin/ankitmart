import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { buildOpenApiDocument } from "../src/lib/openapi.ts";
import "../src/routes.ts";

test("openapi.json is up to date (run `pnpm gen:openapi` if this fails)", () => {
  const committed = JSON.parse(
    readFileSync(new URL("../openapi.json", import.meta.url), "utf8"),
  ) as unknown;

  expect(buildOpenApiDocument()).toEqual(committed);
});
