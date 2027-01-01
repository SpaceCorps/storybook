import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vite-plus/test";

import { AppShell } from "../src/components/ui/app-shell";
import { Sidebar, SidebarProvider } from "../src/components/ui/sidebar";

const forget = () => {
  document.cookie = "sidebar:state=; path=/; max-age=0";
};
// The test DOM has no media queries; a wide screen matches none of them.
beforeEach(() => {
  vi.stubGlobal("matchMedia", () => ({
    matches: false,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
});
afterEach(() => {
  forget();
  vi.unstubAllGlobals();
});

const state = (container: HTMLElement) =>
  container.querySelector("[data-state]")?.getAttribute("data-state");
const shell = (
  <AppShell brandName="Acme" nav={[]}>
    page
  </AppShell>
);

it("starts as it was left on the last visit", () => {
  forget();
  const first = render(shell);
  expect(state(first.container)).toBe("expanded");
  fireEvent.click(screen.getAllByRole("button", { name: /sidebar/i })[0]);
  expect(state(first.container)).toBe("collapsed");
  first.unmount();
  expect(state(render(shell).container)).toBe("collapsed");
});

it("starts as told when it should not remember", () => {
  document.cookie = "sidebar:state=false; path=/";
  const { container } = render(
    <SidebarProvider remember={false}>
      <Sidebar collapsible="icon">side</Sidebar>
    </SidebarProvider>,
  );
  expect(state(container)).toBe("expanded");
});
