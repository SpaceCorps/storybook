/**
 * Geist roles for app surfaces. Keep the classes literal for Tailwind's package scan.
 * Sizes and line heights follow the user's root size, independent of control density.
 * Use cn(role, className) so applications can override a single property.
 */
export const typeScale = {
  display: "text-4xl font-semibold tracking-[-0.03em] text-balance",
  heading: "text-[1.375rem] leading-[1.75rem] font-semibold tracking-[-0.02em] text-balance",
  section: "text-lg leading-[1.625rem] font-semibold tracking-[-0.015em] text-balance",
  title: "text-base font-semibold tracking-[-0.01em] text-balance",
  body: "text-sm font-normal text-pretty",
  label: "text-sm font-medium tabular-nums",
  caption: "text-xs font-normal tracking-[0.005em] tabular-nums",
  numeric: "text-2xl font-semibold tracking-[-0.015em] tabular-nums",
  code: "font-mono text-xs font-normal",
} as const;
