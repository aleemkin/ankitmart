import { afterEach, describe, expect, test, vi } from "vitest";
import { createApi, createHttp } from "../src/lib/api.ts";

describe("the API client", () => {
  afterEach(() => vi.unstubAllGlobals());

  test("being offline becomes a friendly message", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new TypeError("Failed to fetch");
      }),
    );
    const api = createApi(createHttp());

    const error = await api.post("/cart/quote", {}).catch((e: unknown) => e);

    expect(error).toMatchObject({
      code: "NETWORK",
      message: "Can't reach AnkitMart. Check your internet and try again.",
    });
  });
});
