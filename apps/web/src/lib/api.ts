import ky, { isHTTPError, isNetworkError, isTimeoutError, type KyInstance } from "ky";
import type { ErrorCode, FieldIssue } from "#shared";
import { env } from "./env.ts";
import { adminSession, customerSession, type Session } from "./session.ts";

/** An error from the API, with a message that can be shown to the customer as is. */
export class ApiProblem extends Error {
  readonly status: number;
  readonly code: ErrorCode | "NETWORK";
  readonly issues: FieldIssue[];

  constructor(
    status: number,
    code: ErrorCode | "NETWORK",
    message: string,
    issues: FieldIssue[] = [],
  ) {
    super(message);
    this.name = "ApiProblem";
    this.status = status;
    this.code = code;
    this.issues = issues;
  }
}

export const OFFLINE = "Can't reach AnkitMart. Check your internet, or try again in a few minutes.";
const FAILED = "Something went wrong. Please try again.";

/** Turns anything a request can throw into an ApiProblem. */
export function problemOf(error: unknown): ApiProblem {
  if (error instanceof ApiProblem) return error;
  if (isHTTPError(error)) {
    const body = error.data as
      | { error?: { code?: ErrorCode; message?: string; issues?: FieldIssue[] } }
      | undefined;
    return new ApiProblem(
      error.response.status,
      body?.error?.code ?? "INTERNAL",
      body?.error?.message ?? FAILED,
      body?.error?.issues ?? [],
    );
  }
  if (isNetworkError(error) || isTimeoutError(error)) return new ApiProblem(0, "NETWORK", OFFLINE);
  return new ApiProblem(0, "INTERNAL", FAILED);
}

/**
 * The HTTP client for one login. Sends the access token, and when it has expired (401),
 * refreshes it once with the cookie and sends the request again.
 */
export function createHttp(session: Session): KyInstance {
  return ky.create({
    baseUrl: env.apiUrl,
    credentials: "include",
    timeout: 20_000,
    // Only reads are retried, after network errors and server errors.
    retry: { limit: 2, methods: ["get"] },
    hooks: {
      beforeRequest: [
        ({ request }) => {
          const token = session.token;
          if (token) request.headers.set("Authorization", `Bearer ${token}`);
        },
      ],
      afterResponse: [
        async ({ request, response }) => {
          if (response.status !== 401 || !request.headers.has("Authorization")) return;
          const token = await session.refresh();
          if (!token) {
            // The login couldn't be checked, so "please log in again" would be wrong.
            if (session.status !== "out") throw new ApiProblem(0, "NETWORK", OFFLINE);
            return; // logged out: the 401 goes to the caller
          }
          const again = new Request(request);
          again.headers.set("Authorization", `Bearer ${token}`);
          return fetch(again);
        },
      ],
    },
  });
}

type Query = Record<string, string | number | boolean | undefined | null>;

/** Typed JSON calls on top of an HTTP client. Every error becomes an ApiProblem. */
export function createApi(http: KyInstance) {
  const call = async <T>(run: () => Promise<unknown>): Promise<T> => {
    try {
      return (await run()) as T;
    } catch (error) {
      throw problemOf(error);
    }
  };
  const searchParams = (query?: Query) => {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(query ?? {})) {
      if (value !== undefined && value !== null && value !== "") params.set(key, String(value));
    }
    return params;
  };

  return {
    get: <T>(path: string, query?: Query) =>
      call<T>(() => http.get(path, { searchParams: searchParams(query) }).json()),
    post: <T>(path: string, json?: unknown) =>
      call<T>(() => http.post(path, { json: json ?? {} }).json()),
    put: <T>(path: string, json: unknown) => call<T>(() => http.put(path, { json }).json()),
    patch: <T>(path: string, json: unknown) => call<T>(() => http.patch(path, { json }).json()),
    delete: <T>(path: string) => call<T>(() => http.delete(path).json()),
    /** multipart/form-data, for images. */
    upload: <T>(path: string, form: FormData, query?: Query) =>
      call<T>(() =>
        http
          // A photo of several MB can take a while on a phone's connection.
          .post(path, { body: form, searchParams: searchParams(query), timeout: 120_000 })
          .json(),
      ),
  };
}

/** Calls made by the shop, as the logged-in customer (or anonymously). */
export const api = createApi(createHttp(customerSession));
/** Calls made by the admin panel. */
export const adminApi = createApi(createHttp(adminSession));
