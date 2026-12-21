import * as React from "react";
import * as TabsPrimitive from "@radix-ui/react-tabs";

import { cn } from "@/lib/utils";
import { useTabsListScroll } from "./tabs-scroll";

/*
 * Every tab set renders through the Radix primitives, which give the tablist a roving tabindex,
 * arrow/Home/End keys, ids and `aria-controls`/`aria-labelledby` between a tab and its panel, and a
 * focusable panel. An earlier hand-rolled default had none of those: Tab visited every trigger,
 * arrows did nothing, and the panel pointed at an id nothing carried.
 */

interface TabsContextType {
  value?: string;
  onValueChange?: (value: string) => void;
}

const TabsContext = React.createContext<TabsContextType>({});

type TabsProps = React.ComponentPropsWithoutRef<typeof TabsPrimitive.Root> & {
  /** @deprecated Radix is always used; the prop is accepted so existing callers keep compiling. */
  useRadix?: boolean;
};

const Tabs = React.forwardRef<React.ElementRef<typeof TabsPrimitive.Root>, TabsProps>(
  (
    {
      value: controlledValue,
      defaultValue,
      onValueChange,
      className,
      children,
      useRadix: _useRadix,
      ...props
    },
    ref,
  ) => {
    const [uncontrolledValue, setUncontrolledValue] = React.useState(defaultValue);
    const value = controlledValue !== undefined ? controlledValue : uncontrolledValue;
    const handleValueChange = React.useCallback(
      (newValue: string) => {
        if (controlledValue === undefined) {
          setUncontrolledValue(newValue);
        }
        onValueChange?.(newValue);
      },
      [controlledValue, onValueChange],
    );
    const context = React.useMemo(
      () => ({ value, onValueChange: handleValueChange }),
      [value, handleValueChange],
    );

    return (
      <TabsContext.Provider value={context}>
        <TabsPrimitive.Root
          ref={ref}
          // Always controlled from here, so Radix never switches modes when the first tab is picked.
          value={value ?? ""}
          onValueChange={handleValueChange}
          // `min-w-0`, as on Card: a tab set is often a flex or grid item, and without it the automatic
          // minimum size would let a long list of tabs stretch the item (and the page) instead of
          // scrolling inside the list.
          className={cn("min-w-0", className)}
          {...props}
        >
          {children}
        </TabsPrimitive.Root>
      </TabsContext.Provider>
    );
  },
);
Tabs.displayName = "Tabs";

type TabsListProps = React.ComponentPropsWithoutRef<typeof TabsPrimitive.List> & {
  /** @deprecated Radix is always used; the prop is accepted so existing callers keep compiling. */
  useRadix?: boolean;
};

/*
 * The list is a segmented control: a hairline outline round a surface, the tabs inset in it.
 *
 * - Geometry. A 1px border and 4px of padding are 5px from the edge to a tab, and the tab's radius is
 *   the list's minus those 5px, so the two curves are concentric. The padding is not decoration: the
 *   list scrolls, a scroller clips at its padding box, and a focus ring reaches 4px out of a tab
 *   (2px offset, 2px ring), so anything less would shave the ring. Pixel values rather than the
 *   spacing scale, which is fractional here (0.27rem) and would put the tab's edges between pixels.
 *   The ring's offset is the list's own surface (`ring-offset-card`): the page colour would show as
 *   a dark halo in dark, where a card is a step above the page.
 * - Fill. Hover and selection are tints of the foreground, not a fill from muted/accent/secondary:
 *   each of those is the colour of some surface a list gets put on (a muted panel, a sidebar), and
 *   there the selected tab vanished into it. A tint reads the same on all of them.
 * - Overflow. Tabs that do not fit scroll inside the list; `max-w-full` is what stops them widening
 *   it, and so their parent. The scrollbar is hidden (it would double the height) and the list stays
 *   scrollable by touch, trackpad, shift+wheel and by focusing a tab. The plain vertical wheel is
 *   left to the page: turning it sideways would trap page scroll whenever the pointer crossed the
 *   list. The list snaps to a tab start, so the side you scrolled towards never rests on a half-cut
 *   tab (the far side always does: that is what says there is more). `scroll-px` is the margin a
 *   tab is brought to and the same as the fade, so a revealed tab is clear of it.
 * - Fade. `data-overflow-left/right` are set only while there is more content that way, so a list
 *   that fits has no mask at all, and neither has the end you are at. The mask is on the list, not a
 *   gradient laid over it: it needs no colour (the surface may be anything), and a mask never takes a
 *   click from the tab under it. Its first layer is the fade; the other two draw the border ring, so
 *   the outline stays whole while what is inside it fades. An engine without `mask-composite` (before
 *   Chrome 120) paints the ring and everything else opaque: no fade, and nothing else lost.
 * - `justify-center-safe`: plain `justify-center` leaves the start of an overflowing list unreachable.
 * - A vertical list is not a scroller (see `data-[orientation=vertical]:overflow-visible`).
 */
