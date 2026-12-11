import { MutationCache, QueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { type ApiProblem, problemOf } from "./api.ts";

declare module "@tanstack/react-query" {
  interface Register {
    defaultError: ApiProblem;
    /** Set `meta: { quiet: true }` on a mutation that shows its own error. */
    mutationMeta: { quiet?: boolean };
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
  mutationCache: new MutationCache({
    onError: (error, _vars, _ctx, mutation) => {
      if (!mutation.meta?.quiet) toast.error(problemOf(error).message);
    },
  }),
});
