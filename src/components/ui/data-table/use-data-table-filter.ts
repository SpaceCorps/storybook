import * as React from "react";

import type { DataTableColumn, DataTableFilters } from "./types";
import { getCellValue, toDisplayString } from "./utils";

export interface UseDataTableFilterOptions<TRow> {
  columns: DataTableColumn<TRow>[];
  rows: TRow[];
  /** `false` hands `rows` back untouched, for a table that only holds one page of them. */
  enabled?: boolean;
}

export interface UseDataTableFilterResult<TRow> {
  search: string;
  setSearch: (search: string) => void;
  filters: DataTableFilters;
  /** An empty text or list takes the column's filter away. */
  setFilter: (name: string, value: string | string[]) => void;
  clear: () => void;
  /** Whether any search or column filter is set. */
  active: boolean;
  filteredRows: TRow[];
}

/** The text a column is searched and filtered by: `filterValue`, or the accessor value as text. */
export function getFilterText<TRow>(column: DataTableColumn<TRow>, row: TRow): string {
  return column.filterValue ? column.filterValue(row) : toDisplayString(getCellValue(column, row));
}

/** The distinct texts of a column, in reading order, for a list to choose from. */
export function getFilterOptions<TRow>(
  column: DataTableColumn<TRow>,
  rows: TRow[],
  chosen: string[] = [],
): string[] {
  // A chosen value stays on offer when its last row has gone, or it could not be switched off.
  const texts = new Set([...chosen, ...rows.map((row) => getFilterText(column, row))]);
  texts.delete("");
  return [...texts].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
}

/**
 * Rows that have every word of `search` in one of their columns, and that match every column filter:
 * a text by containing it, a list by being one of its values. Upper and lower case are the same.
 */
export function filterRows<TRow>(
  rows: TRow[],
  columns: DataTableColumn<TRow>[],
  search: string,
  filters: DataTableFilters,
): TRow[] {
  const words = search.toLowerCase().split(/\s+/).filter(Boolean);
  const active = columns.filter((column) => filters[column.name]?.length);
  if (words.length === 0 && active.length === 0) return rows;

  return rows.filter((row) => {
    for (const column of active) {
      const filter = filters[column.name];
      const text = getFilterText(column, row);
      const matches =
        typeof filter === "string"
          ? text.toLowerCase().includes(filter.trim().toLowerCase())
          : filter.includes(text);
      if (!matches) return false;
    }
    if (words.length === 0) return true;
    const texts = columns.map((column) => getFilterText(column, row).toLowerCase());
    return words.every((word) => texts.some((text) => text.includes(word)));
  });
}

export function useDataTableFilter<TRow>({
  columns,
  rows,
  enabled = true,
}: UseDataTableFilterOptions<TRow>): UseDataTableFilterResult<TRow> {
  const [search, setSearch] = React.useState("");
  const [filters, setFilters] = React.useState<DataTableFilters>({});

  const setFilter = React.useCallback((name: string, value: string | string[]) => {
    setFilters(({ [name]: _, ...others }) =>
      value.length > 0 ? { ...others, [name]: value } : others,
    );
  }, []);
  const clear = React.useCallback(() => {
    setSearch("");
    setFilters({});
  }, []);

  const filteredRows = React.useMemo(
    () => (enabled ? filterRows(rows, columns, search, filters) : rows),
    [columns, enabled, filters, rows, search],
  );
  const active = search.trim() !== "" || Object.keys(filters).length > 0;

  return { search, setSearch, filters, setFilter, clear, active, filteredRows };
}
