import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { contact, mockApi, renderApp } from "../../test/utils";
import { contactsOfOrganization, DealForm, dealSchema } from "./DealForm";

const orgs = [
  { id: 1, name: "Acme", website: "", industry: "", notes: "", contact_count: 2, open_deal_count: 0 },
  { id: 2, name: "Zed", website: "", industry: "", notes: "", contact_count: 1, open_deal_count: 0 },
];
const contacts = [
  contact({ id: 10, name: "Ann at Acme", organization_id: 1 }),
  contact({ id: 11, name: "Bob at Acme", organization_id: 1 }),
  contact({ id: 12, name: "Cy at Zed", organization_id: 2 }),
];
const routes = { "GET /api/organizations": orgs, "GET /api/contacts": contacts };

describe("contact picker (concern 6)", () => {
  it("filters contacts by organization", () => {
    expect(contactsOfOrganization(contacts, 1).map((c) => c.name)).toEqual(["Ann at Acme", "Bob at Acme"]);
    expect(contactsOfOrganization(contacts, 2).map((c) => c.name)).toEqual(["Cy at Zed"]);
    expect(contactsOfOrganization(contacts, undefined)).toEqual([]);
  });

  it("offers only the chosen organization's contacts", async () => {
    mockApi(routes);
    renderApp(<DealForm onClose={() => {}} />);
    const org = await screen.findByLabelText("Organization");
    await screen.findByRole("option", { name: "Acme" });
    const picker = screen.getByLabelText("Main contact");
    expect(picker).toBeDisabled();
    await userEvent.selectOptions(org, "Acme");
    expect(within(picker).getAllByRole("option").map((o) => o.textContent)).toEqual(["No main contact", "Ann at Acme", "Bob at Acme"]);
    await userEvent.selectOptions(picker, "Bob at Acme");
    await userEvent.selectOptions(org, "Zed");
    expect(within(picker).getAllByRole("option").map((o) => o.textContent)).toEqual(["No main contact", "Cy at Zed"]);
    expect((picker as HTMLSelectElement).value).toBe("");
  });
});

describe("validation messages", () => {
  it("shows inline messages for an empty form", async () => {
    mockApi(routes);
    renderApp(<DealForm onClose={() => {}} />);
    await userEvent.click(await screen.findByRole("button", { name: "Save" }));
    expect(await screen.findByText("Name is required.")).toBeInTheDocument();
    expect(screen.getByText("Choose an organization.")).toBeInTheDocument();
    expect(screen.getByText("Enter the value as a whole number.")).toBeInTheDocument();
  });

  it("checks ranges in the schema", () => {
    const base = { name: "D", organization_id: 1, contact_id: null, stage: "New", value: 5, probability: 10, close_date: "2030-01-01" };
    expect(dealSchema.safeParse(base).success).toBe(true);
    const messages = (patch: object) => dealSchema.safeParse({ ...base, ...patch }).error?.issues.map((i) => i.message);
    expect(messages({ value: -1 })).toEqual(["Value must be 0 or more."]);
    expect(messages({ probability: 101 })).toEqual(["Probability must be 100 or less."]);
    expect(messages({ probability: -1 })).toEqual(["Probability must be 0 or more."]);
    expect(messages({ name: "  " })).toEqual(["Name is required."]);
    expect(messages({ close_date: "" })).toEqual(["Close date is required."]);
  });

  it("takes the stage's probability when the stage changes, and closes Won deals today", async () => {
    mockApi(routes);
    renderApp(<DealForm stage="Proposal" onClose={() => {}} />);
    const prob = (await screen.findByLabelText("Probability (%)")) as HTMLInputElement;
    expect(prob.value).toBe("50");
    await userEvent.selectOptions(screen.getByLabelText("Stage"), "Won");
    await waitFor(() => expect(prob.value).toBe("100"));
    const today = new Date();
    const iso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
    expect((screen.getByLabelText("Close date") as HTMLInputElement).value).toBe(iso);
  });

  it("sends the new deal in the chosen stage", async () => {
    const calls = mockApi({ ...routes, "POST /api/deals": () => ({ status: 201, json: {} }), "GET /api/deals": [] });
    renderApp(<DealForm stage="Negotiation" onClose={() => {}} />);
    await userEvent.type(await screen.findByLabelText("Name"), "Big one");
    await userEvent.selectOptions(screen.getByLabelText("Organization"), "Acme");
    await userEvent.type(screen.getByLabelText("Value (USD)"), "2500");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(calls.some((c) => c.method === "POST")).toBe(true));
    expect(calls.find((c) => c.method === "POST")!.body).toMatchObject({ name: "Big one", organization_id: 1, stage: "Negotiation", value: 2500, probability: 75, contact_id: null });
  });
});
