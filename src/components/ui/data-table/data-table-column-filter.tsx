import * as React from "react";
import { ListFilter } from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

export interface DataTableColumnFilterProps {
  /** The column's header text. */
  label: string;
  kind: "text" | "select";
  value: string | string[] | undefined;
  /** What a `"select"` offers. A function is only called while the list is open. */
  options: string[] | (() => string[]);
  onChange: (value: string | string[]) => void;
}

function FilterChoices({
  label,
  chosen,
  options,
  onChange,
}: Pick<DataTableColumnFilterProps, "label" | "options" | "onChange"> & { chosen: string[] }) {
  const id = React.useId();
  const offered = typeof options === "function" ? options() : options;
  if (offered.length === 0) {
    return <p className="text-sm text-muted-foreground">Nothing to choose from.</p>;
  }
  return (
    <div
      role="group"
      aria-label={label}
      className="flex max-h-64 flex-col gap-2 overflow-y-auto p-1"
    >
      {offered.map((option, index) => (
        <div key={option} className="flex items-center gap-2">
          <Checkbox
            id={`${id}-${index}`}
            checked={chosen.includes(option)}
            onCheckedChange={(checked) =>
              onChange(
                checked === true ? [...chosen, option] : chosen.filter((other) => other !== option),
              )
            }
          />
          <Label htmlFor={`${id}-${index}`} className="min-w-0 truncate font-normal">
            {option}
          </Label>
        </div>
      ))}
    </div>
  );
}

/** The funnel in a header: a text to look for in the column, or a list of its values to keep. */
export function DataTableColumnFilter({
  label,
  kind,
  value,
  options,
  onChange,
}: DataTableColumnFilterProps) {
  const active = Boolean(value?.length);
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={active ? `Filter ${label}, filtered` : `Filter ${label}`}
          className={cn(
            "inline-flex size-6 shrink-0 items-center justify-center rounded-field transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring",
            active ? "bg-muted text-foreground" : "text-muted-foreground/80",
          )}
        >
          <ListFilter aria-hidden="true" className="size-3.5" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-64" aria-label={`Filter ${label}`}>
        <div className="flex flex-col gap-3">
          {kind === "text" ? (
            <Input
              aria-label={`${label} contains`}
              placeholder={`${label} contains...`}
              value={typeof value === "string" ? value : ""}
              onChange={(event) => onChange(event.target.value)}
            />
          ) : (
            <FilterChoices
              label={label}
              chosen={Array.isArray(value) ? value : []}
              options={options}
              onChange={onChange}
            />
          )}
          {active ? (
            <Button type="button" size="sm" variant="ghost" onClick={() => onChange("")}>
              Clear
            </Button>
          ) : null}
        </div>
      </PopoverContent>
    </Popover>
  );
}
