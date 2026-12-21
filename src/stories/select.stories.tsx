import type { Meta, StoryObj } from "@storybook/react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const meta: Meta = {
  title: "UI/Select",
};

export default meta;

export const Default: StoryObj = {
  render: () => (
    <Select>
      <SelectTrigger className="w-[180px]" aria-label="Select a fruit">
        <SelectValue placeholder="Select a fruit" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="apple">Apple</SelectItem>
        <SelectItem value="banana">Banana</SelectItem>
        <SelectItem value="blueberry">Blueberry</SelectItem>
        <SelectItem value="grapes">Grapes</SelectItem>
        <SelectItem value="pineapple">Pineapple</SelectItem>
      </SelectContent>
    </Select>
  ),
};

export const Filters: StoryObj = {
  render: () => (
    <div className="flex flex-wrap gap-3">
      <select
        aria-label="Category"
        className="max-w-full rounded-field border border-input bg-background px-3 h-9 text-sm"
      >
        <option>All categories</option>
        <option>Arcade</option>
      </select>
      <Select defaultValue="subscriptions">
        <SelectTrigger aria-label="Sort by" className="w-44 max-w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="subscriptions">Most subscribed</SelectItem>
          <SelectItem value="new">Most recently published</SelectItem>
        </SelectContent>
      </Select>
    </div>
  ),
};
