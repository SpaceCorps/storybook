import * as React from "react";
import * as PopoverPrimitive from "@radix-ui/react-popover";

import { CardContentLayoutReset } from "@/components/ui/card-flush-context";
import { FieldReset } from "@/components/ui/field";
import { cn } from "@/lib/utils";

const Popover = PopoverPrimitive.Root;

const PopoverTrigger = PopoverPrimitive.Trigger;

const PopoverAnchor = PopoverPrimitive.Anchor;

const PopoverContent = React.forwardRef<
  React.ElementRef<typeof PopoverPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof PopoverPrimitive.Content>
>(({ className, align = "center", sideOffset = 4, ...props }, ref) => (
  // Above the portal, not around the children: with `asChild` Radix needs to see one element.
  <FieldReset>
    <CardContentLayoutReset>
      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Content
          ref={ref}
          align={align}
          sideOffset={sideOffset}
          className={cn(
            // Hands the fill to an embedded table (variant="embedded", no box of its own) in the popover,
            // as CardContent does: in dark the popover is a step above the page, so such a table falling
            // back to the page colour would be a dark patch. A bordered table, the default, sets the page
            // colour itself and stays a recessed inset.
            "[--sc-data-table-surface:var(--popover)] z-50 w-72 rounded-box border bg-popover p-4 text-popover-foreground shadow-md outline-hidden motion-menu",
            className,
          )}
          data-slot="popover-content"
          {...props}
        />
      </PopoverPrimitive.Portal>
    </CardContentLayoutReset>
  </FieldReset>
));
PopoverContent.displayName = PopoverPrimitive.Content.displayName;

export { Popover, PopoverTrigger, PopoverContent, PopoverAnchor };
