"use client";

import * as React from "react";

/*
 * The exit of an overlay that is taken out of the tree while it is still open.
 *
 * Radix plays an exit only while the overlay is in the tree with `open` false. A view that draws
 * `{asking ? <RejectDialog open /> : null}` (to load a chunk late, to start a form afresh, or because
 * there is nothing to show without the thing it is about) removes the whole dialog in the commit that
 * closes it, so there was no closed state and the panel vanished from its resting place in one frame.
 *
 * `useOverlayExit` gives every such mount its exit, so that no view has to know about it: when the
 * panels of a `Dialog`, `AlertDialog` or `Sheet` leave the page still open, a copy of each stands where
 * it was, closed, plays the stylesheet's exit and is removed. A copy takes no press and no key, is not
 * read out, and runs none of the page's code. A panel that was closed first (`open` false, or an
 * `OverlayPresence` around it) has already played its own exit and leaves no copy.
 */

/** Marks the backdrop and the panel of one overlay, so they are found when their owner goes. */
const MARK = "data-overlay-exit";

/** The longest a copy stays when no `animationend` arrives (a hidden tab). The longest exit is 150 ms. */
const LIMIT_MS = 500;

interface Leaving {
  copy: HTMLElement;
  /** What a copy does not take with it: how far each part had been scrolled. */
  scrolled: Array<[Element, number, number]>;
}

/**
 * The copy stands where the panel was laid out, in pixels. The page's scroll bar comes back as the
 * overlay goes (the scroll lock goes with it), and a box anchored to the right edge or to the middle
 * would step aside by its width as it leaves. Transforms (the centring, a running enter) are not part
 * of these numbers, so they stay the stylesheet's.
 */
function pin(panel: HTMLElement, copy: HTMLElement): void {
  if (!panel.offsetWidth) return;
  Object.assign(copy.style, {
    left: `${panel.offsetLeft}px`,
    top: `${panel.offsetTop}px`,
    right: "auto",
    bottom: "auto",
    width: `${panel.offsetWidth}px`,
    height: `${panel.offsetHeight}px`,
    maxWidth: "none",
    maxHeight: "none",
    margin: "0",
  });
}

/*
 * The copy goes into the page right before the panel it stands for, while that one is still there, so
 * it is painted where that one was, however many other overlays are open and whichever of them go with
 * it. A place looked up later was wrong: the panel after a backdrop is gone by then, so the backdrop's
 * copy went to the end of the page, over its own panel and the panel left open beneath.
 */
function copyOf(panel: Element): Leaving {
  const copy = panel.cloneNode(true) as HTMLElement;
  const twins = [copy, ...copy.querySelectorAll("*")];
  const scrolled: Leaving["scrolled"] = [];
  [panel, ...panel.querySelectorAll("*")].forEach((element, index) => {
    const twin = twins[index];
    if (twin === undefined) return;
    if (element.scrollTop || element.scrollLeft) {
      scrolled.push([twin, element.scrollTop, element.scrollLeft]);
    }
    const tag = element.tagName;
    if (tag === "SELECT") {
      (twin as HTMLSelectElement).selectedIndex = (element as HTMLSelectElement).selectedIndex;
    }
    // A radio would join the group of the form that comes next, and a frame would load its page again.
    if (tag === "INPUT" && twin.getAttribute("type") === "radio") twin.removeAttribute("name");
    if (tag === "IFRAME") {
      twin.removeAttribute("src");
      twin.removeAttribute("srcdoc");
    }
    // An id names one thing in a page. A drawing's ids stay: its own parts point at them.
    if (element.namespaceURI !== "http://www.w3.org/2000/svg") twin.removeAttribute("id");
    // No part of a copy is a panel that could leave again.
    twin.removeAttribute(MARK);
  });
  pin(panel as HTMLElement, copy);
  copy.setAttribute("data-state", "closed");
  copy.setAttribute("aria-hidden", "true");
  copy.inert = true;
  copy.style.pointerEvents = "none";
  panel.parentNode?.insertBefore(copy, panel);
  return { copy, scrolled };
}

function play({ copy, scrolled }: Leaving): void {
  for (const [element, top, left] of scrolled) {
    element.scrollTop = top;
    element.scrollLeft = left;
  }
  // Only the box itself moves: what is inside it must not play its own enter a second time.
  for (const running of copy.getAnimations?.({ subtree: true }) ?? []) {
    if ((running.effect as KeyframeEffect | null)?.target !== copy) running.cancel();
  }
  // No stylesheet, or one with motion switched off (the story tests): there is nothing to wait for.
  const name = getComputedStyle(copy).animationName;
  if (!name || name === "none") {
    copy.remove();
    return;
  }
  const limit = window.setTimeout(() => copy.remove(), LIMIT_MS);
  copy.addEventListener("animationend", (event) => {
    if (event.target !== copy) return;
    window.clearTimeout(limit);
    copy.remove();
  });
}

function leave(id: string): void {
  // A page drawn without a browser (a server render, a unit test) has nothing to copy.
  if (typeof document === "undefined" || typeof document.querySelectorAll !== "function") return;
  const panels = [...document.querySelectorAll(`[${MARK}]`)];
  const mine = panels.filter(
    (panel) => panel.getAttribute(MARK) === id && panel.getAttribute("data-state") === "open",
  );
  if (mine.length === 0) return;
  // Copied now, while the panel is whole: what is inside it is taken down next.
  const copies = mine.map(copyOf);
  const standing = new Set(panels);
  queueMicrotask(() => {
    const unwanted =
      // Still in the page: React only ran the effect again (strict mode) or hid the tree (Suspense).
      mine.some((panel) => panel.isConnected) ||
      // Another overlay came with the same commit and took this one's place (a loading panel and
      // then the real one): two panels would cross each other.
      [...document.querySelectorAll(`[${MARK}]`)].some((panel) => !standing.has(panel));
    for (const leaving of copies) {
      if (unwanted) leaving.copy.remove();
      else play(leaving);
    }
  });
}

/**
 * Spread what this returns on the backdrop and on the panel of an overlay, from the component that
 * renders them (not from inside them): its cleanup then runs while both are still in the page.
 */
export function useOverlayExit(): { "data-overlay-exit": string } {
  const id = React.useId();
  React.useLayoutEffect(() => () => leave(id), [id]);
  return { [MARK]: id };
}
