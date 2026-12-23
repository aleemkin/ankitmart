import {
  keepPreviousData,
  MutationCache,
  QueryClient,
  type QueryKey,
  useInfiniteQuery,
} from "@tanstack/react-query";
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
    // By default a request made offline waits, silently, and is sent when the signal returns:
    // an order or a deletion could go out after the person gave up. "always" makes it fail.
    queries: {
      networkMode: "always",
      refetchOnReconnect: true, // "always" would turn this off
      staleTime: 30_000,
      // Errors the customer can't fix by retrying (such as 404) are shown at once.
      retry: (count, error) => count < 2 && (error.status === 0 || error.status >= 500),
    },
    mutations: { networkMode: "always" },
  },
  mutationCache: new MutationCache({
    onError: (error, _vars, _ctx, mutation) => {
      if (!mutation.meta?.quiet) toast.error(problemOf(error).message);
    },
  }),
});

interface PageOf<T> {
  items: T[];
  page: number;
  hasMore: boolean;
  total: number;
}

/**
 * A list the API sends one page at a time. `data` holds every item loaded so far and the total,
 * and `<ShowMore>` loads the next page. While a filter changes, the old list stays on screen.
 */
export function usePagedQuery<T>(
  queryKey: QueryKey,
  load: (page: number) => Promise<PageOf<T>>,
  options: { enabled?: boolean; refetchInterval?: number; refetchOnWindowFocus?: "always" } = {},
) {
  return useInfiniteQuery({
    queryKey,
    queryFn: ({ pageParam }) => load(pageParam),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.hasMore ? last.page + 1 : undefined),
    select: ({ pages }) => ({
      items: pages.flatMap((page) => page.items),
      total: pages[0]?.total ?? 0,
    }),
    placeholderData: keepPreviousData,
    ...options,
  });
}
