import { QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react";
import type { ReactElement } from "react";
import { MemoryRouter } from "react-router-dom";
import { vi } from "vitest";
import type { Contact, Deal } from "../api/types";
import { makeQueryClient } from "../api/queryClient";
import { ToastHost } from "../components/Toast";
import { clearToasts } from "../components/toastStore";

type Handler = (body: any) => { status?: number; json?: unknown };

/** Replace fetch with a route table: keys look like "GET /api/deals". Returns the call log. */
export function mockApi(routes: Record<string, Handler | unknown>) {
  clearToasts();
  const calls: { method: string; path: string; body: any }[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      const method = init?.method ?? "GET";
      const path = String(url);
      const body = init?.body ? JSON.parse(String(init.body)) : undefined;
      calls.push({ method, path, body });
      const route = routes[`${method} ${path}`];
      if (route === undefined) return new Response(JSON.stringify({ detail: `No mock for ${method} ${path}` }), { status: 500 });
      const out = typeof route === "function" ? (route as Handler)(body) : { json: route };
      return new Response(out.json === undefined ? null : JSON.stringify(out.json), { status: out.status ?? 200 });
    }),
  );
  return calls;
}

export function renderApp(ui: ReactElement, { route = "/" } = {}) {
  const client = makeQueryClient();
  const result = render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[route]}>
        {ui}
        <ToastHost />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  return { client, ...result };
}

let seq = 1;
export function deal(over: Partial<Deal> = {}): Deal {
  const id = over.id ?? seq++;
  return {
    id,
    name: `Deal ${id}`,
    organization_id: 1,
    organization_name: "Acme",
    contact_id: null,
    contact_name: null,
    stage: "New",
    value: 1000,
    probability: 10,
    close_date: "2030-01-01",
    position: 0,
    late: false,
    ...over,
  };
}

export function contact(over: Partial<Contact> = {}): Contact {
  const id = over.id ?? seq++;
  return {
    id,
    name: `Contact ${id}`,
    email: "",
    phone: "",
    job_title: "",
    organization_id: 1,
    organization_name: "Acme",
    status: "lead",
    ...over,
  };
}
