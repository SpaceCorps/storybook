import * as React from "react";

import { cn } from "@/lib/utils";

export interface IconSwapProps extends Omit<React.ComponentProps<"span">, "children"> {
  /** The key, in `states`, of what shows now. A key that is not in `states` shows nothing. */
  state: string;
  /**
   * What each state draws, all of it at once and stacked in one cell: an icon, or a short text or
   * number (a step's numeral). Text is a real text node only while it is shown; the others are drawn
   * from an attribute, so the page has one numeral, never all of them.
   */
  states: Readonly<Record<string, React.ReactNode>>;
  /**
   * How the change looks. `scale` (default): the old one fades out while it shrinks and blurs a
   * little, the new one comes the other way. `rotate`: a quarter turn instead of the blur (a menu
   * icon turning into a cross).
   */
  motion?: "scale" | "rotate" | undefined;
}

/**
 * Changes what a control shows (Copy to Check, a menu to a cross, a number to a tick) as a
 * cross-fade plus a small move instead of a pop. Lucide icons are separate drawings, so this is not
 * a morph of one path into another: every state is in the page the whole time and the ones that are
 * not shown are transparent. That makes it a CSS transition on single properties, which carries on
 * from where it is when the state flips again, and the cell is as big as the biggest state, so the
 * control keeps its size. Hidden from assistive technology as a whole: the control keeps its own
 * name (and announces a change itself, as `CopyButton` does). Under reduced motion the tokens make
 * it 1 ms with no distance.
 */
export function IconSwap({ state, states, motion = "scale", className, ...props }: IconSwapProps) {
  return (
    <span
      {...props}
      data-icon-swap={motion}
      aria-hidden="true"
      className={cn("inline-grid shrink-0", className)}
    >
      {Object.entries(states).map(([key, node]) => {
        const on = key === state;
        const text = typeof node === "string" || typeof node === "number";
        return (
          <span
            key={key}
            data-state={on ? "on" : "off"}
            data-motion={motion}
            data-text={text && !on ? String(node) : undefined}
            className="motion-icon-swap"
          >
            {text && !on ? null : node}
          </span>
        );
      })}
    </span>
  );
}

export interface LabelSwapProps extends Omit<React.ComponentProps<"span">, "children"> {
  /** The key, in `labels`, of the text that shows now. */
  state: string;
  /** The text of each state. */
  labels: Readonly<Record<string, string>>;
  /**
   * A lucide icon in front of the text, per state. It travels with its label, so the two stay one
   * centred pair in the kept width: a short "Copied" does not sit at the start of a wide button.
   */
  icons?: Readonly<Record<string, React.ReactNode>> | undefined;
  /**
   * The states whose room is kept while they are not shown, so the control never gets narrower than
   * the widest of them. Default: all. A state left out (an error text that is rarely shown) takes its
   * room only while it is shown; the control grows for it then.
   */
  hold?: readonly string[] | undefined;
}

/**
 * A label that changes with the state of its control ("Copy" to "Copied"): the new text arrives from
 * the start side by half the enter distance while the old one fades out, centred in a cell as wide
 * as the widest held label, so the control keeps its width and nothing around it moves.
 *
 * Only the text that shows is text in the page. A label that does not show is drawn from an
 * attribute by the stylesheet (so it takes its room and fades out) and is hidden from assistive
 * technology: the name of the control, its text content and what a person selects and copies are
 * the one label, never all of them.
 */
export function LabelSwap({ state, labels, icons, hold, className, ...props }: LabelSwapProps) {
  return (
    <span
      {...props}
      data-label-swap=""
      className={cn("relative inline-grid min-w-0 overflow-x-clip", className)}
    >
      {Object.entries(labels).map(([key, text]) => {
        const on = key === state;
        return (
          <span
            key={key}
            data-state={on ? "on" : "off"}
            data-hold={hold === undefined || hold.includes(key) ? undefined : "false"}
            data-text={text}
            aria-hidden={on ? undefined : true}
            className="motion-reveal-x"
          >
            {icons?.[key]}
            {on ? text : null}
          </span>
        );
      })}
    </span>
  );
}
