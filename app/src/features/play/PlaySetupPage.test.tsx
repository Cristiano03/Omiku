import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { expect, test } from "vitest";
import { PlaySetupPage } from "./PlaySetupPage";
import { dispatch } from "./store";

test("a friend keeps the seat until someone else is picked or the seat is freed", () => {
  dispatch({ type: "NEW_GAME", seats: [{ name: "You", me: true }, { name: "Ana", userId: "u1" }], startingLife: 40 });
  render(<QueryClientProvider client={new QueryClient()}><MemoryRouter><PlaySetupPage /></MemoryRouter></QueryClientProvider>);
  const ana = () => screen.getByRole("button", { name: /Ana/ });
  fireEvent.click(ana());
  fireEvent.click(ana()); // tapped again: nothing has changed
  expect(ana().textContent).toContain("Friend");
  fireEvent.click(ana());
  fireEvent.click(screen.getByRole("button", { name: "Free the seat" }));
  expect(screen.queryByText("Ana")).toBeNull();
});
