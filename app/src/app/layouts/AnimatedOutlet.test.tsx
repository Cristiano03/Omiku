import { act, render, screen, waitFor } from "@testing-library/react";
import { motion } from "motion/react";
import { createMemoryRouter, RouterProvider, useSearchParams } from "react-router";
import { expect, test } from "vitest";
import { screenContainer } from "../../design/motion";
import { AnimatedOutlet } from "./AnimatedOutlet";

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
