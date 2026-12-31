import type { ContactImpact, DealImpact, OrganizationImpact } from "../api/types";
import { plural } from "./format";

function list(parts: string[]): string {
  if (parts.length <= 1) return parts.join("");
  return `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}`;
}

export function organizationImpact(i: OrganizationImpact): string {
  return list([plural(i.contacts, "contact"), plural(i.deals, "deal"), plural(i.activities, "activity", "activities")]);
}

export function describeOrganizationDelete(i: OrganizationImpact): string {
  return `This also deletes ${organizationImpact(i)}. This cannot be undone.`;
}

export function describeContactDelete(i: ContactImpact): string {
  const parts = [`This also deletes ${plural(i.activities, "activity", "activities")}.`];
  parts.push(
    i.deals > 0
      ? `${plural(i.deals, "deal")} will stay, with no main contact.`
      : "No deals have this person as their main contact.",
  );
  return `${parts.join(" ")} This cannot be undone.`;
}

export function describeDealDelete(i: DealImpact): string {
  return `This also deletes ${plural(i.activities, "activity", "activities")}. This cannot be undone.`;
}