/*
 * The selected tab's tint is one highlight that travels: it slides to the tab that is picked (200 ms
 * on the travel curve, 1 ms under reduced motion) instead of fading out on one tab and in on the
 * next, so a change of section reads as one move in a direction.
 *
 * The highlight is laid over the selected tab from its measured box, behind the tabs' text. Until it
 * has a box to take (before the first layout, on the server, a tab inside a positioned wrapper) the
 * selected tab paints the tint itself, as it always did: `--tabs-active-tint` is that tint, and the
 * list clears it only once the highlight stands in for it. The first placement does not animate.
 * Forced colours hide the highlight; the selected tab's underline is the cue there.
 */
function useTabsIndicator(listRef: React.RefObject<HTMLDivElement | null>) {
  const indicatorRef = React.useRef<HTMLSpanElement | null>(null);
  const placeRef = React.useRef<(() => void) | null>(null);
  const watchRef = React.useRef<(() => void) | null>(null);

  // Before the paint, so the tab never shows its own tint under the highlight.
  React.useLayoutEffect(() => {
    const list = listRef.current;
    const mark = indicatorRef.current;
    if (!list || !mark) return;
    let placed = false;
    let frame = 0;

    const place = () => {
      const tab = list.querySelector<HTMLElement>('[role="tab"][data-state="active"]');
      if (!tab || tab.offsetParent !== list || !tab.offsetWidth || !tab.offsetHeight) {
        placed = false;
        mark.style.display = "";
        list.style.removeProperty("--tabs-active-tint");
        return;
      }
      if (!placed) {
        // Neither the highlight nor the tab's own tint, which it replaces, animates the handover.
        mark.style.transitionProperty = "none";
        tab.style.transitionProperty = "none";
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(() => {
          mark.style.transitionProperty = "";
          tab.style.transitionProperty = "";
        });
      }
      mark.style.width = `${tab.offsetWidth}px`;
      mark.style.height = `${tab.offsetHeight}px`;
      mark.style.translate = `${tab.offsetLeft}px ${tab.offsetTop}px`;
      mark.style.display = "block";
      list.style.setProperty("--tabs-active-tint", "transparent");
      placed = true;
    };

    placeRef.current = place;
    place();
    const mutations = new MutationObserver((records) => {
      if (records.some((record) => record.type === "childList")) watchRef.current?.();
      place();
    });
    mutations.observe(list, {
      attributes: true,
      attributeFilter: ["data-state"],
      childList: true,
      characterData: true,
      subtree: true,
    });
    return () => {
      placeRef.current = null;
      cancelAnimationFrame(frame);
      mutations.disconnect();
      mark.style.display = "";
      list.style.removeProperty("--tabs-active-tint");
    };
  }, [listRef]);

  // A tab moves when the list's box changes and when any tab does (a font that arrives late, a
  // label that changes), so both are watched; tabs that come and go are picked up as they do.
  React.useEffect(() => {
    const list = listRef.current;
    if (!list || typeof ResizeObserver === "undefined") return;
    const resizes = new ResizeObserver(() => placeRef.current?.());
    const watch = () => {
      resizes.disconnect();
      resizes.observe(list);
      list.querySelectorAll('[role="tab"]').forEach((tab) => resizes.observe(tab));
    };
    watchRef.current = watch;
    watch();
    return () => {
      watchRef.current = null;
      resizes.disconnect();
    };
  }, [listRef]);

  return indicatorRef;
}

const TabsList = React.forwardRef<React.ElementRef<typeof TabsPrimitive.List>, TabsListProps>(
  ({ className, useRadix: _useRadix, onFocus, children, ...props }, ref) => {
    const listRef = React.useRef<HTMLDivElement | null>(null);
    const setRefs = React.useCallback(
      (node: HTMLDivElement | null) => {
        listRef.current = node;
        if (typeof ref === "function") ref(node);
        else if (ref) ref.current = node;
      },
      [ref],
    );
    const { edges, onFocus: revealFocused } = useTabsListScroll(
      listRef,
      React.useContext(TabsContext).value,
    );
    const indicatorRef = useTabsIndicator(listRef);

    return (
      <TabsPrimitive.List
        ref={setRefs}
        data-overflow-left={edges.left ? "" : undefined}
        data-overflow-right={edges.right ? "" : undefined}
        className={cn(
          "relative isolate inline-flex h-9 max-w-full items-center justify-center-safe rounded-box border border-border bg-card p-[4px] text-muted-foreground",
          "overflow-x-auto overflow-y-hidden overscroll-x-contain snap-x snap-mandatory [--tabs-fade:1.5rem] scroll-px-(--tabs-fade) [scrollbar-width:none] [&::-webkit-scrollbar]:hidden data-[orientation=vertical]:overflow-visible",
          "[--tabs-mask:linear-gradient(to_right,transparent,#000_var(--tabs-fade-left,0px),#000_calc(100%_-_var(--tabs-fade-right,0px)),transparent)]",
          "data-[overflow-left]:[--tabs-fade-left:var(--tabs-fade)] data-[overflow-right]:[--tabs-fade-right:var(--tabs-fade)]",
          "[&:is([data-overflow-left],[data-overflow-right])]:[mask-clip:padding-box,padding-box,border-box] [&:is([data-overflow-left],[data-overflow-right])]:[mask-composite:add,exclude,add] [&:is([data-overflow-left],[data-overflow-right])]:[mask-image:var(--tabs-mask),linear-gradient(#000,#000),linear-gradient(#000,#000)] [&:is([data-overflow-left],[data-overflow-right])]:[mask-origin:padding-box,padding-box,border-box]",
          className,
        )}
        onFocus={(event) => {
          onFocus?.(event);
          revealFocused(event);
        }}
        {...props}
      >
        {children}
        <span
          ref={indicatorRef}
          aria-hidden="true"
          data-slot="tabs-indicator"
          className="pointer-events-none absolute left-0 top-0 -z-10 hidden rounded-[calc(var(--radius-boxes)-5px)] bg-foreground/10 transition-[translate,width,height] duration-(--motion-base) ease-in-out-snap forced-colors:bg-transparent"
        />
      </TabsPrimitive.List>
    );
  },
);
TabsList.displayName = "TabsList";

