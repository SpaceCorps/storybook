"use client";

import * as React from "react";
import * as CollapsiblePrimitive from "@radix-ui/react-collapsible";

import { useBlockRef } from "@/lib/block-motion";
import { cn } from "@/lib/utils";

const Collapsible = CollapsiblePrimitive.Root;

const CollapsibleTrigger = CollapsiblePrimitive.CollapsibleTrigger;

/**
 * What a `Collapsible` hides. It opens in `--motion-base` and closes in `--motion-fast` (height and
 * opacity; 1 ms for a person who asks for reduced motion), and a closed one holds none of its
 * children. A press in the middle of a move goes on from where the box is, and a closing box is
 * `inert` until it is gone (`lib/block-motion.ts`). Keep the padding on an element inside it, not on
 * this box: the height it grows to is its own. A block that must keep its content while shut
 * (`forceMount`) is shown and hidden at once instead: there is no height to animate to.
 */
const CollapsibleContent = React.forwardRef<
  React.ElementRef<typeof CollapsiblePrimitive.CollapsibleContent>,
  React.ComponentPropsWithoutRef<typeof CollapsiblePrimitive.CollapsibleContent>
>(({ className, forceMount, ...props }, ref) => {
  const box = useBlockRef(ref, !forceMount);
  return (
    <CollapsiblePrimitive.CollapsibleContent
      ref={box}
      {...(forceMount === undefined ? {} : { forceMount })}
      className={cn(
        !forceMount &&
          "flow-root data-[state=open]:animate-collapsible-down data-[state=closed]:animate-collapsible-up",
        className,
      )}
      {...props}
    />
  );
});
CollapsibleContent.displayName = "CollapsibleContent";

export { Collapsible, CollapsibleTrigger, CollapsibleContent };
