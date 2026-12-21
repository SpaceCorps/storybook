import * as React from "react";
import * as RadioGroupPrimitive from "@radix-ui/react-radio-group";
import { Circle } from "lucide-react";

import { useFieldContext, useFieldControl } from "@/components/ui/field/field-context";
import { cn } from "@/lib/utils";

const RadioGroup = React.forwardRef<
  React.ElementRef<typeof RadioGroupPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof RadioGroupPrimitive.Root>
>((props, ref) => {
  const { className, ...rest } = useFieldControl(props);
  const field = useFieldContext();
  // A group is not a labelable element, so a field's label names it by reference instead of `for`.
  const labelledBy =
    rest["aria-labelledby"] ?? (field?.hasLabel && !rest["aria-label"] ? field.labelId : undefined);
  return (
    <RadioGroupPrimitive.Root
      className={cn("group/radiogroup grid gap-2", className)}
      {...rest}
      aria-labelledby={labelledBy}
      ref={ref}
    />
  );
});
RadioGroup.displayName = RadioGroupPrimitive.Root.displayName;

const RadioGroupItem = React.forwardRef<
  React.ElementRef<typeof RadioGroupPrimitive.Item>,
  React.ComponentPropsWithoutRef<typeof RadioGroupPrimitive.Item>
>(({ className, ...props }, ref) => {
  return (
    <RadioGroupPrimitive.Item
      ref={ref}
      className={cn(
        "transition-pressable relative aspect-square size-4 shrink-0 rounded-full border border-input text-primary shadow data-[state=checked]:border-primary focus:outline-hidden focus-visible:ring-1 focus-visible:ring-ring aria-invalid:border-destructive group-aria-invalid/radiogroup:border-destructive group-aria-invalid/radiogroup:focus-visible:ring-destructive dark:aria-invalid:border-red dark:group-aria-invalid/radiogroup:border-red dark:group-aria-invalid/radiogroup:focus-visible:ring-red aria-invalid:data-[state=checked]:border-destructive group-aria-invalid/radiogroup:data-[state=checked]:border-destructive dark:aria-invalid:data-[state=checked]:border-red dark:group-aria-invalid/radiogroup:data-[state=checked]:border-red disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer",
        className,
      )}
      {...props}
    >
      <RadioGroupPrimitive.Indicator
        forceMount
        className="absolute inset-0 flex items-center justify-center transition-[scale,opacity] duration-(--motion-quick) ease-out-snap data-[state=unchecked]:opacity-0 motion-safe:data-[state=unchecked]:scale-50 motion-reduce:transition-none"
      >
        <Circle className="w-4/5 h-4/5 fill-primary" />
      </RadioGroupPrimitive.Indicator>
    </RadioGroupPrimitive.Item>
  );
});
RadioGroupItem.displayName = RadioGroupPrimitive.Item.displayName;

export { RadioGroup, RadioGroupItem };
