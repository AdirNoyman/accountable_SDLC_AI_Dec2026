import { keepPreviousData, useMutation, useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import { moveDeal } from "../lib/board";
import { api } from "./client";
import type {
  Activity,
  ActivityType,
  Contact,
  ContactDetail,
  ContactImpact,
  ContactStatus,
  Dashboard,
  Deal,
  DealImpact,
  Organization,
  OrganizationDetail,
  OrganizationImpact,
  Stage,
} from "./types";

export const keys = {
  organizations: ["organizations"] as const,
  organization: (id: number) => ["organizations", id] as const,
  contacts: ["contacts"] as const,
  contact: (id: number) => ["contacts", id] as const,
  deals: ["deals"] as const,
  deal: (id: number) => ["deals", id] as const,
  activities: (filter: object) => ["activities", filter] as const,
  dashboard: ["dashboard"] as const,
};

// --- reads ------------------------------------------------------------------

export const useOrganizations = () => useQuery({ queryKey: keys.organizations, queryFn: () => api<Organization[]>("/organizations") });
// A record that was just deleted must not be asked for again while its page is still on screen.
const justDeleted = new Set<string>();
const wasDeleted = (kind: string, id: number) => justDeleted.has(`${kind}:${id}`);

export const useOrganization = (id: number) =>
  useQuery({ queryKey: keys.organization(id), queryFn: () => api<OrganizationDetail>(`/organizations/${id}`), enabled: !wasDeleted("organizations", id) });
export const useContacts = () => useQuery({ queryKey: keys.contacts, queryFn: () => api<Contact[]>("/contacts") });
export const useContact = (id: number) =>
  useQuery({ queryKey: keys.contact(id), queryFn: () => api<ContactDetail>(`/contacts/${id}`), enabled: !wasDeleted("contacts", id) });
export const useDeals = () => useQuery({ queryKey: keys.deals, queryFn: () => api<Deal[]>("/deals") });
export const useDeal = (id: number) =>
  useQuery({ queryKey: keys.deal(id), queryFn: () => api<Deal>(`/deals/${id}`), enabled: !wasDeleted("deals", id) });
export const useDashboard = () =>
  useQuery({ queryKey: keys.dashboard, queryFn: () => api<Dashboard>("/dashboard"), placeholderData: keepPreviousData });

export const useActivities = (filter: { contact_id?: number; deal_id?: number }) =>
  useQuery({
    queryKey: keys.activities(filter),
    queryFn: () => api<Activity[]>(`/activities?${new URLSearchParams(Object.entries(filter).map(([k, v]) => [k, String(v)]))}`),
  });

/** One activity query per deal, for a contact's merged timeline. */
export const useDealActivities = (dealIds: number[]) =>
  useQueries({
    queries: dealIds.map((id) => ({
      queryKey: keys.activities({ deal_id: id }),
      queryFn: () => api<Activity[]>(`/activities?deal_id=${id}`),
    })),
  });

export const useImpact = <T extends OrganizationImpact | ContactImpact | DealImpact>(
  kind: "organizations" | "contacts" | "deals",
  id: number | null,
) =>
  useQuery({
    queryKey: ["impact", kind, id],
    queryFn: () => api<T>(`/${kind}/${id}/delete-impact`),
    enabled: id !== null,
    gcTime: 0,
  });

// --- writes -----------------------------------------------------------------
// Every write refreshes all queries: the data is small, and it keeps lists, pages and the dashboard in step.

function useWrite<TVars, TResult = unknown>(fn: (vars: TVars) => Promise<TResult>, onSuccess?: (vars: TVars) => void) {
  const qc = useQueryClient();
  return useMutation({ mutationFn: fn, onSuccess: (_data, vars) => onSuccess?.(vars), onSettled: () => qc.invalidateQueries() });
}

export interface OrganizationInput { name: string; website: string; industry: string; notes: string }
export interface ContactInput { name: string; email: string; phone: string; job_title: string; organization_id: number; status: ContactStatus }
export interface DealInput {
  name: string;
  organization_id: number;
  contact_id: number | null;
  stage: Stage;
  value: number;
  probability: number;
  close_date: string;
}
export interface ActivityInput {
  type: Exclude<ActivityType, "stage_change">;
  description: string;
  occurred_at: string;
  follow_up_date: string | null;
  contact_id?: number;
  deal_id?: number;
}

export const useSaveOrganization = () =>
  useWrite(({ id, data }: { id?: number; data: OrganizationInput }) =>
    api<Organization>(id ? `/organizations/${id}` : "/organizations", { method: id ? "PATCH" : "POST", body: data }),
  );
export const useSaveContact = () =>
  useWrite(({ id, data }: { id?: number; data: ContactInput }) =>
    api<Contact>(id ? `/contacts/${id}` : "/contacts", { method: id ? "PATCH" : "POST", body: data }),
  );
export const useSaveDeal = () =>
  useWrite(({ id, data }: { id?: number; data: DealInput }) =>
    api<Deal>(id ? `/deals/${id}` : "/deals", { method: id ? "PATCH" : "POST", body: data }),
  );
export function useDelete() {
  const qc = useQueryClient();
  return useWrite(
    ({ kind, id }: { kind: "organizations" | "contacts" | "deals"; id: number }) => api(`/${kind}/${id}`, { method: "DELETE" }),
    // The record is gone: drop its cached page and impact so the refresh below does not ask for it and get a 404.
    ({ kind, id }) => {
      justDeleted.add(`${kind}:${id}`);
      setTimeout(() => justDeleted.delete(`${kind}:${id}`), 2000); // ids can be reused later
      qc.removeQueries({ queryKey: [kind, id] });
      qc.removeQueries({ queryKey: ["impact", kind, id] });
    },
  );
}
export const useSaveActivity = () =>
  useWrite(({ id, data }: { id?: number; data: Partial<ActivityInput> & { follow_up_done?: boolean } }) =>
    api<Activity>(id ? `/activities/${id}` : "/activities", { method: id ? "PATCH" : "POST", body: data }),
  );
export const useDeleteActivity = () => useWrite((id: number) => api(`/activities/${id}`, { method: "DELETE" }));

/** Drag and drop: update the board at once, roll back and tell the user when the server says no. */
export function useMoveDeal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, stage, index }: { id: number; stage: Stage; index: number }) =>
      api<Deal[]>(`/deals/${id}/move`, { method: "POST", body: { stage, index } }),
    onMutate: async (vars) => {
      await qc.cancelQueries({ queryKey: keys.deals });
      const previous = qc.getQueryData<Deal[]>(keys.deals);
      if (previous) qc.setQueryData<Deal[]>(keys.deals, moveDeal(previous, vars.id, vars.stage, vars.index));
      return { previous };
    },
    // The failure toast comes from the query client's shared error handler.
    onError: (_error, _vars, context) => {
      if (context?.previous) qc.setQueryData(keys.deals, context.previous);
    },
    onSettled: () => qc.invalidateQueries(),
  });
}
