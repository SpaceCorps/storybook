import { render } from "@testing-library/react";
import { describe, expect, it } from "vite-plus/test";
import "@testing-library/jest-dom";

import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";

function Asking({ asking }: { asking: boolean }) {
  return asking ? (
    <Dialog open>
      <DialogContent>
        <DialogTitle>Reject</DialogTitle>
        <DialogDescription>Why?</DialogDescription>
      </DialogContent>
    </Dialog>
  ) : null;
}

describe("overlay exit", () => {
  it("leaves a closed, inert copy of a dialog that is unmounted while open", () => {
    const added: HTMLElement[] = [];
    const watcher = new MutationObserver((records) => {
      for (const record of records) {
        for (const node of record.addedNodes) {
          if (node instanceof HTMLElement && node.getAttribute("aria-hidden") === "true") {
            added.push(node);
          }
        }
      }
    });
    watcher.observe(document.body, { childList: true, subtree: true });
    const view = render(<Asking asking />);
    expect(document.querySelector("[role=dialog]")).not.toBeNull();
    view.rerender(<Asking asking={false} />);
    return Promise.resolve().then(() => {
      watcher.disconnect();
      // One copy for the backdrop and one for the panel, closed and not interactive.
      const copies = added.filter((node) => node.getAttribute("data-state") === "closed");
      expect(copies.length).toBeGreaterThanOrEqual(2);
      expect(copies.every((node) => node.inert)).toBe(true);
    });
  });
});
