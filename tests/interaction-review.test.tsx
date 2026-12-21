import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vite-plus/test";
import "@testing-library/jest-dom";

import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { switchThumbVariant, switchVariant } from "@/components/ui/input/switch-variant";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { MarkdownRenderer } from "@/components/MarkdownRenderer";

const read = (file: string) => readFileSync(resolve(__dirname, "..", "src/styles", file), "utf8");

describe("approved interaction review (08-18)", () => {
  it("times the switch track and thumb with the shared fast token", () => {
    expect(switchVariant()).toContain("duration-(--motion-fast)");
    expect(switchThumbVariant()).toContain("duration-(--motion-fast)");
  });

  it("removes scale, turn and blur from swapped icons under reduced motion", () => {
    const motion = read("motion.css");
    expect(motion).toMatch(
      /prefers-reduced-motion: reduce\)\s*\{\s*&\[data-state="off"\],\s*&\[data-state="off"\]\[data-motion="rotate"\]\s*\{\s*scale: 1;\s*rotate: none;\s*filter: none;/,
    );
  });

  it.each(["globals.css", "index.css"])(
    "fills the whole track for unknown progress under reduced motion (%s)",
    (file) => {
      const rule =
        /prefers-reduced-motion: reduce\)\s*\{[^{]*\.animate-indeterminate\s*\{([^}]*)\}/s.exec(
          read(file),
        )?.[1] ?? "";
      expect(rule).toContain("animation: none;");
      expect(rule).toContain("width: 100%;");
      expect(rule).not.toContain("opacity");
    },
  );

  it("keeps unknown progress without a value and holds placeholders still on request", () => {
    render(
      <>
        <Progress value={null} indeterminate aria-label="Loading" />
        <Skeleton data-testid="placeholder" />
      </>,
    );
    expect(screen.getByRole("progressbar", { name: "Loading" })).not.toHaveAttribute(
      "aria-valuenow",
    );
    expect(screen.getByTestId("placeholder").className).toContain("motion-reduce:animate-none");
  });

  it("adds one hidden highlight to a tab list and leaves selection to the tabs", () => {
    render(
      <Tabs defaultValue="a">
        <TabsList>
          <TabsTrigger value="a">A</TabsTrigger>
          <TabsTrigger value="b">B</TabsTrigger>
        </TabsList>
        <TabsContent value="a">Panel A</TabsContent>
        <TabsContent value="b">Panel B</TabsContent>
      </Tabs>,
    );
    const list = screen.getByRole("tablist");
    const marks = list.querySelectorAll('[data-slot="tabs-indicator"]');
    expect(marks).toHaveLength(1);
    expect(marks[0]).toHaveAttribute("aria-hidden", "true");
    expect(screen.getAllByRole("tab")).toHaveLength(2);
    // jsdom lays nothing out, so the highlight takes no box and the tab keeps its own tint.
    expect(list.style.getPropertyValue("--tabs-active-tint")).toBe("");
    fireEvent.click(screen.getByRole("tab", { name: "B" }));
    expect(screen.getByRole("tab", { name: "B" })).toHaveAttribute("data-state", "active");
    expect(screen.getByText("Panel B")).toBeInTheDocument();
  });

  it("turns the accordion arrow on the shared rotate recipe", () => {
    const { container } = render(
      <Accordion type="single" collapsible>
        <AccordionItem value="one">
          <AccordionTrigger>Section</AccordionTrigger>
          <AccordionContent>Body</AccordionContent>
        </AccordionItem>
      </Accordion>,
    );
    expect(container.querySelector("svg")?.getAttribute("class")).toContain("motion-rotate");
  });

  it("keeps the code block's copy button visible where there is no hover", () => {
    const { container } = render(<MarkdownRenderer content={"```\npnpm install\n```"} />);
    const holder = container.querySelector(".markdown-code-block > div");
    expect(holder?.className).toContain("[@media(hover:none)]:opacity-100");
    expect(holder?.className).toContain("focus-within:opacity-100");
  });
});
