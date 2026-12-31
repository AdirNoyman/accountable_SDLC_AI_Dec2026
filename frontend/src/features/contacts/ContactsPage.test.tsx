import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { contact, mockApi, renderApp } from "../../test/utils";
import { ContactsPage } from "./ContactsPage";

const contacts = [
  contact({ id: 1, name: "Ann Lead", status: "lead", organization_name: "Acme", email: "ann@acme.example", job_title: "CEO" }),
  contact({ id: 2, name: "Bob Customer", status: "customer", organization_name: "Acme" }),
  contact({ id: 3, name: "Cy Lead", status: "lead", organization_name: "Zed" }),
  contact({ id: 4, name: "Di Qualified", status: "qualified", organization_name: "Zed" }),
];
const names = () => screen.getAllByRole("link", { name: /^(Ann|Bob|Cy|Di) / }).map((a) => a.textContent);

describe("ContactsPage", () => {
  it("shows the R-15 columns and links the name to the record page", async () => {
    mockApi({ "GET /api/contacts": contacts });
    renderApp(<ContactsPage />);
    await screen.findByText("Ann Lead");
    const headers = screen.getAllByRole("columnheader").map((h) => h.textContent?.trim());
    expect(headers.slice(0, 6)).toEqual(["Name", "Organization", "Job title", "Email", "Phone", "Status"]);
    expect(screen.getByRole("link", { name: "Ann Lead" })).toHaveAttribute("href", "/contacts/1");
  });

  it("filters by status and combines the filter with search", async () => {
    mockApi({ "GET /api/contacts": contacts });
    renderApp(<ContactsPage />);
    await screen.findByText("Ann Lead");
    expect(names()).toHaveLength(4);
    const filter = screen.getByRole("group", { name: "Filter by status" });
    await userEvent.click(within(filter).getByRole("button", { name: "Lead" }));
    expect(names()).toEqual(["Ann Lead", "Cy Lead"]);
    await userEvent.type(screen.getByLabelText("Search contacts"), "zed");
    expect(names()).toEqual(["Cy Lead"]);
    await userEvent.click(within(filter).getByRole("button", { name: "All" }));
    expect(names()).toEqual(["Cy Lead", "Di Qualified"]);
  });

  it("shows skeletons while loading", async () => {
    mockApi({ "GET /api/contacts": contacts });
    renderApp(<ContactsPage />);
    expect(screen.getAllByTestId("skeleton").length).toBeGreaterThan(0);
    await screen.findByText("Ann Lead");
    expect(screen.queryByTestId("skeleton")).toBeNull();
  });

  it("shows one sentence and an action when there are no contacts", async () => {
    mockApi({ "GET /api/contacts": [] });
    renderApp(<ContactsPage />);
    expect(await screen.findByText("No contacts yet. Add the first one.")).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Add contact" }).length).toBeGreaterThan(0);
  });

  it("shows the server's message in a toast when loading fails", async () => {
    mockApi({ "GET /api/contacts": () => ({ status: 500, json: { detail: "The database is locked." } }) });
    renderApp(<ContactsPage />);
    expect(await screen.findByText("The database is locked.")).toBeInTheDocument();
  });

  it("does not keep the skeleton forever when empty after a filter", async () => {
    mockApi({ "GET /api/contacts": [contacts[0]] });
    renderApp(<ContactsPage />);
    await screen.findByText("Ann Lead");
    await userEvent.click(screen.getByRole("button", { name: "Customer" }));
    await waitFor(() => expect(screen.getByText("No customer contacts.")).toBeInTheDocument());
  });
});
