import type { Meta, StoryObj } from "@storybook/react";
import { expect, userEvent, within } from "@storybook/test";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { fieldErrorTextClass } from "@/components/ui/field/field-variant";
import { Densities } from "@/types/density";

function StateMatrix() {
  return (
    <div className="grid gap-6">
      {["light", "dark"].map((theme) => (
        <section
          key={theme}
          className={`${theme === "dark" ? "dark" : ""} rounded-box border border-border bg-background p-6 text-foreground`}
          aria-label={`${theme} component states`}
        >
          <h2 className="mb-2 text-lg font-medium">{theme} · Core states</h2>
          <p className="mb-6 text-sm text-muted-foreground">
            Tab to try focus. Hover a live control to inspect its response. Invalid is a form state,
            not a badge state. Use solid destructive only for high-risk confirmations.
          </p>
          <div className="grid gap-6">
            {["Default", "Hover", "Focus", "Disabled", "Invalid"].map((state) => {
              const id = `${theme}-${state.toLowerCase()}`;
              return (
                <div key={state} className="grid gap-3 rounded-box border border-border p-4">
                  <h3 className="text-sm font-medium">
                    {state}
                    {state === "Hover"
                      ? " · move pointer here"
                      : state === "Focus"
                        ? " · Tab here"
                        : ""}
                  </h3>
                  <div className="flex flex-wrap items-center gap-4">
                    <Button
                      disabled={state === "Disabled"}
                      variant={state === "Invalid" ? "destructive-solid" : "default"}
                    >{`${theme} ${state} action`}</Button>
                    <label className="grid gap-2 text-sm" htmlFor={`${id}-input`}>
                      Project name
                      <Input
                        id={`${id}-input`}
                        disabled={state === "Disabled"}
                        aria-invalid={state === "Invalid"}
                        defaultValue="SpaceCorps"
                      />
                    </label>
                    <label className="flex items-center gap-3 text-sm" htmlFor={`${id}-checkbox`}>
                      <Checkbox
                        id={`${id}-checkbox`}
                        density={Densities.Small}
                        disabled={state === "Disabled"}
                        aria-invalid={state === "Invalid"}
                      />
                      Updates
                    </label>
                    <Badge density={Densities.Small}>In progress</Badge>
                  </div>
                  {state === "Invalid" && (
                    <p className={`text-sm ${fieldErrorTextClass}`}>
                      Enter a valid project name before saving.
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
const meta: Meta<typeof StateMatrix> = {
  title: "Foundations/Core state matrix",
  component: StateMatrix,
  tags: ["autodocs"],
  parameters: {
    docs: {
      description: {
        component:
          "Button: one primary action, soft routine statuses, solid destructive for confirmation. Input: visible label, help and validation nearby. Checkbox: clickable label and at least 24px hit area with spacing. Badge: concise status, not an interactive action. Both themes share a 2px keyboard ring and opaque disabled surfaces.",
      },
    },
  },
};
export default meta;
type Story = StoryObj<typeof StateMatrix>;
export const BothThemes: Story = {};
export const KeyboardAndPointer: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.hover(canvas.getByRole("button", { name: /^light Hover action$/ }));
    const focusField = canvas.getAllByRole("textbox", { name: "Project name" })[2];
    if (!focusField) throw new Error("Missing focus field");
    focusField.focus();
    await expect(focusField).toHaveFocus();
  },
};
