import type { Meta, StoryObj } from "@storybook/react";
import { Progress } from "@/components/ui/progress";

const meta: Meta<typeof Progress> = {
  title: "UI/Progress",
  component: Progress,
};

export default meta;

export const Default: StoryObj<typeof Progress> = {
  render: () => (
    <div className="flex flex-col gap-4 w-[60%]">
      <Progress value={33} aria-label="Upload progress 33%" />
      <Progress value={66} aria-label="Upload progress 66%" />
      <Progress value={100} aria-label="Upload progress 100%" />
      <Progress value={null} aria-label="Loading progress" />
    </div>
  ),
};

/**
 * Work of unknown length. The bar travels along the track; under reduced motion it stands still as
 * a striped fill of the whole track, so it is never read as an amount done.
 */
export const Indeterminate: StoryObj<typeof Progress> = {
  render: () => (
    <div className="w-[60%]">
      <Progress indeterminate value={null} aria-label="Loading" />
    </div>
  ),
};
