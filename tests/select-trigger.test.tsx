import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vite-plus/test";
import {
  Select,
  SelectTrigger,
  SelectTriggerEndActions,
  SelectValue,
} from "../src/components/ui/select";

describe("SelectTrigger", () => {
  it.each([false, true])("shows one decorative arrow with explicit actions = %s", (explicit) => {
    render(
      <Select>
        <SelectTrigger aria-label="Sort">
          <SelectValue placeholder="Most subscribed" />
          {explicit && <SelectTriggerEndActions />}
        </SelectTrigger>
      </Select>,
    );
    const trigger = screen.getByRole("combobox", { name: "Sort" });
    expect(trigger.querySelectorAll("svg.lucide-chevron-down[aria-hidden=true]")).toHaveLength(1);
  });
});
