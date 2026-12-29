import * as React from "react";

import { cn } from "@/lib/utils";
import type { DataTableColumnWidths } from "./types";
import {
  DATA_TABLE_MAX_COLUMN_WIDTH,
  DATA_TABLE_MIN_COLUMN_WIDTH,
  type UseColumnWidthsResult,
} from "./use-column-widths";

const STEP = 16;

export interface DataTableColumnResizerProps {
  /** The column's `name`. */
  name: string;
  /** Its header text, for the accessible name. */
  label: string;
  widths: Pick<
    UseColumnWidthsResult,
    "resized" | "widthOf" | "measure" | "setWidth" | "save" | "reset"
  >;
}

/**
 * The edge of a header that is dragged to change the column's width. The arrow keys move it too, and
 * a double-click or Home gives all columns their own widths back.
 */
export function DataTableColumnResizer({ name, label, widths }: DataTableColumnResizerProps) {
  const drag = React.useRef<{
    pointerId: number;
    x: number;
    /** -1 in a right-to-left table, where the column's end edge is its left one. */
    sign: 1 | -1;
    base: DataTableColumnWidths;
    moved: boolean;
  } | null>(null);
  const [dragging, setDragging] = React.useState(false);
  // What the column measured when the handle got focus, before anyone set a width.
  const [measured, setMeasured] = React.useState<number>();
  const now = widths.resized ? widths.widthOf(name) : (measured ?? widths.widthOf(name));
  const directionOf = (element: Element): 1 | -1 =>
    getComputedStyle(element).direction === "rtl" ? -1 : 1;

  const end = () => {
    if (drag.current?.moved) widths.save();
    drag.current = null;
    setDragging(false);
  };

  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label={`Resize ${label}`}
      aria-valuemin={DATA_TABLE_MIN_COLUMN_WIDTH}
      aria-valuemax={DATA_TABLE_MAX_COLUMN_WIDTH}
      aria-valuenow={now}
      aria-valuetext={`${now} pixels`}
      tabIndex={0}
      title="Drag to resize, double-click to reset"
      data-slot="data-table-column-resizer"
      className={cn(
        "group/resizer absolute inset-y-0 end-0 z-[1] flex w-3 cursor-col-resize touch-none justify-end select-none",
        "focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-ring",
      )}
      onClick={(event) => event.stopPropagation()}
      onPointerDown={(event) => {
        if (event.button !== 0 || drag.current) return;
        event.preventDefault();
        event.currentTarget.setPointerCapture?.(event.pointerId);
        drag.current = {
          pointerId: event.pointerId,
          x: event.clientX,
          sign: directionOf(event.currentTarget),
          base: widths.measure(),
          moved: false,
        };
        setDragging(true);
      }}
      onPointerMove={(event) => {
        const start = drag.current;
        if (!start || start.pointerId !== event.pointerId) return;
        const by = (event.clientX - start.x) * start.sign;
        if (by === 0 && !start.moved) return;
        start.moved = true;
        widths.setWidth(name, start.base[name] + by, start.base);
      }}
      onPointerUp={end}
      onPointerCancel={end}
      // Capture can be taken away without either of those.
      onLostPointerCapture={end}
      onFocus={() => setMeasured(widths.measure()[name])}
      onDoubleClick={widths.reset}
      onKeyDown={(event) => {
        const arrow = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
        const by = arrow * STEP * directionOf(event.currentTarget);
        if (by === 0 && event.key !== "Home") return;
        event.preventDefault();
        event.stopPropagation();
        if (by === 0) {
          widths.reset();
          return;
        }
        const base = widths.measure();
        widths.setWidth(name, base[name] + by, base);
        setMeasured(undefined);
        widths.save();
      }}
    >
      <span
        aria-hidden="true"
        className={cn(
          "my-2 w-px bg-border transition-colors group-hover/resizer:w-0.5 group-hover/resizer:bg-ring group-focus-visible/resizer:w-0.5 group-focus-visible/resizer:bg-ring",
          dragging && "w-0.5 bg-ring",
        )}
      />
    </div>
  );
}
