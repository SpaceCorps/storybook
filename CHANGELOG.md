# Changelog

## 0.5.1

- CLI documentation sites can opt into clearer status labels, gradient badges, secondary text on fixed navy surfaces and keyboard focus rings with `@spacecorps/components/styles/docs-contrast.css`. The default React theme stays the same.
- Run `scripts/check-docs.mjs` from the source checkout to check both themes, hover and focus states, and delivery of Albert Sans and its license from the site directory.

## 0.5.0

- Both CSS entry points now use the obop.dev primary colour and focus ring, Albert Sans, softer corners and more defined floating surfaces. Geist remains the fallback. The font and its OFL are included with the styles.
- Dropdowns, context menus, menubars and popovers slide from their anchor. The tab indicator responds in 150 ms. Reduced motion keeps the same controls with effectively instant changes.

## 0.4.1

- `DataTable` and a `Table` placed straight in a `Card`: header and row fills no longer paint over the rounded corners of the border.

## 0.4.0

- `DataTable`: columns can be resized by dragging the edge of their header (or with the arrow keys on it), in every table. `storageKey` remembers the widths in the browser; `resizable={false}` turns it off.
- `DataTable`: `searchable` adds a search box over all columns, and `column.filter` (`"text"` or `"select"`) a filter button in the header.
- Sidebar and `AppShell`: the sidebar starts as it was left on the last visit. `defaultOpen` and `defaultCollapsed` only apply before the first time it is opened or closed; `remember={false}` on `SidebarProvider` turns it off.
- `useColumnWidths`, `useDataTableFilter`, `filterRows`, `DataTableColumnResizer` and `DataTableColumnFilter` are exported for tables of your own.

## 0.3.0

Breaking: the package now uses neutral SpaceCorps names throughout. Consumers must update imports and CSS.

- The workbench widgets entrypoint is now `@spacecorps/components/workbench`.
- Components renamed: `WorkbenchShell`, `AgentDashboard`, `ProcessViewer`, `QuestionsPanel` (and their `*Props` types).
- Event callbacks are now `onHostEvent` / `HostEventHandler`; helpers are `getHostBasePath` and `getHostOrigin`.
- CSS: brand tokens are `--sc-green*` (same values), data-table variables are `--sc-data-table-*`, and component classes use the `.sc-*` prefix. The Tailwind colour is `sc-green`.
- Host contract: meta tags, the widget wrapper element and the data attributes use the `sc-` prefix, and the local-file proxy path is `/host/local-file`.
