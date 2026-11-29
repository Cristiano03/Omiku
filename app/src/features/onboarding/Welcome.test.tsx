import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { describe, expect, it } from "vitest";
import { Home } from "../home/Home";
import { Welcome } from "./Welcome";

const routes = [
  { path: "/", element: <Home /> },
  { path: "/welcome", element: <Welcome /> },
];

describe("first run", () => {
  it("checks the sign-up form before calling the server", async () => {
    render(<RouterProvider router={createMemoryRouter(routes, { initialEntries: ["/welcome?mode=signup"] })} />);
    await userEvent.type(screen.getByLabelText("Email"), "not-an-email");
    await userEvent.type(screen.getByLabelText("Password"), "short");
    await userEvent.click(screen.getByRole("button", { name: "Create account" }));
    expect(screen.getByText("Enter your email.")).toBeInTheDocument();
    expect(screen.getByText("Use at least 8 characters.")).toBeInTheDocument();
  });

  it("Continue without an account opens Home · Guest", async () => {
    const router = createMemoryRouter(routes, { initialEntries: ["/welcome"] });
    render(<RouterProvider router={router} />);
    await userEvent.click(screen.getByRole("button", { name: "Continue without an account" }));
    expect(router.state.location.pathname).toBe("/");
    expect(await screen.findByText("Bring your collection in")).toBeInTheDocument();
    expect(localStorage.getItem("omiku.guest")).toBe("1");
  });
});
