import { QueryClient } from '@tanstack/react-query';

/**
 * The one cache for what is read from the server with useQuery: what is
 * asked for, whether it is coming, what went wrong — kept here instead of in
 * a store of its own for each list. A query is fetched again only while a
 * page that shows it is open (refetchInterval stops when nothing reads it).
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: { refetchOnWindowFocus: false, retry: 1 },
  },
});
