import "@testing-library/jest-dom";
import { render, screen, fireEvent } from "@testing-library/react";
import { describe, expect, it, vi } from "vite-plus/test";
import { Checkbox } from "../src/components/ui/checkbox";
import { Input } from "../src/components/ui/input";
import { Button } from "../src/components/ui/button";
import { Densities } from "../src/types/density";

describe("Approved review behaviour", () => {
  it("clicking the associated Small checkbox label toggles exactly once", () => {
    const change = vi.fn();
    render(
      <label htmlFor="approved-checkbox">
        <Checkbox id="approved-checkbox" density={Densities.Small} onCheckedChange={change} />
        Product updates
      </label>,
    );
    fireEvent.click(screen.getByText("Product updates"));
    expect(screen.getByRole("checkbox")).toHaveAttribute("data-state", "checked");
    expect(change).toHaveBeenCalledExactlyOnceWith(true);
  });
  it("disabled fields and both destructive variants retain native disabled behaviour", () => {
    const submit = vi.fn();
    render(
      <>
        <Input aria-label="Managed project" disabled defaultValue="SpaceCorps" />
        <Button variant="destructive" disabled onClick={submit}>
          Routine delete
        </Button>
        <Button variant="destructive-solid" disabled onClick={submit}>
          Confirm delete
        </Button>
      </>,
    );
    expect(screen.getByRole("textbox")).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Routine delete" }));
    fireEvent.click(screen.getByRole("button", { name: "Confirm delete" }));
    expect(submit).not.toHaveBeenCalled();
  });
});
