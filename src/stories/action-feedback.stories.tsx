import * as React from "react";
import type { Meta, StoryObj } from "@storybook/react";
import { expect, userEvent, waitFor, within } from "@storybook/test";
import { Check, Loader2, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LabelSwap } from "@/components/ui/icon-swap";

type Phase = "ready" | "working" | "done";

const labels = { ready: "Save changes", working: "Saving…", done: "Saved" } as const;
const announcements: Record<Phase, string> = {
  ready: "",
  working: "Saving changes",
  done: "Changes saved",
};

/**
 * A button that says what happened to the press: ready, working, done, at one width.
 *
 * - `LabelSwap` keeps the room of every label, so the button and what stands next to it never move.
 * - While the work is pending the button is disabled the soft way (`focusableWhenDisabled`): it keeps
 *   focus and its place in the tab order, and a second press does nothing.
 * - The change is said once, politely, by a status region. The button's own name is its label.
 *
 * The request here is a timer. In an app, set the phase from the real outcome, and show the error
 * and a way to retry when it fails.
 */
function SaveButton({ workMs = 1200, doneMs = 1600 }: { workMs?: number; doneMs?: number }) {
  const [phase, setPhase] = React.useState<Phase>("ready");
  const [saves, setSaves] = React.useState(0);
  const timers = React.useRef<Array<ReturnType<typeof setTimeout>>>([]);

  React.useEffect(
    () => () => {
      timers.current.forEach(clearTimeout);
    },
    [],
  );

  // A ref, not the phase: two presses in one frame both see the phase of the last render.
  const busy = React.useRef(false);

  const save = () => {
    if (busy.current) return;
    busy.current = true;
    setPhase("working");
    setSaves((count) => count + 1);
    timers.current = [
      setTimeout(() => setPhase("done"), workMs),
      setTimeout(() => {
        busy.current = false;
        setPhase("ready");
      }, workMs + doneMs),
    ];
  };

  return (
    <div className="flex flex-col items-start gap-3">
      <div className="flex items-center gap-2">
        <Button
          onClick={save}
          disabled={phase === "working"}
          focusableWhenDisabled
          disabledReason="Saving your changes"
        >
          <LabelSwap
            state={phase}
            labels={labels}
            icons={{
              ready: <Save className="size-4" />,
              working: <Loader2 className="size-4 animate-spin motion-reduce:animate-none" />,
              done: <Check className="size-4" />,
            }}
          />
        </Button>
        <Button variant="outline">Cancel</Button>
      </div>
      <p role="status" aria-live="polite" className="sr-only">
        {announcements[phase]}
      </p>
      <p className="text-sm text-muted-foreground" data-testid="save-count">
        Saved {saves} {saves === 1 ? "time" : "times"}
      </p>
    </div>
  );
}

const meta: Meta<typeof SaveButton> = {
  title: "Patterns/Action feedback",
  component: SaveButton,
  tags: ["autodocs"],
  parameters: {
    docs: {
      description: {
        component:
          "How a button reports an action that takes time: a stable width, one polite announcement, and no second submission while the first is pending. Built on the existing LabelSwap.",
      },
    },
  },
};

export default meta;
type Story = StoryObj<typeof SaveButton>;

export const Default: Story = {};

export const PressedTwice: Story = {
  args: { workMs: 300, doneMs: 300 },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const button = canvas.getByRole("button", { name: "Save changes" });
    const width = button.getBoundingClientRect().width;
    await userEvent.click(button);
    await userEvent.click(button);
    await expect(canvas.getByTestId("save-count")).toHaveTextContent("Saved 1 time");
    await expect(button).toHaveAttribute("aria-disabled", "true");
    await expect(canvas.getByRole("status")).toHaveTextContent("Saving changes");
    await waitFor(() => expect(canvas.getByRole("status")).toHaveTextContent("Changes saved"));
    await expect(button.getBoundingClientRect().width).toBe(width);
  },
};
