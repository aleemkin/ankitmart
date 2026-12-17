import type { Request, RequestHandler, Response, Router } from "express";
import { Types } from "mongoose";
import multer from "multer";
import { z } from "zod";
import { ApiError, type FieldIssue, Id } from "#shared";
import { type AdminAuth, type AuthKind, authenticate, type UserAuth } from "../middleware/auth.ts";
import { AppError } from "./errors.ts";
import { registry } from "./openapi.ts";

/** An id in the URL, as an ObjectId ready for the database. */
export const IdParam = Id.transform((id) => new Types.ObjectId(id));
/** The params of a route such as `/orders/:id`. */
export const ById = z.object({ id: IdParam });

type Method = "get" | "post" | "put" | "patch" | "delete";
type Input<S> = S extends z.ZodType ? z.output<S> : undefined;
type AuthOf<A> = A extends "user" ? UserAuth : A extends "admin" ? AdminAuth : undefined;

interface RouteContext<P, Q, B, A> {
  params: P;
  query: Q;
  body: B;
  /** Who is logged in. Set when the route has `auth`. */
  auth: AuthOf<A>;
  /** The uploaded image. Set when the route has `upload`. */
  file: Buffer | undefined;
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
  /** Express-style path, such as `/orders/:id`. */
  path: string;
  summary: string;
  tags: string[];
  /** Who must be logged in to call this route. */
  auth?: A;
  params?: P;
  query?: Q;
  /** The JSON body. */
  body?: B;
  /** Takes one image instead of a JSON body, as multipart/form-data in this form field. */
  upload?: string;
  /** The exact JSON the client receives. Fields not in this schema are dropped. */
  response: R;
  status?: 200 | 201;
  /** Runs before the login check, such as a rate limit. */
  middleware?: RequestHandler[];
  /** Returns the response body; TypeScript checks it against `response`. */
  handler: (ctx: RouteContext<Input<P>, Input<Q>, Input<B>, A>) => Promise<T> | T;
}

const IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_UPLOAD_MB = 10;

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
    if (def.upload && !req.file) {
      const message = "Please choose an image";
      throw new AppError(400, "VALIDATION_FAILED", message, [{ path: def.upload, message }]);
    }

    const ctx = {
      params: def.params && parseInput(def.params, req.params),
      query: def.query && parseInput(def.query, req.query),
      body: def.body && parseInput(def.body, req.body ?? {}),
      auth: res.locals.auth,
      file: req.file?.buffer,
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
    ...(def.upload ? [imageUpload(def.upload)] : []),
    handle,
  );
}

function imageUpload(field: string): RequestHandler {
  return multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: MAX_UPLOAD_MB * 1024 * 1024, files: 1, fields: 0 },
    fileFilter: (_req, file, accept) => {
      if (IMAGE_TYPES.has(file.mimetype)) return accept(null, true);
      const message = "Please choose a JPEG, PNG or WebP image";
      accept(new AppError(400, "VALIDATION_FAILED", message, [{ path: field, message }]));
    },
  }).single(field);
}

function parseInput<S extends z.ZodType>(schema: S, value: unknown): z.output<S> {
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
    upload?: string | undefined;
    response: z.ZodType;
  },
  status: number,
): void {
  let body: { content: Record<string, { schema: z.ZodType }> } | undefined;
  if (def.upload) {
    const form = z.object({ [def.upload]: z.string().meta({ format: "binary" }) });
    body = { content: { "multipart/form-data": { schema: form } } };
  } else if (def.body) {
    body = { content: { "application/json": { schema: def.body } } };
  }

  registry.registerPath({
    method: def.method,
    path: def.path.replace(/:(\w+)/g, "{$1}"),
    summary: def.summary,
    tags: def.tags,
    ...(def.auth && { security: [{ bearerAuth: [] }] }),
    request: {
      ...(def.params && { params: def.params }),
      ...(def.query && { query: def.query }),
      ...(body && { body }),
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
