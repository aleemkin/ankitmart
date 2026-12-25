import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { ApiProblem, createApi, createHttp, OFFLINE } from "../../src/lib/api.ts";
import { Session } from "../../src/lib/session.ts";

// A fake API: it accepts only the current access token, and /auth/refresh hands out the next one.
function fakeApi() {
  const state = { current: "token-2", refreshes: 0, refreshWorks: true, seen: [] as string[] };
  const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const request = input instanceof Request ? input : new Request(input, init);
    const path = new URL(request.url).pathname;
    if (path === "/auth/refresh") {
      state.refreshes++;
      if (!state.refreshWorks)
        return Response.json(
          { error: { code: "UNAUTHORIZED", message: "Please log in again" } },
          { status: 401 },
        );
      return Response.json({ accessToken: state.current, expiresAt: "2030-01-01T00:00:00.000Z" });
    }
    if (request.headers.get("authorization") !== `Bearer ${state.current}`) {
      return Response.json(
        { error: { code: "UNAUTHORIZED", message: "Please log in again" } },
        { status: 401 },
      );
    }
    state.seen.push(`${request.method} ${path} ${await request.text()}`);
    return Response.json({ ok: true });
  });
  vi.stubGlobal("fetch", fetchMock);
  return state;
}

describe("the API client", () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.unstubAllGlobals());

  test("refreshes an expired token once for requests at the same moment, and sends them again", async () => {
    const server = fakeApi();
    const session = new Session("/auth/refresh", "hint");
    session.signIn({ accessToken: "token-1", expiresAt: "2030-01-01T00:00:00.000Z" });
    const api = createApi(createHttp(session));

    const results = await Promise.all([
      api.get("/me"),
      api.post("/orders", { items: [1, 2] }),
      api.patch("/me", { name: "Asha" }),
    ]);

    expect(results).toEqual([{ ok: true }, { ok: true }, { ok: true }]);
    expect(server.refreshes).toBe(1);
    expect(session.token).toBe("token-2");
    // The bodies were sent again, unchanged.
    expect(server.seen.sort()).toEqual([
      "GET /me ",
      'PATCH /me {"name":"Asha"}',
      'POST /orders {"items":[1,2]}',
    ]);
  });

  test("when the login has ended, the caller gets the API's message and the session is cleared", async () => {
    const server = fakeApi();
    server.refreshWorks = false;
    const session = new Session("/auth/refresh", "hint");
    session.signIn({ accessToken: "token-1", expiresAt: "2030-01-01T00:00:00.000Z" });
    const api = createApi(createHttp(session));

    const error = await api.get("/me").catch((e: unknown) => e);

    expect(error).toBeInstanceOf(ApiProblem);
    expect(error).toMatchObject({
      status: 401,
      code: "UNAUTHORIZED",
      message: "Please log in again",
    });
    expect(session.status).toBe("out");
    expect(localStorage.getItem("hint")).toBeNull();
  });

  test("a server that is down for a moment doesn't log anyone out", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("Bad gateway", { status: 502 })),
    );
    const session = new Session("/auth/refresh", "hint");
    session.signIn({ accessToken: "token-1", expiresAt: "2030-01-01T00:00:00.000Z" });

    expect(await session.refresh()).toBeNull();

    expect(session.status).toBe("in");
    expect(localStorage.getItem("hint")).toBe("1");
  });

  test("an open page whose login can't be renewed isn't told to log in again", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) =>
        String(input instanceof Request ? input.url : input).endsWith("/auth/refresh")
          ? new Response("Bad gateway", { status: 502 })
          : new Response("{}", { status: 401 }),
      ),
    );
    const session = new Session("/auth/refresh", "hint");
    session.signIn({ accessToken: "token-1", expiresAt: "2030-01-01T00:00:00.000Z" });

    const error = await createApi(createHttp(session))
      .get("/me")
      .catch((e: unknown) => e);

    expect(error).toMatchObject({ code: "NETWORK", message: OFFLINE });
    expect(session.status).toBe("in");
  });

  test("being offline becomes a friendly message", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new TypeError("Failed to fetch");
      }),
    );
    const api = createApi(createHttp(new Session("/auth/refresh", "hint")));

    const error = await api.post("/cart/quote", {}).catch((e: unknown) => e);

    expect(error).toMatchObject({ code: "NETWORK", message: OFFLINE });
  });

  test("a visitor who never logged in isn't sent to the API to check", async () => {
    const server = fakeApi();
    const session = new Session("/auth/refresh", "hint");

    await session.restore();

    expect(session.status).toBe("out");
    expect(server.refreshes).toBe(0);
  });
});
