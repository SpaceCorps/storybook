import * as React from "react";
import type { Meta, StoryObj } from "@storybook/react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

const meta: Meta<typeof Skeleton> = {
  title: "UI/Skeleton",
  component: Skeleton,
};

export default meta;

export const Default: StoryObj<typeof Skeleton> = {
  render: () => (
    <div className="flex items-center space-x-4">
      <Skeleton className="h-12 w-12 rounded-full" />
      <div className="space-y-2">
        <Skeleton className="h-4 w-[250px]" />
        <Skeleton className="h-4 w-[200px]" />
      </div>
    </div>
  ),
};

function ContentArrivesDemo() {
  const [loaded, setLoaded] = React.useState(false);
  return (
    <div className="flex flex-col items-start gap-4">
      <div className="flex h-12 items-center space-x-4" aria-busy={!loaded}>
        {loaded ? (
          <div className="flex animate-fade-in items-center space-x-4" data-testid="content">
            <div className="flex size-12 items-center justify-center rounded-full bg-primary text-primary-foreground">
              SC
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium">SpaceCorps design system</p>
              <p className="text-sm text-muted-foreground">Updated a moment ago</p>
            </div>
          </div>
        ) : (
          <>
            <Skeleton className="h-12 w-12 rounded-full" />
            <div className="space-y-2">
              <Skeleton className="h-4 w-[250px]" />
              <Skeleton className="h-4 w-[200px]" />
            </div>
          </>
        )}
      </div>
      <Button variant="outline" onClick={() => setLoaded((value) => !value)}>
        {loaded ? "Show placeholders" : "Show content"}
      </Button>
    </div>
  );
}

/**
 * Content that replaces placeholders fades in with `animate-fade-in` (150 ms, 1 ms under reduced
 * motion) instead of popping. Placeholders themselves hold still under reduced motion.
 */
export const ContentArrives: StoryObj<typeof Skeleton> = {
  render: () => <ContentArrivesDemo />,
};
