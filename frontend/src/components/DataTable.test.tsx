import type { ColumnDef } from "@tanstack/react-table";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { DataTable } from "./DataTable";

interface Row { name: string; city: string; amount: number }
const columns: ColumnDef<Row, any>[] = [
  { id: "name", header: "Name", accessorFn: (r) => r.name },
  { id: "city", header: "City", accessorFn: (r) => r.city },
  { id: "amount", header: "Amount", accessorFn: (r) => r.amount, meta: { numeric: true } },
];
const data: Row[] = [
  { name: "Bravo", city: "Oslo", amount: 20 },
  { name: "Alpha", city: "Rome", amount: 100 },
  { name: "Charlie", city: "Oslo", amount: 3 },
];

function show(rows = data, extra: Partial<Parameters<typeof DataTable<Row>>[0]> = {}) {
  return render(
    <DataTable<Row>
      data={rows}
      columns={columns}
      noun="person"
      emptyText="No people yet. Add the first one."
      addLabel="Add person"
      onAdd={() => {}}
      onEdit={() => {}}
      onDelete={() => {}}
      rowLabel={(r) => r.name}
      {...extra}
    />,
  );
}
const bodyNames = () => within(screen.getAllByRole("rowgroup")[1]).getAllByRole("row").map((r) => within(r).getAllByRole("cell")[0].textContent);

describe("DataTable", () => {
  it("searches across the visible columns", async () => {
    show();
    await userEvent.type(screen.getByLabelText("Search persons"), "oslo");
    expect(bodyNames()).toEqual(["Bravo", "Charlie"]);
    await userEvent.clear(screen.getByLabelText("Search persons"));
    await userEvent.type(screen.getByLabelText("Search persons"), "alp");
    expect(bodyNames()).toEqual(["Alpha"]);
  });
  it("sorts ascending on the first click and descending on the second", async () => {
    show();
    const header = screen.getByRole("button", { name: /^Name/ });
    await userEvent.click(header);
    expect(bodyNames()).toEqual(["Alpha", "Bravo", "Charlie"]);
    await userEvent.click(header);
    expect(bodyNames()).toEqual(["Charlie", "Bravo", "Alpha"]);
  });
  it("sorts numbers as numbers, ascending first", async () => {
    show();
    await userEvent.click(screen.getByRole("button", { name: /^Amount/ }));
    expect(bodyNames()).toEqual(["Charlie", "Bravo", "Alpha"]);
  });
  it("shows one sentence and an action when empty", async () => {
    const onAdd = vi.fn();
    show([], { onAdd });
    expect(screen.getByText("No people yet. Add the first one.")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Add person" }));
    expect(onAdd).toHaveBeenCalled();
  });
  it("says so when a search matches nothing", async () => {
    show();
    await userEvent.type(screen.getByLabelText("Search persons"), "zzz");
    expect(screen.getByText("Nothing matches your search.")).toBeInTheDocument();
  });
  it("has labelled edit and delete buttons on each row", async () => {
    const onEdit = vi.fn();
    const onDelete = vi.fn();
    show(data, { onEdit, onDelete });
    await userEvent.click(screen.getByRole("button", { name: "Edit Alpha" }));
    await userEvent.click(screen.getByRole("button", { name: "Delete Bravo" }));
    expect(onEdit).toHaveBeenCalledWith(data[1]);
    expect(onDelete).toHaveBeenCalledWith(data[0]);
  });
});
