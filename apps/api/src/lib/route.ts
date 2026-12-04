import type { Request, RequestHandler, Response, Router } from "express";
import { z } from "zod";
import { ApiError, type FieldIssue } from "#shared";
import { type AdminAuth, type AuthKind, authenticate, type UserAuth } from "../middleware/auth.ts";
import { AppError } from "./errors.ts";
import { registry } from "./openapi.ts";

type Method = "get" | "post" | "put" | "patch" | "delete";
type Input<S> = S extends z.ZodType ? z.output<S> : undefined;
type AuthOf<A> = A extends "user" ? UserAuth : A extends "admin" ? AdminAuth : undefined;

interface RouteContext<P, Q, B, A> {
  params: P;
  query: Q;
  body: B;
  /** Who is logged in. Set when the route has `auth`. */
  auth: AuthOf<A>;
  req: Request;
  res: Response;
}

interface RouteDefinition<
  P extends z.ZodObject | undefined,
  Q extends z.ZodObject | undefined,
  B extends z.ZodType | undefined,
  R extends z.ZodType,
  T extends z.input<R>,
  A extends AuthKind | undefined,
> {
  method: Method;
  /** Express-style path. */
  path: string;
  summary: string;
  tags: string[];
  /** Who must be logged in to call this route. */
  auth?: A;
  params?: P;
  query?: Q;
  /** The JSON body. */
  body?: B;
  /** The exact JSON the client receives. Fields not in this schema are dropped. */
  response: R;
  status?: 200 | 201;
  /** Runs before the login check, such as a rate limit. */
  middleware?: RequestHandler[];
  /** Returns the response body; TypeScript checks it against `response`. */
  handler: (ctx: RouteContext<Input<P>, Input<Q>, Input<B>, A>) => Promise<T> | T;
}

/**
 * Adds a route to `router` and to the OpenAPI spec from one definition:
 * - with `auth`, only a logged-in user or admin gets through, and `ctx.auth` says who;
 * - params, query and body are checked with their schemas (400 VALIDATION_FAILED if invalid);
 * - the handler's result is checked against `response`, so the API never sends a shape the
 *   website or app doesn't expect, and never leaks fields that aren't in the schema.
 */
export function defineRoute<
  P extends z.ZodObject | undefined = undefined,
  Q extends z.ZodObject | undefined = undefined,
  B extends z.ZodType | undefined = undefined,
  R extends z.ZodType = z.ZodType,
  // `const` keeps literals such as "ok" or true as they are, instead of widening them to
  // string or boolean before they are checked against the response schema.
  const T extends z.input<R> = z.input<R>,
  A extends AuthKind | undefined = undefined,
>(router: Router, def: RouteDefinition<P, Q, B, R, T, A>): void {
  const status = def.status ?? 200;
  registerInSpec(def, status);

  const handle: RequestHandler = async (req, res) => {
    const ctx = {
      params: parseInput(def.params, req.params),
      query: parseInput(def.query, req.query),
      body: parseInput(def.body, req.body ?? {}),
      auth: res.locals.auth,
      req,
      res,
    } as RouteContext<Input<P>, Input<Q>, Input<B>, A>;

    const result = def.response.safeParse(await def.handler(ctx));
    if (!result.success) {
      throw new Error(
        `The response of ${def.method.toUpperCase()} ${def.path} doesn't match its schema:\n${z.prettifyError(result.error)}`,
      );
    }
    res.status(status).json(result.data);
  };

  router[def.method](
    def.path,
    ...(def.middleware ?? []),
    ...(def.auth ? [authenticate(def.auth)] : []),
    handle,
  );
}

function parseInput(schema: z.ZodType | undefined, value: unknown): unknown {
  if (!schema) return undefined;
  const result = schema.safeParse(value);
  if (result.success) return result.data;

  const issues: FieldIssue[] = result.error.issues.map((issue) => ({
    path: issue.path.join("."),
    message: issue.message,
  }));
  throw new AppError(400, "VALIDATION_FAILED", "Please check the highlighted fields", issues);
}

function registerInSpec(
  def: {
    method: Method;
    path: string;
    summary: string;
    tags: string[];
    auth?: AuthKind | undefined;
    params?: z.ZodObject | undefined;
    query?: z.ZodObject | undefined;
    body?: z.ZodType | undefined;
    response: z.ZodType;
  },
  status: number,
): void {
  registry.registerPath({
    method: def.method,
    path: def.path.replace(/:(\w+)/g, "{$1}"),
    summary: def.summary,
    tags: def.tags,
    ...(def.auth && { security: [{ bearerAuth: [] }] }),
    request: {
      ...(def.params && { params: def.params }),
      ...(def.query && { query: def.query }),
      ...(def.body && { body: { content: { "application/json": { schema: def.body } } } }),
    },
    responses: {
      [status]: {
        description: "Success",
        content: { "application/json": { schema: def.response } },
      },
      default: {
        description: "Error",
        content: { "application/json": { schema: ApiError } },
      },
    },
  });
}
