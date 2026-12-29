import type { AccessToken } from "#shared";
import { env } from "./env.ts";

/** "unreachable": there may be a login, but the API couldn't be reached to restore it. */
export type SessionStatus = "checking" | "in" | "out" | "unreachable";

/** What the note says for a moment on Log out. */
const LOGGED_OUT = "logged-out";

/**
 * One login in this browser: the customer's or the admin's. The access token lives only in
 * memory. The refresh token is an httpOnly cookie that JavaScript can't read; the browser sends
 * it to the API by itself. A note in localStorage says a login may exist, so the site doesn't
 * ask the API on every visit by someone who never logged in. The other tabs watch that note: they
 * share the cookie, so a logout or another person's login counts for them too.
 */
export class Session {
  #token: string | null = null;
  #status: SessionStatus;
  #refreshing: Promise<string | null> | null = null;
  /** Goes up when a login starts or ends, so that an answer for the one before isn't used. */
  #login = 0;
  #endedByItself = false;
  #loggedOut = false;
  readonly #listeners = new Set<() => void>();
  readonly #authPath: string;
  readonly #hintKey: string;
  /** The note that the API still has to be told about a logout. */
  readonly #logoutKey: string;

  constructor(authPath: string, hintKey: string) {
    this.#authPath = authPath;
    this.#hintKey = hintKey;
    this.#logoutKey = `${hintKey}_logout`;
    this.#status = hasNote(hintKey) ? "checking" : "out";
    window.addEventListener("storage", (event) => {
      // Without a key, everything was cleared.
      if (event.key === hintKey || event.key === null) this.#changedElsewhere(event.newValue);
    });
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

  /** True after a login that ended without Log out here, such as when it expired. */
  get endedByItself(): boolean {
    return this.#endedByItself;
  }

  /** True after Log out, here or in another tab: nothing of the customer's may stay then. */
  get loggedOut(): boolean {
    return this.#loggedOut;
  }

  /** Called after a successful login. Whoever was logged in before is logged out first. */
  signIn(access: AccessToken): void {
    this.#end(false);
    this.#token = access.accessToken;
    // Different for each login, so that the other tabs notice a new one.
    writeNote(this.#hintKey, String(Date.now()));
    writeNote(this.#logoutKey, null);
    this.#setStatus("in");
  }

  /** Forgets the login in this browser (the cookie is cleared by the logout request). */
  clear(): void {
    // Changed before it's removed, so that the other tabs see why.
    if (hasNote(this.#hintKey)) writeNote(this.#hintKey, LOGGED_OUT);
    writeNote(this.#hintKey, null);
    this.#end(false, true);
  }

  /** Ends the login at the API. If that fails, it's tried again on the next visit. */
  async endOnServer(): Promise<void> {
    const done = await this.#post("logout").then(
      (response) => response.ok,
      () => false,
    );
    writeNote(this.#logoutKey, done ? null : "1");
  }

  /** Restores the login from the cookie, if there may be one that isn't restored yet. */
  async restore(): Promise<void> {
    if (this.#status === "checking" || this.#status === "unreachable") await this.refresh();
    else if (this.#status === "out" && hasNote(this.#logoutKey)) await this.endOnServer();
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

  /** Another tab logged out (no note any more) or logged in, perhaps as somebody else. */
  #changedElsewhere(note: string | null): void {
    this.#end(true, note === LOGGED_OUT);
    if (note === null || note === LOGGED_OUT) return;
    this.#setStatus("checking");
    this.#refreshing = null; // one on its way is for the login before
    void this.refresh();
  }

  #end(byItself: boolean, loggedOut = false): void {
    // Being told twice doesn't turn a Log out into a login that ended by itself.
    if (this.#status !== "out" || !byItself) {
      this.#endedByItself = byItself;
      this.#loggedOut = loggedOut;
    }
    this.#login++;
    this.#token = null;
    this.#setStatus("out");
  }

  #post(action: "refresh" | "logout"): Promise<Response> {
    return fetch(new URL(`${this.#authPath}/${action}`, env.apiUrl), {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ client: "web" }),
      signal: AbortSignal.timeout(20_000),
    });
  }

  async #doRefresh(): Promise<string | null> {
    const login = this.#login;
    // Trying again after a failure shows the spinner again.
    if (this.#status === "unreachable") this.#setStatus("checking");
    let response: Response;
    try {
      response = await this.#post("refresh");
    } catch {
      if (login !== this.#login) return this.#token;
      // Offline: keep the login note, so it can be tried again.
      if (this.#status === "checking") this.#setStatus("unreachable");
      return null;
    }
    const access = response.ok ? ((await response.json()) as AccessToken) : null;
    if (login !== this.#login) return this.#token;
    if (response.status === 401 || response.status === 403) {
      writeNote(this.#hintKey, null);
      this.#end(true);
      return null;
    }
    if (!access) {
      // The API is down or busy, which says nothing about the login: keep it, as when offline.
      if (this.#status === "checking") this.#setStatus("unreachable");
      return null;
    }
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

function hasNote(key: string): boolean {
  try {
    return localStorage.getItem(key) !== null;
  } catch {
    return false;
  }
}

function writeNote(key: string, value: string | null): void {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    // Private mode without storage: the login lasts until the tab is closed.
  }
}

export const customerSession = new Session("/auth", "am_logged_in");
export const adminSession = new Session("/admin/auth", "am_admin_logged_in");
