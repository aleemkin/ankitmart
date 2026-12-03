import express, { Router } from "express";
import request from "supertest";
import { describe, expect, test } from "vitest";
import { z } from "zod";
import { buildOpenApiDocument } from "../src/lib/openapi.ts";
import { defineRoute } from "../src/lib/route.ts";
import { errorHandler } from "../src/middleware/error-handler.ts";

// A small app with test-only routes, to check what defineRoute does for every route.
const router = Router();

defineRoute(router, {
  method: "post",
  path: "/test-items/:id",
  summary: "Create a test item",
  tags: ["Test"],
  params: z.object({ id: z.string().min(3) }),
  query: z.object({ qty: z.coerce.number().int().positive() }),
  body: z.object({ name: z.string().min(1) }),
  response: z.object({ id: z.string(), name: z.string(), qty: z.number() }),
  status: 201,
  // Returns an extra field that isn't in the response schema.
  handler: ({ params, query, body }) => ({ ...body, id: params.id, qty: query.qty, secret: "x" }),
});

defineRoute(router, {
  method: "get",
  path: "/test-broken",
  summary: "A route whose handler returns the wrong shape",
  tags: ["Test"],
  response: z.object({ count: z.number() }),
  handler: () => ({ count: "three" }) as unknown as { count: number },
});

const app = express().use(express.json()).use(router).use(errorHandler);

describe("defineRoute", () => {
  test("passes the parsed params, query and body to the handler", async () => {
    const res = await request(app).post("/test-items/abc?qty=2").send({ name: "Rice" });

    expect(res.status).toBe(201);
    expect(res.body).toEqual({ id: "abc", name: "Rice", qty: 2 });
  });

  test("drops fields that aren't in the response schema", async () => {
    const res = await request(app).post("/test-items/abc?qty=2").send({ name: "Rice" });

    expect(res.body).not.toHaveProperty("secret");
  });

  test("refuses invalid input with the field that is wrong", async () => {
    const res = await request(app).post("/test-items/abc?qty=2").send({ name: "" });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_FAILED");
    expect(res.body.error.issues).toEqual([
      { path: "name", message: expect.any(String) as string },
    ]);
  });

  test("a response that doesn't match its schema is a server error, not sent to the client", async () => {
    const res = await request(app).get("/test-broken");

    expect(res.status).toBe(500);
    expect(res.body).toEqual({
      error: { code: "INTERNAL", message: "Something went wrong. Please try again." },
    });
  });

  test("adds the route to the OpenAPI spec", () => {
    const spec = buildOpenApiDocument();
    const operation = spec.paths["/test-items/{id}"]?.post;

    expect(operation?.summary).toBe("Create a test item");
    expect(operation?.responses).toHaveProperty("201");
  });
});
