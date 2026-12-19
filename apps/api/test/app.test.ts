import request from "supertest";
import { describe, expect, test } from "vitest";
import { createApp } from "../src/app.ts";

const app = createApp();

describe("GET /health", () => {
  test("reports the API and database as up", async () => {
    const res = await request(app).get("/health");

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: "ok", db: "up" });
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

  test("security headers are set", async () => {
    const res = await request(app).get("/health");

    expect(res.headers["x-content-type-options"]).toBe("nosniff");
    expect(res.headers["x-powered-by"]).toBeUndefined();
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

  test("security headers are set", async () => {
    const res = await request(app).get("/health");

    expect(res.headers["x-content-type-options"]).toBe("nosniff");
    expect(res.headers["x-powered-by"]).toBeUndefined();
  });
});
