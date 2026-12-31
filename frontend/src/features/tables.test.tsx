import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { contact, deal, mockApi, renderApp } from "../test/utils";
import { DealsPage } from "./deals/DealsPage";
import { OrganizationsPage } from "./organizations/OrganizationsPage";

describe("table column sets (R-15)", () => {
  it("Organizations", async () => {
    mockApi({
      "GET /api/organizations": [{ id: 1, name: "Acme", website: "acme.example", industry: "Retail", notes: "", contact_count: 3, open_deal_count: 2 }],
    });
    renderApp(<OrganizationsPage />);
    await screen.findByText("Acme");
    expect(screen.getAllByRole("columnheader").map((h) => h.textContent?.trim()).slice(0, 5)).toEqual(["Name", "Industry", "Website", "Contacts", "Open deals"]);
    expect(screen.getByRole("link", { name: "Acme" })).toHaveAttribute("href", "/organizations/1");
  });

  it("Deals, with late deals marked", async () => {
    mockApi({
      "GET /api/deals": [
        deal({ id: 1, name: "On time", close_date: "2030-02-01" }),
        deal({ id: 2, name: "Overdue", close_date: "2020-02-01", late: true }),
      ],
    });
    renderApp(<DealsPage />);
    await screen.findByText("On time");
    expect(screen.getAllByRole("columnheader").map((h) => h.textContent?.trim()).slice(0, 7)).toEqual([
      "Name",
      "Organization",
      "Contact",
      "Stage",
      "Value",
      "Probability",
      "Close date",
    ]);
    expect(screen.getByRole("link", { name: "On time" })).toHaveAttribute("href", "/deals/1");
    expect(screen.getAllByText("Late")).toHaveLength(1);
    expect(screen.getAllByText("USD 1,000").length).toBe(2);
  });

  it("keeps the contact helper imports alive", () => {
    expect(contact().status).toBe("lead");
  });
});
