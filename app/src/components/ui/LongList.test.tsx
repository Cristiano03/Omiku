import { act, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, expect, test, vi } from "vitest";
import { LongList } from "./LongList";

afterEach(() => vi.unstubAllGlobals());

test("draws a page at a time and is as long as before when you come back", () => {
  let reach = () => {};
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(private cb: (e: unknown[]) => void) {}
      observe(target: Element) {
        reach = () => this.cb([{ target, isIntersecting: true }]);
      }
      unobserve() {}
      disconnect() {}
    },
  );
  const items = Array.from({ length: 100 }, (_, i) => i);
  const list = (
    <MemoryRouter initialEntries={[{ pathname: "/", key: "entry" }]}>
      <LongList name="cards" items={items}>
        {(i) => <p key={i}>row</p>}
      </LongList>
    </MemoryRouter>
  );
  const first = render(list);
  expect(screen.getAllByText("row")).toHaveLength(60);
  act(() => reach());
  expect(screen.getAllByText("row")).toHaveLength(100);
  first.unmount();
  render(list);
  expect(screen.getAllByText("row")).toHaveLength(100);
});
