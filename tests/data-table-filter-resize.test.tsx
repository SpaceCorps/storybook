import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { beforeEach, describe, expect, it } from "vite-plus/test";

import { DataTable, type DataTableColumn, filterRows } from "../src/components/ui/data-table";

interface Job {
  id: string;
  name: string;
  state: string;
}
const jobs: Job[] = [
  { id: "1", name: "cargo test", state: "running" },
  { id: "2", name: "web build", state: "done" },
  { id: "3", name: "cargo clippy", state: "done" },
];
const columns: DataTableColumn<Job>[] = [
  { name: "name", header: "Job", filter: "text" },
  { name: "state", header: "State", filter: "select" },
];
const table = (props = {}) => (
  <DataTable columns={columns} rows={jobs} getRowId={(row) => row.id} {...props} />
);
const names = (container: HTMLElement) =>
  Array.from(container.querySelectorAll("tbody tr")).map(
    (row) => row.querySelector("td")?.textContent,
  );

beforeEach(() => localStorage.clear());

describe("DataTable search and filters", () => {
  it("finds every word in any column", () => {
    expect(filterRows(jobs, columns, "CARGO done", {}).map((row) => row.id)).toEqual(["3"]);
    expect(filterRows(jobs, columns, "  ", {})).toBe(jobs);
  });

  it("combines a text with a list of values", () => {
    const found = filterRows(jobs, columns, "", { name: "cargo", state: ["done", "queued"] });
    expect(found.map((row) => row.id)).toEqual(["3"]);
  });

  it("searches from the box above the table, and clears", async () => {
    const user = userEvent.setup();
    const { container } = render(table({ searchable: true, searchLabel: "Search jobs" }));
    await user.type(screen.getByRole("searchbox", { name: "Search jobs" }), "clippy");
    expect(names(container)).toEqual(["cargo clippy"]);
    await user.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(names(container)).toHaveLength(3);
  });

  it("filters a column by its values, and says so on the button", async () => {
    const user = userEvent.setup();
    const { container } = render(table());
    await user.click(screen.getByRole("button", { name: "Filter State" }));
    await user.click(screen.getByRole("checkbox", { name: "running" }));
    expect(names(container)).toEqual(["cargo test"]);
    expect(container.querySelector('[aria-label="Filter State, filtered"]')).not.toBeNull();
  });

  it("does not show the empty state of a table that only filtered everything out", async () => {
    const user = userEvent.setup();
    render(table({ searchable: true, emptyState: "No jobs yet" }));
    await user.type(screen.getByRole("searchbox"), "nothing like this");
    expect(screen.queryByText("No jobs yet")).toBeNull();
    expect(screen.getByText("No results.")).toBeTruthy();
  });
});

describe("DataTable search, paging and server rendering", () => {
  it("starts a search on the first page", async () => {
    const user = userEvent.setup();
    const pages: number[] = [];
    const { container } = render(
      table({ searchable: true, defaultPageSize: 1, onPageChange: (p: number) => pages.push(p) }),
    );
    await user.click(screen.getByRole("button", { name: /next page/i }));
    await user.type(screen.getByRole("searchbox"), "cargo");
    expect(names(container)).toEqual(["cargo test"]);
    expect(pages).toEqual([2, 1]);
  });

  it("has no search box for a table that holds one page of its rows", () => {
    render(table({ searchable: true, manualPagination: true, rowCount: 30 }));
    expect(screen.queryByRole("searchbox")).toBeNull();
    expect(screen.queryByRole("button", { name: /^Filter/ })).toBeNull();
  });

  it("hydrates a server's page, then takes the kept widths", async () => {
    localStorage.setItem("sc-data-table-widths:jobs", '{"name":200}');
    const element = table({ storageKey: "jobs" });
    const host = document.body.appendChild(document.createElement("div"));
    host.innerHTML = renderToString(element);
    const errors: unknown[] = [];
    let root: ReturnType<typeof hydrateRoot> | undefined;
    await act(async () => {
      root = hydrateRoot(host, element, { onRecoverableError: (error) => errors.push(error) });
    });
    expect(errors).toEqual([]);
    expect(host.querySelector<HTMLElement>('th[data-column="name"]')?.style.width).toBe("200px");
    act(() => root?.unmount());
    host.remove();
  });
});

describe("DataTable column widths", () => {
  const width = (container: HTMLElement, name: string) =>
    container.querySelector<HTMLElement>(`th[data-column="${name}"]`)?.style.width;

  it("resizes by dragging, fixes the layout and remembers the width", () => {
    const { container, unmount } = render(table({ storageKey: "jobs" }));
    const handle = screen.getByRole("separator", { name: "Resize Job" });
    expect(container.querySelector("table")?.classList.contains("table-fixed")).toBe(false);
    fireEvent.pointerDown(handle, { button: 0, clientX: 100 });
    fireEvent.pointerMove(handle, { clientX: 172 });
    fireEvent.pointerUp(handle);
    expect(width(container, "name")).toBe("200px");
    expect(container.querySelector("table")?.classList.contains("table-fixed")).toBe(true);
    unmount();

    const again = render(table({ storageKey: "jobs" }));
    expect(width(again.container, "name")).toBe("200px");
    // The last column takes what is left, so it has no handle.
    expect(screen.queryByRole("separator", { name: "Resize State" })).toBeNull();
    fireEvent.doubleClick(screen.getByRole("separator", { name: "Resize Job" }));
    expect(width(again.container, "name")).toBe("");
    expect(localStorage).toHaveLength(0);
  });

  it("names the header by its label and tells the handle's width", () => {
    render(table());
    expect(screen.getByRole("columnheader", { name: "Job" })).toBeTruthy();
    const handle = screen.getByRole("separator", { name: "Resize Job" });
    fireEvent.keyDown(handle, { key: "ArrowRight" });
    expect(handle.getAttribute("aria-valuenow")).toBe("144");
  });

  it("drags the other way in a right-to-left table", () => {
    const { container } = render(table());
    const handle = screen.getByRole("separator", { name: "Resize Job" });
    handle.style.direction = "rtl";
    fireEvent.pointerDown(handle, { button: 0, clientX: 100 });
    fireEvent.pointerMove(handle, { clientX: 28 });
    fireEvent.pointerUp(handle);
    expect(width(container, "name")).toBe("200px");
  });

  it("resizes with the keyboard and never below the least width", () => {
    const { container } = render(table());
    const handle = screen.getByRole("separator", { name: "Resize Job" });
    fireEvent.keyDown(handle, { key: "ArrowRight" });
    expect(width(container, "name")).toBe("144px");
    fireEvent.pointerDown(handle, { button: 0, clientX: 500 });
    fireEvent.pointerMove(handle, { clientX: 0 });
    fireEvent.pointerUp(handle);
    expect(width(container, "name")).toBe("56px");
  });

  it("ignores broken stored widths and can be switched off", () => {
    localStorage.setItem("sc-data-table-widths:jobs", '{"name":"wide","state":3}');
    const { container } = render(table({ storageKey: "jobs", resizable: false }));
    expect(width(container, "name")).toBe("");
    expect(screen.queryByRole("separator")).toBeNull();
  });
});
