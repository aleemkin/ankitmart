import { QueryClient } from "@tanstack/react-query";
import type { ApiProblem } from "./api.ts";

declare module "@tanstack/react-query" {
  interface Register {
    defaultError: ApiProblem;
  }
}

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      // Errors the customer can't fix by retrying (such as 404) are shown at once.
      retry: (count, error) => count < 2 && (error.status === 0 || error.status >= 500),
    },
  },
});
