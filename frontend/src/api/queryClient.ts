import { MutationCache, QueryCache, QueryClient } from "@tanstack/react-query";
import { showToast } from "../components/toastStore";

/** Any failed request shows its plain-English message in a toast. */
export function makeQueryClient(): QueryClient {
  return new QueryClient({
    queryCache: new QueryCache({ onError: (error) => showToast(error.message) }),
    mutationCache: new MutationCache({ onError: (error) => showToast(error.message) }),
    defaultOptions: { queries: { retry: false, refetchOnWindowFocus: false, staleTime: 0 }, mutations: { retry: false } },
  });
}
