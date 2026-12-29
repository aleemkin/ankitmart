import mongoose from "mongoose";
import request from "supertest";
import { describe, expect, test, vi } from "vitest";
import { createApp } from "../src/app.ts";

const app = createApp();

describe("GET /health", () => {
  test("is ok while the database is up, and 503 when it's down", async () => {
    const up = await request(app).get("/health");
    expect(up.status).toBe(200);
    expect(up.body).toEqual({ status: "ok" });

    const state = vi.spyOn(mongoose.connection, "readyState", "get").mockReturnValue(0);
    const down = await request(app).get("/health");
    state.mockRestore();
    expect(down.status).toBe(503);
  });
});

describe("CORS", () => {
  test("only the website may call the API from a browser with cookies", async () => {
    const from = (origin: string) => request(app).get("/health").set("Origin", origin);

    const website = await from("http://localhost:5173");
    expect(website.headers["access-control-allow-origin"]).toBe("http://localhost:5173");
    expect(website.headers["access-control-allow-credentials"]).toBe("true");
    expect(
      (await from("https://evil.example")).headers["access-control-allow-origin"],
    ).toBeUndefined();
  });
});

describe("errors", () => {
  test("unknown routes return the standard error shape", async () => {
    const res = await request(app).get("/no-such-route");

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: { code: "NOT_FOUND", message: "Page not found" } });
  });

  test("a body that isn't JSON is refused", async () => {
    const res = await request(app)
      .post("/health")
      .set("Content-Type", "application/json")
      .send("{not json");

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("INVALID_JSON");
  });

  test("a broken URL or an unknown charset is the client's fault, not a server error", async () => {
    const url = await request(app).get("/products/%E0%A4%A");
    const charset = await request(app)
      .post("/cart/quote")
      .set("Content-Type", "application/json; charset=foo")
      .send("{}");

    for (const res of [url, charset]) {
      expect(res.status).toBe(400);
      expect(res.body.error).toEqual({
        code: "BAD_REQUEST",
        message: "This request isn't valid",
      });
    }
  });

  test("security headers are set", async () => {
    const res = await request(app).get("/health");

    expect(res.headers["x-content-type-options"]).toBe("nosniff");
    expect(res.headers["x-powered-by"]).toBeUndefined();
  });
});
