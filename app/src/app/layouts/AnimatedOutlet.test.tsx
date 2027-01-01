import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { motion } from "motion/react";
import { useEffect } from "react";
import { createMemoryRouter, RouterProvider, useParams, useSearchParams } from "react-router";
import { afterEach, expect, test, vi } from "vitest";
import { screenContainer } from "../../design/motion";
import { AnimatedOutlet } from "./AnimatedOutlet";
import { AppLayout, MAIN_PLACE } from "./AppLayout";
import { Screen } from "./Screen";

function Decks() {
  const open = useSearchParams()[0].get("deck") ?? "first";
  return (
    <motion.main key={open} variants={screenContainer} initial="initial" animate="animate" exit="exit">
      Deck {open}
    </motion.main>
  );
}

test("leaving a screen with an open pane shows the next screen", async () => {
  const router = createMemoryRouter(
    [{ element: <AnimatedOutlet />, children: [{ path: "/decks", element: <Decks /> }, { path: "/friends", element: <p>Friends</p> }] }],
    { initialEntries: ["/decks?deck=2"] },
  );
  render(<RouterProvider router={router} />);
  expect(screen.getByText("Deck 2")).toBeTruthy();
  await act(() => router.navigate("/friends"));
  expect(screen.queryByText("Deck first")).toBeNull();
  await waitFor(() => expect(screen.getByText("Friends")).toBeTruthy());
});

test("swiping to the next card keeps the card page mounted", async () => {
  const mounted = vi.fn();
  function CardPage() {
    useEffect(mounted, []);
    return <p>Card {useParams().id}</p>;
  }
  const router = createMemoryRouter([{ element: <AnimatedOutlet />, children: [{ path: "/card/:id", element: <CardPage /> }] }], { initialEntries: ["/card/a"] });
  render(<RouterProvider router={router} />);
  await act(() => router.navigate("/card/b", { replace: true }));
  expect(screen.getByText("Card b")).toBeTruthy();
  expect(mounted).toHaveBeenCalledTimes(1);
});

afterEach(() => {
  vi.restoreAllMocks();
  Reflect.deleteProperty(Element.prototype, "animate");
});

test("going back before a screen has left shows it again", async () => {
  // jsdom has no Web Animations: these only remember whether they still hold their last frame.
  const held = new Map<object, Element>();
  Element.prototype.animate = function (this: Element, _frames: unknown, options: KeyframeAnimationOptions) {
    const animation = { cancel: () => held.delete(animation) };
    if (options.fill === "both") held.set(animation, this);
    return animation as unknown as Animation;
  } as typeof Element.prototype.animate;
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue({ top: 10, bottom: 50 } as DOMRect);
  const page = (text: string) => <Screen><div><p>{text}</p></div></Screen>;
  const router = createMemoryRouter([{ element: <AnimatedOutlet />, children: [{ path: "/a", element: page("A") }, { path: "/b", element: page("B") }] }], { initialEntries: ["/a"] });
  render(<RouterProvider router={router} />);
  await act(() => router.navigate("/b"));
  expect(held.size).toBeGreaterThan(0);
  await act(() => router.navigate(-1));
  expect(screen.getByText("A")).toBeTruthy();
  expect(held.size).toBe(0);
});

test("Back finds the scroll position even after a filter changed the address", async () => {
  let y = 0;
  vi.spyOn(window, "scrollY", "get").mockImplementation(() => y);
  vi.spyOn(document.documentElement, "scrollTop", "set").mockImplementation((v) => void (y = v));
  const router = createMemoryRouter([{ element: <AnimatedOutlet />, children: [{ path: "/a", element: <p>A</p> }, { path: "/b", element: <p>B</p> }] }], { initialEntries: ["/a"] });
  render(<RouterProvider router={router} />);
  y = 700;
  fireEvent.scroll(window);
  await act(() => router.navigate("/a?tab=decks", { replace: true }));
  await act(() => router.navigate("/b"));
  await waitFor(() => screen.getByText("B"));
  expect(y).toBe(0);
  await act(() => router.navigate(-1));
  await waitFor(() => screen.getByText("A"));
  expect(y).toBe(700);
});

test("the action fan left open is closed when a main place comes back", async () => {
  const router = createMemoryRouter(
    [{ element: <AppLayout />, children: [{ path: "/", handle: MAIN_PLACE, element: <p>Main</p> }, { path: "/deck/1", element: <p>Detail</p> }] }],
    { initialEntries: ["/"] },
  );
  const { container } = render(<QueryClientProvider client={new QueryClient()}><RouterProvider router={router} /></QueryClientProvider>);
  fireEvent.click(container.querySelector("button[aria-expanded]")!);
  expect(screen.getByRole("menu")).toBeTruthy();
  await act(() => router.navigate("/deck/1"));
  await waitFor(() => screen.getByText("Detail"));
  await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
  await act(() => router.navigate("/"));
  await waitFor(() => screen.getByText("Main"));
  expect(screen.queryByRole("menu")).toBeNull();
});