type TabsTriggerProps = React.ComponentPropsWithoutRef<typeof TabsPrimitive.Trigger> & {
  /** @deprecated Radix is always used; the prop is accepted so existing callers keep compiling. */
  useRadix?: boolean;
};

const TabsTrigger = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.Trigger>,
  TabsTriggerProps
>(
  (
    {
      className,
      value,
      useRadix: _useRadix,
      onClick,
      onMouseDown,
      onMouseUp,
      onKeyDown,
      onFocus,
      onBlur,
      disabled,
      ...props
    },
    ref,
  ) => {
    const context = React.useContext(TabsContext);
    // Radix asks for a tab on mousedown, on focus and on Enter/Space. A parent that has not applied
    // the change by the time the click lands (a router, a "discard changes?" prompt) would then be
    // asked again for the same gesture, so remember which of those already asked.
    const pressed = React.useRef(false);
    const keyed = React.useRef(false);

    return (
      <TabsPrimitive.Trigger
        ref={ref}
        value={value}
        disabled={disabled}
        className={cn(
          "inline-flex snap-start items-center justify-center self-stretch whitespace-nowrap rounded-[calc(var(--radius-boxes)-5px)] px-4 data-[orientation=vertical]:py-2 text-sm font-medium ring-offset-card press hover:bg-foreground/5 hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 data-[state=active]:bg-[var(--tabs-active-tint,color-mix(in_oklab,var(--foreground)_10%,transparent))] data-[state=active]:text-foreground forced-colors:data-[state=active]:underline forced-colors:data-[state=active]:decoration-2 forced-colors:data-[state=active]:underline-offset-4",
          className,
        )}
        onMouseDown={(event) => {
          onMouseDown?.(event);
          // The same test Radix applies before it selects.
          if (!event.defaultPrevented && !disabled && event.button === 0 && !event.ctrlKey) {
            pressed.current = true;
            // Radix focuses the trigger from this handler with a script call, which Chromium reads as the
            // keyboard's, drawing the focus ring on every mouse press. Focusing first as a pointer does
            // leaves Radix's call nothing to change; Tab and the arrow keys still show the ring.
            event.currentTarget.focus({ focusVisible: false } as FocusOptions);
          }
        }}
        onMouseUp={(event) => {
          onMouseUp?.(event);
          pressed.current = false;
        }}
        onFocus={(event) => {
          onFocus?.(event);
          // The focus a press brings is part of the press, which Radix already acted on. Cancelling
          // it here keeps Radix from asking a second time.
          if (pressed.current) event.preventDefault();
        }}
        onBlur={(event) => {
          onBlur?.(event);
          pressed.current = false;
          keyed.current = false;
        }}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          if (
            !event.defaultPrevented &&
            !disabled &&
            (event.key === "Enter" || event.key === " ")
          ) {
            keyed.current = true;
          }
        }}
        onClick={(event) => {
          onClick?.(event);
          const keyAlreadyAsked = keyed.current;
          keyed.current = false;
          // Radix selects on mousedown, focus and Enter/Space. A bare click, which is all that
          // assistive technology and `element.click()` send, would otherwise select nothing. It is
          // told apart from the click that ends a press (`detail` counts the presses) and from the
          // one Enter or Space turns into.
          if (event.defaultPrevented || disabled || keyAlreadyAsked || event.detail > 0) return;
          if (context.value !== value) context.onValueChange?.(value);
        }}
        {...props}
      />
    );
  },
);
TabsTrigger.displayName = "TabsTrigger";

type TabsContentProps = React.ComponentPropsWithoutRef<typeof TabsPrimitive.Content> & {
  /** @deprecated Radix is always used; the prop is accepted so existing callers keep compiling. */
  useRadix?: boolean;
};

const TabsContent = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.Content>,
  TabsContentProps
>(({ className, useRadix: _useRadix, ...props }, ref) => (
  <TabsPrimitive.Content
    ref={ref}
    className={cn(
      "mt-2 ring-offset-background focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
      className,
    )}
    {...props}
  />
));
TabsContent.displayName = "TabsContent";

export { Tabs, TabsList, TabsTrigger, TabsContent };
