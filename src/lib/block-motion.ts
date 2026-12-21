"use client";

import { useCallback, useLayoutEffect, useState, type Ref, type RefCallback } from "react";

/** The keyframes of the two blocks that expand (`styles/motion.css`). */
const KEYFRAMES = /^(collapsible|accordion)-(down|up)$/;

/** A shut box, as an opening starts. */
const SHUT = { height: "0px", opacity: "0" };

/**
 * What the keyframes of a block that expands cannot do, watched on its content box until the
 * returned function is called.
 *
 * Radix restarts them on every press, from nothing or from the whole height, so a press in the
 * middle of a move made the box jump: the new animation starts where the box was last seen.
 *
 * A closing box stays in the page until its exit ends. It is `inert` for that long, so neither Tab
 * nor a click lands in something that is leaving.
 */
export function watchBlock(box: HTMLElement): () => void {
  // A test's fake DOM lays nothing out and animates nothing.
  if (typeof ResizeObserver !== "function" || typeof box.getAnimations !== "function") {
    return () => {};
  }
  /** What is on screen: not known until the box was measured, unless it is shut. */
  let seen = box.hidden ? SHUT : undefined;
  // Called once for every frame in which the height moves.
  const size = new ResizeObserver(() => {
    seen = box.hidden
      ? SHUT
      : { height: `${box.offsetHeight}px`, opacity: getComputedStyle(box).opacity };
  });
  // Called after Radix has changed the box and before the next frame is drawn.
  const state = new MutationObserver((changes) => {
    box.toggleAttribute("inert", box.getAttribute("data-state") === "closed" && !box.hidden);
    if (box.hidden) seen = SHUT;
    if (!seen || !changes.some((change) => change.attributeName === "data-state")) return;
    for (const animation of box.getAnimations()) {
      if (!KEYFRAMES.test((animation as CSSAnimation).animationName)) continue;
      const effect = animation.effect as KeyframeEffect;
      const [from, ...rest] = effect.getKeyframes();
      effect.setKeyframes([{ ...from, ...seen }, ...rest]);
    }
  });
  size.observe(box);
  state.observe(box, { attributeFilter: ["data-state", "hidden"] });
  return () => {
    size.disconnect();
    state.disconnect();
  };
}

/** Give `box` to the caller's ref; the returned function takes it back. */
function lend<T>(ref: Ref<T> | undefined, box: T): () => void {
  if (typeof ref === "function") {
    const cleanup = ref(box);
    return typeof cleanup === "function" ? () => void cleanup() : () => void ref(null);
  }
  if (!ref) return () => {};
  ref.current = box;
  return () => {
    ref.current = null;
  };
}

/**
 * The ref of a block's content box: the caller's `ref`, and `watchBlock` unless `watch` is off.
 * The watch is keyed on the box, not on the ref: a caller's new ref on the press that turns the
 * block would otherwise start a new watch after the box has already changed.
 */
export function useBlockRef<T extends HTMLElement>(
  ref: Ref<T> | undefined,
  watch = true,
): RefCallback<T> {
  const [box, setBox] = useState<T | null>(null);
  useLayoutEffect(() => (box && watch ? watchBlock(box) : undefined), [box, watch]);
  return useCallback(
    (node: T | null) => {
      if (!node) return;
      setBox(node);
      return lend(ref, node);
    },
    [ref],
  );
}
