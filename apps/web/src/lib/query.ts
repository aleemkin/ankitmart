import {
  keepPreviousData,
  MutationCache,
  QueryClient,
  type QueryKey,
  useInfiniteQuery,
} from "@tanstack/react-query";
import { toast } from "sonner";
import { type ApiProblem, problemOf } from "./api.ts";
import { customerSession } from "./session.ts";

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

/** What only the customer may see, by the first part of its key (features/shop/queries.ts). */
const PRIVATE = ["me", "addresses", "orders", "order-by-key", "deletion"];

// However a login ends, also in another tab: the next person at this browser must not see it.
customerSession.subscribe(() => {
  if (customerSession.status !== "out") return;
  queryClient.removeQueries({ predicate: (query) => PRIVATE.includes(String(query.queryKey[0])) });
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
  options: {
    enabled?: boolean;
    /** Or a function of the items loaded so far. */
    refetchInterval?: number | ((items: T[]) => number | false);
    refetchOnWindowFocus?: "always";
    refetchOnMount?: "always";
  } = {},
) {
  const { refetchInterval: every = false, ...others } = options;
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
    refetchInterval: ({ state }) =>
      typeof every === "function"
        ? every(state.data?.pages.flatMap((page) => page.items) ?? [])
        : every,
    ...others,
  });
}
