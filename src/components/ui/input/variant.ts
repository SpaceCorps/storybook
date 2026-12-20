import { cva } from "class-variance-authority";
export const inputVariant = cva(
  "flex w-full rounded-field border border-input shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background aria-invalid:border-destructive aria-invalid:focus-visible:ring-destructive dark:aria-invalid:border-red dark:aria-invalid:focus-visible:ring-red disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground disabled:border-input disabled:opacity-100",
  {
    variants: {
      density: {
        Small: "h-7 px-2 py-1 text-xs",
        Medium: "h-9 px-3 py-2 text-sm",
        Large: "h-11 px-4 py-3 text-base",
      },
    },
    defaultVariants: {
      density: "Medium",
    },
  },
);
