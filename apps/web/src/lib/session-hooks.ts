import { useSyncExternalStore } from "react";
import type { Session, SessionStatus } from "./session.ts";

/** Re-renders when the login starts or ends. */
export function useSessionStatus(session: Session): SessionStatus {
  return useSyncExternalStore(session.subscribe, session.getStatus, session.getStatus);
}
