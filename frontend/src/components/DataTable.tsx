import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type Row,
  type SortingState,
} from "@tanstack/react-table";
import { useState, type ReactNode } from "react";
import { EmptyState } from "./EmptyState";
import { EditIcon, SortIcon, TrashIcon } from "./Icons";

declare module "@tanstack/react-table" {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  interface ColumnMeta<TData, TValue> {
    /** Text the search box looks at for this column. Defaults to the cell value. */
    searchText?: (row: TData) => string;
    numeric?: boolean;
  }
}

interface Props<T> {
  data: T[];
  columns: ColumnDef<T, any>[];
  /** Singular noun for labels, e.g. "organization" */
  noun: string;
  emptyText: string;
  addLabel: string;
  onAdd: () => void;
  onEdit: (row: T) => void;
  onDelete: (row: T) => void;
  toolbar?: ReactNode;
  initialSearch?: string;
  rowLabel: (row: T) => string;
}

export function searchableText<T>(row: Row<T>, columnIds: string[]): string {
  return columnIds
    .map((id) => {
      const column = row.getAllCells().find((c) => c.column.id === id)?.column;
      const custom = column?.columnDef.meta?.searchText;
      return custom ? custom(row.original) : String(row.getValue(id) ?? "");
    })
    .join(" ")
    .toLowerCase();
}

export function DataTable<T>({
  data,
  columns,
  noun,
  emptyText,
  addLabel,
  onAdd,
  onEdit,
  onDelete,
  toolbar,
  initialSearch = "",
  rowLabel,
}: Props<T>) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [search, setSearch] = useState(initialSearch);

  const table = useReactTable({
    data,
    columns,
    state: { sorting, globalFilter: search },
    onSortingChange: setSorting,
    onGlobalFilterChange: setSearch,
    globalFilterFn: (row, _columnId, value: string) =>
      searchableText(
        row,
        columns.map((c) => (c as { id?: string; accessorKey?: string }).id ?? (c as { accessorKey?: string }).accessorKey ?? ""),
      ).includes(String(value).trim().toLowerCase()),
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    sortDescFirst: false, // first click sorts ascending, second descending
    enableSortingRemoval: true,
  });

  const rows = table.getRowModel().rows;

  return (
    <div className="panel">
      <div className="toolbar">
        <input
          className="search"
          type="search"
          placeholder={`Search ${noun}s`}
          aria-label={`Search ${noun}s`}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        {toolbar}
      </div>
      {data.length === 0 ? (
        <EmptyState text={emptyText} actionLabel={addLabel} onAction={onAdd} />
      ) : rows.length === 0 ? (
        <EmptyState text="Nothing matches your search." />
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              {table.getHeaderGroups().map((hg) => (
                <tr key={hg.id}>
                  {hg.headers.map((h) => {
                    const sorted = h.column.getIsSorted();
                    return (
                      <th
                        key={h.id}
                        className={h.column.columnDef.meta?.numeric ? "num" : undefined}
                        aria-sort={sorted === "asc" ? "ascending" : sorted === "desc" ? "descending" : "none"}
                      >
                        <button type="button" onClick={h.column.getToggleSortingHandler()}>
                          {flexRender(h.column.columnDef.header, h.getContext())}
                          <SortIcon dir={sorted} />
                        </button>
                      </th>
                    );
                  })}
                  <th>
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              ))}
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id}>
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className={cell.column.columnDef.meta?.numeric ? "num mono" : undefined}>
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                  <td className="actions">
                    <button type="button" className="icon-btn" onClick={() => onEdit(row.original)} aria-label={`Edit ${rowLabel(row.original)}`}>
                      <EditIcon />
                    </button>
                    <button
                      type="button"
                      className="icon-btn danger"
                      onClick={() => onDelete(row.original)}
                      aria-label={`Delete ${rowLabel(row.original)}`}
                    >
                      <TrashIcon />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
