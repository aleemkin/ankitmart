import type { AccessToken } from "#shared";
import { env } from "./env.ts";

/** "unreachable": there may be a login, but the API couldn't be reached to restore it. */
export type SessionStatus = "checking" | "in" | "out" | "unreachable";

/**
 * One login in this browser: the customer's or the admin's. The access token lives only in
 * memory. The refresh token is an httpOnly cookie that JavaScript can't read; the browser sends
 * it to the API by itself. A note in localStorage says a login may exist, so the site doesn't
 * ask the API on every visit by someone who never logged in.
 */
export class Session {
  #token: string | null = null;
  #status: SessionStatus;
  #refreshing: Promise<string | null> | null = null;
  readonly #listeners = new Set<() => void>();
  readonly #refreshPath: string;
  readonly #hintKey: string;

  constructor(refreshPath: string, hintKey: string) {
    this.#refreshPath = refreshPath;
    this.#hintKey = hintKey;
    this.#status = readHint(hintKey) ? "checking" : "out";
  }

  get token(): string | null {
    return this.#token;
  }

  get status(): SessionStatus {
    return this.#status;
  }

  subscribe = (listener: () => void): (() => void) => {
    this.#listeners.add(listener);
    return () => this.#listeners.delete(listener);
  };

  getStatus = (): SessionStatus => this.#status;

  /** Called after a successful login. */
  signIn(access: AccessToken): void {
    this.#token = access.accessToken;
    writeHint(this.#hintKey, true);
    this.#setStatus("in");
  }

  /** Forgets the login in this browser (the cookie is cleared by the logout request). */
  clear(): void {
    this.#token = null;
    writeHint(this.#hintKey, false);
    this.#setStatus("out");
  }

  /** Restores the login from the cookie, if there may be one that isn't restored yet. */
  async restore(): Promise<void> {
    if (this.#status === "checking" || this.#status === "unreachable") await this.refresh();
  }

  /**
   * Gets a new access token with the refresh cookie. Requests that fail with 401 at the same
   * moment share one refresh. Returns null when the customer is no longer logged in (the status
   * is then "out") or when the API can't be reached.
   */
  refresh(): Promise<string | null> {
    this.#refreshing ??= this.#doRefresh().finally(() => {
      this.#refreshing = null;
    });
    return this.#refreshing;
  }

  async #doRefresh(): Promise<string | null> {
    // Trying again after a failure shows the spinner again.
    if (this.#status === "unreachable") this.#setStatus("checking");
    let response: Response;
    try {
      response = await fetch(new URL(this.#refreshPath, env.apiUrl), {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ client: "web" }),
      });
    } catch {
      // Offline: keep the login note, so it can be tried again.
      if (this.#status === "checking") this.#setStatus("unreachable");
      return null;
    }
    if (response.status === 401 || response.status === 403) {
      this.clear();
      return null;
    }
    if (!response.ok) {
      // The API is down or busy, which says nothing about the login: keep it, as when offline.
      if (this.#status === "checking") this.#setStatus("unreachable");
      return null;
    }
    const access = (await response.json()) as AccessToken;
    this.#token = access.accessToken;
    this.#setStatus("in");
    return access.accessToken;
  }

  #setStatus(status: SessionStatus): void {
    if (this.#status === status) return;
    this.#status = status;
    for (const listener of this.#listeners) listener();
  }
}

function readHint(key: string): boolean {
  try {
    return localStorage.getItem(key) === "1";
  } catch {
    return false;
  }
}

function writeHint(key: string, on: boolean): void {
  try {
    if (on) localStorage.setItem(key, "1");
    else localStorage.removeItem(key);
  } catch {
    // Private mode without storage: the login lasts until the tab is closed.
  }
}

export const customerSession = new Session("/auth/refresh", "am_logged_in");
export const adminSession = new Session("/admin/auth/refresh", "am_admin_logged_in");
