import * as React from "react";

import { DATA_TABLE_COLUMN_WIDTH_ESTIMATE, estimateColumnWidth } from "./responsive-columns";
import type { DataTableColumnWidths } from "./types";

/** The narrowest a column can be dragged: room for the padding, a letter or two and the handle. */
export const DATA_TABLE_MIN_COLUMN_WIDTH = 56;

/** The widest a column can be made. */
export const DATA_TABLE_MAX_COLUMN_WIDTH = 2000;

const NO_WIDTHS: DataTableColumnWidths = {};
const subscribeToNothing = () => () => {};
const clampWidth = (width: number): number =>
  Math.min(DATA_TABLE_MAX_COLUMN_WIDTH, Math.max(DATA_TABLE_MIN_COLUMN_WIDTH, Math.round(width)));

const storageName = (key: string): string => `sc-data-table-widths:${key}`;

function readWidths(key: string | undefined): DataTableColumnWidths {
  if (!key || typeof window === "undefined") return {};
  try {
    const stored: unknown = JSON.parse(window.localStorage.getItem(storageName(key)) ?? "{}");
    if (typeof stored !== "object" || stored === null) return {};
    return Object.fromEntries(
      Object.entries(stored)
        .filter(([, width]) => typeof width === "number" && width >= DATA_TABLE_MIN_COLUMN_WIDTH)
        .map(([name, width]) => [name, clampWidth(width as number)]),
    );
  } catch {
    // Storage that is blocked or holds something else: the table starts with its own widths.
    return {};
  }
}

function writeWidths(key: string | undefined, widths: DataTableColumnWidths): void {
  if (!key) return;
  try {
    if (Object.keys(widths).length > 0) {
      window.localStorage.setItem(storageName(key), JSON.stringify(widths));
    } else {
      window.localStorage.removeItem(storageName(key));
    }
  } catch {
    // Blocked or full storage: the widths last until the page is left.
  }
}

export interface UseColumnWidthsOptions {
  /** The rendered columns, in order. */
  columns: { name: string; width?: string }[];
  /** The element whose own table's `th[data-column]` cells are measured when a column is resized. */
  containerRef: React.RefObject<HTMLElement | null>;
  enabled: boolean;
  storageKey?: string;
}

export interface UseColumnWidthsResult {
  /** True once a person has set a width: from then on every column has a fixed one. */
  resized: boolean;
  widthOf: (name: string) => number;
  /** The least width of all rendered columns together: the last one gives up what it has to spare. */
  total: number;
  /** Widths of the columns as they are on screen now. */
  measure: () => DataTableColumnWidths;
  setWidth: (name: string, width: number, base: DataTableColumnWidths) => void;
  /** Keeps the current widths for the next visit. */
  save: () => void;
  reset: () => void;
}

/**
 * Column widths a person set by dragging. Until the first drag the browser lays the columns out. The
 * first one freezes all of them at what they measure, so that only the dragged edge moves.
 */
export function useColumnWidths({
  columns,
  containerRef,
  enabled,
  storageKey,
}: UseColumnWidthsOptions): UseColumnWidthsResult {
  // Read through `useSyncExternalStore`: a server has no storage, so the page it renders must be
  // hydrated without the kept widths, which follow right after.
  const kept = React.useRef<{ key?: string; widths: DataTableColumnWidths } | null>(null);
  const stored = React.useSyncExternalStore(
    subscribeToNothing,
    () => {
      if (!kept.current || kept.current.key !== storageKey) {
        kept.current = { key: storageKey, widths: readWidths(storageKey) };
      }
      return kept.current.widths;
    },
    () => NO_WIDTHS,
  );
  const [chosen, setChosen] = React.useState<{
    key?: string;
    widths: DataTableColumnWidths;
  } | null>(null);
  const widths = chosen && chosen.key === storageKey ? chosen.widths : stored;
  const latest = React.useRef(widths);
  latest.current = widths;

  const commit = React.useCallback(
    (next: DataTableColumnWidths) => {
      latest.current = next;
      setChosen({ key: storageKey, widths: next });
    },
    [storageKey],
  );

  const measure = React.useCallback((): DataTableColumnWidths => {
    const found: DataTableColumnWidths = {};
    // Only this table's own headers: a table inside a cell has columns of its own.
    containerRef.current
      ?.querySelectorAll<HTMLElement>(":scope > table > thead > tr > th[data-column]")
      .forEach((head) => {
        const width = Math.round(head.getBoundingClientRect().width);
        // Nothing is laid out in a test or a hidden tab.
        found[head.dataset.column ?? ""] = width || DATA_TABLE_COLUMN_WIDTH_ESTIMATE;
      });
    return found;
  }, [containerRef]);

  const setWidth = React.useCallback(
    (name: string, width: number, base: DataTableColumnWidths) => {
      // Columns that are not on screen now keep the widths they were given before.
      commit({ ...latest.current, ...base, [name]: clampWidth(width) });
    },
    [commit],
  );
  const save = React.useCallback(() => writeWidths(storageKey, latest.current), [storageKey]);
  const reset = React.useCallback(() => {
    commit({});
    writeWidths(storageKey, {});
  }, [commit, storageKey]);

  const ownWidth = (name: string): number => {
    const column = columns.find((other) => other.name === name);
    return column ? estimateColumnWidth(column) : DATA_TABLE_COLUMN_WIDTH_ESTIMATE;
  };
  const widthOf = (name: string): number => widths[name] ?? ownWidth(name);
  return {
    resized: enabled && columns.some((column) => widths[column.name] !== undefined),
    widthOf,
    // The last column was measured with whatever room was left over, on this screen or a wider one.
    total: columns.reduce(
      (sum, { name }, index) =>
        sum +
        (index === columns.length - 1 ? Math.min(widthOf(name), ownWidth(name)) : widthOf(name)),
      0,
    ),
    measure,
    setWidth,
    save,
    reset,
  };
}
