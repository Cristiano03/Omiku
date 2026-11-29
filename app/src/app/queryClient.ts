import { QueryClient } from "@tanstack/react-query";

// Server data cache (TanStack Query). Services already retry network errors, so queries don't retry again.
export const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, refetchOnWindowFocus: false } } });
