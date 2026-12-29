import { useSyncExternalStore } from "react";

/**
 * A value kept in localStorage that components can watch. Changes made in another tab show up
 * here too. A broken or old stored value falls back to the default instead of crashing the page.
 */
export function storedValue<T>(key: string, fallback: T, isValid: (value: unknown) => value is T) {
  const listeners = new Set<() => void>();
  let cached: T | undefined;

  const read = (): T => {
    if (cached !== undefined) return cached;
    try {
      const raw = localStorage.getItem(key);
      const parsed: unknown = raw === null ? fallback : JSON.parse(raw);
      cached = isValid(parsed) ? parsed : fallback;
    } catch {
      cached = fallback;
    }
    return cached;
  };

  const notify = () => {
    for (const listener of listeners) listener();
  };

  const set = (next: T | ((current: T) => T)) => {
    const value = typeof next === "function" ? (next as (current: T) => T)(read()) : next;
    cached = value;
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Storage full or blocked: keep the value for this visit only.
    }
    notify();
  };

  // Always listening, also while no component watches the value: `get` must not give an old copy.
  window.addEventListener("storage", (event) => {
    if (event.key !== key && event.key !== null) return; // null: everything was cleared
    cached = undefined;
    notify();
  });

  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  };

  const use = () => useSyncExternalStore(subscribe, read, () => fallback);

  return { get: read, set, use };
}
