import { render } from "@testing-library/react";
import { describe, expect, it } from "vite-plus/test";
import "@testing-library/jest-dom";

import { AnimatedNumber } from "@/components/ui/animated-number";
import { IconSwap, LabelSwap } from "@/components/ui/icon-swap";
import { CopyToClipboardButton } from "@/components/CopyToClipboardButton";

describe("AnimatedNumber", () => {
  it("keeps the exact figure as real text and draws the digits aria-hidden", () => {
    const { container } = render(<AnimatedNumber value="1,284" />);
    expect(container.querySelector(".number-roll-value")).toHaveTextContent("1,284");
    expect(container.querySelectorAll(".number-roll-digit")).toHaveLength(4);
    expect(container.querySelector(".number-roll-ink")).toHaveAttribute("aria-hidden", "true");
  });

  it("returns plain text for a value with no digit or a long one", () => {
    expect(render(<AnimatedNumber value="–" />).container.textContent).toBe("–");
    const long = "a sentence with 12 apples";
    const { container } = render(<AnimatedNumber value={long} />);
    expect(container.querySelector(".number-roll")).toBeNull();
    expect(container.textContent).toBe(long);
  });

  it("sets each digit's strip position and stagger from the right", () => {
    const { container } = render(<AnimatedNumber value={307} />);
    const strips = [...container.querySelectorAll<HTMLElement>(".number-roll-strip")];
    expect(strips.map((s) => s.style.getPropertyValue("--n"))).toEqual(["3", "0", "7"]);
    expect(strips.map((s) => s.style.getPropertyValue("--i"))).toEqual(["2", "1", "0"]);
  });
});

describe("IconSwap and LabelSwap", () => {
  it("shows one state and holds the others transparent in the same cell", () => {
    const { container } = render(
      <IconSwap state="b" states={{ a: <svg data-testid="a" />, b: <svg data-testid="b" /> }} />,
    );
    const slots = container.querySelectorAll("[data-state]");
    expect([...slots].map((s) => s.getAttribute("data-state"))).toEqual(["off", "on"]);
    expect(container.firstElementChild).toHaveAttribute("aria-hidden", "true");
  });

  it("keeps a single label as text and draws the others from an attribute", () => {
    const { container } = render(
      <LabelSwap state="done" labels={{ copy: "Copy", done: "Copied!" }} />,
    );
    expect(container.textContent).toBe("Copied!");
    expect(container.querySelector("[data-state=off]")).toHaveAttribute("data-text", "Copy");
  });

  it("CopyToClipboardButton keeps its accessible name through the swap", () => {
    const { getByRole } = render(<CopyToClipboardButton textToCopy="x" label="Copy" />);
    expect(getByRole("button", { name: "Copy to clipboard" })).toBeInTheDocument();
  });
});
