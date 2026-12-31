import { QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { makeQueryClient } from "./queryClient";
import { keys, useMoveDeal } from "./hooks";
import type { Deal } from "./types";
import { deal, mockApi } from "../test/utils";

function setup(moveResponse: { status?: number; json?: unknown }, gate?: Promise<void>) {
  const deals = [deal({ id: 1, name: "a", position: 0 }), deal({ id: 2, name: "b", position: 1 })];
  mockApi({
    "GET /api/deals": deals,
    "POST /api/deals/1/move": () => moveResponse,
  });
  if (gate) {
    const original = globalThis.fetch;
    globalThis.fetch = (async (url: string, init?: RequestInit) => {
      if (String(url).endsWith("/move")) await gate;
      return original(url, init);
    }) as typeof fetch;
  }
  const client = makeQueryClient();
  client.setQueryData(keys.deals, deals);
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  return { client, ...renderHook(() => useMoveDeal(), { wrapper }) };
}

const cached = (client: ReturnType<typeof makeQueryClient>) => client.getQueryData<Deal[]>(keys.deals)!;

describe("optimistic move", () => {
  it("updates the cache before the server answers", async () => {
    let release!: () => void;
    const gate = new Promise<void>((r) => (release = r));
    const { client, result } = setup({ json: [] }, gate);
    act(() => result.current.mutate({ id: 1, stage: "Qualified", index: 0 }));
    await waitFor(() => expect(cached(client).find((d) => d.id === 1)!.stage).toBe("Qualified"));
    expect(cached(client).find((d) => d.id === 1)!.probability).toBe(25);
    expect(result.current.isPending).toBe(true);
    release();
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
  });

  it("rolls back when the server rejects the move", async () => {
    const { client, result } = setup({ status: 422, json: { detail: "That move is not allowed." } });
    act(() => result.current.mutate({ id: 1, stage: "Qualified", index: 0 }));
    await waitFor(() => expect(result.current.isError).toBe(true));
    // after the failed move and the refetch, the board shows the server's order again
    await waitFor(() => expect(cached(client).find((d) => d.id === 1)!.stage).toBe("New"));
    expect(cached(client).map((d) => d.position)).toEqual([0, 1]);
  });
});
