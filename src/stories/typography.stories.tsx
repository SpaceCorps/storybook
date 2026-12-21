import type { Meta, StoryObj } from "@storybook/react";
import { expect, userEvent, within } from "@storybook/test";
import { Check, Plus } from "lucide-react";
import { useState } from "react";
import { AnimatedNumber } from "@/components/ui/animated-number";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { LabelSwap } from "@/components/ui/icon-swap";
import { typeScale } from "@/components/ui/type-scale";
import { cn } from "@/lib/utils";

const specimens = {
  display: "Launch day",
  heading: "Project overview",
  section: "Recent activity",
  title: "Design review",
  body: "Alex shared the latest prototype with the team.",
  label: "Send invitation",
  caption: "Updated 12 minutes ago",
  numeric: "12,348.90",
  code: "src/components/ui",
} satisfies Record<keyof typeof typeScale, string>;

function TypographyShowcase() {
  const [following, setFollowing] = useState(false);
  return (
    <main className="mx-auto max-w-3xl space-y-8 py-4">
      <header className="space-y-2">
        <h1 className={typeScale.display}>Typography</h1>
        <p className={cn(typeScale.body, "text-muted-foreground")}>
          Geist for the interface, Geist Mono for code and paths.
        </p>
      </header>
      <Card className="flex flex-wrap items-center justify-between gap-4 p-5">
        <div className="space-y-1">
          <CardTitle>Release notes</CardTitle>
          <CardDescription>
            <AnimatedNumber value={following ? 128 : 127} /> followers
          </CardDescription>
        </div>
        <Button
          aria-pressed={following}
          variant={following ? "secondary" : "default"}
          onClick={() => setFollowing(!following)}
        >
          <LabelSwap
            state={following ? "on" : "off"}
            labels={{ off: "Follow", on: "Following" }}
            icons={{ off: <Plus />, on: <Check /> }}
          />
        </Button>
      </Card>
      <section>
        <h2 className={cn(typeScale.section, "mb-2")}>Interface roles</h2>
        <dl className="divide-y border-y">
          {Object.entries(typeScale).map(([role, classes]) => (
            <div key={role} className="grid items-center gap-2 py-4 sm:grid-cols-[10rem_1fr]">
              <dt className={cn(typeScale.code, "text-muted-foreground")}>typeScale.{role}</dt>
              <dd className={cn(classes, "min-w-0 wrap-anywhere")}>
                {specimens[role as keyof typeof specimens]}
              </dd>
            </div>
          ))}
        </dl>
      </section>
      <section className="space-y-4">
        <h2 className={typeScale.section}>Variable weights</h2>
        {[400, 500, 600, 700].map((weight) => (
          <div key={weight} className="grid gap-1 sm:grid-cols-[10rem_1fr]">
            <span className={cn(typeScale.code, "text-muted-foreground")}>{weight}</span>
            <div style={{ fontWeight: weight }} className="space-y-1">
              <p>Ångström · Zürich · São Paulo · 0123456789</p>
              <p className="font-mono text-sm">Aa Bb gq Il1 O0 0123456789</p>
            </div>
          </div>
        ))}
      </section>
    </main>
  );
}

const meta: Meta<typeof TypographyShowcase> = {
  title: "Foundation/Typography",
  component: TypographyShowcase,
  parameters: { layout: "fullscreen" },
};
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const button = canvas.getByRole("button", { name: "Follow" });
    const doc = canvasElement.ownerDocument;
    for (const family of ["Geist Variable", "Geist Mono Variable"]) {
      // check() also succeeds when the family isn't registered and the browser falls back.
      const faces = await doc.fonts.load(`500 14px "${family}"`, "Aa");
      await expect(faces.length).toBeGreaterThan(0);
    }
    await doc.fonts.ready;
    const width = button.getBoundingClientRect().width;
    await userEvent.click(button);
    await expect(button).toHaveAccessibleName("Following");
    await expect(button.getBoundingClientRect().width).toBe(width);
    await userEvent.click(button);
    await expect(button).toHaveAccessibleName("Follow");
  },
};

export const DarkMode: Story = {
  globals: { theme: "dark" },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.ownerDocument.documentElement.classList.contains("dark")).toBe(true);
  },
};
export const LightMode: Story = {
  globals: { theme: "light" },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.ownerDocument.documentElement.classList.contains("dark")).toBe(
      false,
    );
  },
};
