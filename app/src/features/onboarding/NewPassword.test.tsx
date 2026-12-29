import type { AuthChangeEvent, Session } from "@supabase/supabase-js";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { beforeEach, expect, it, vi } from "vitest";

const auth = vi.hoisted(() => ({ emit: (() => undefined) as (e: AuthChangeEvent, s: Session | null) => void, updateUser: vi.fn() }));
vi.mock("../../services/omiku/client", async (original) => ({
  ...(await original<typeof import("../../services/omiku/client")>()),
  supabase: { auth: { onAuthStateChange: (cb: typeof auth.emit) => (auth.emit = cb), updateUser: auth.updateUser } },
}));
import { NewPassword } from "./NewPassword";

function open(session: Session | null) {
  const router = createMemoryRouter(
    [{ path: "/new-password", element: <NewPassword /> }, { path: "/", element: <p>Home</p> }, { path: "/welcome", element: <p>Log in</p> }],
    { initialEntries: ["/new-password"] },
  );
  render(<RouterProvider router={router} />);
  act(() => auth.emit("INITIAL_SESSION", session));
}
const session = { user: { id: "me" } } as Session;

beforeEach(() => auth.updateUser.mockReset());

it("saves the new password and opens Home", async () => {
  auth.updateUser.mockResolvedValue({ error: null });
  open(session);
  await userEvent.type(screen.getByLabelText("New password"), "short");
  await userEvent.click(screen.getByRole("button", { name: "Save password" }));
  expect(screen.getByText("Use at least 8 characters.")).toBeInTheDocument();
  expect(auth.updateUser).not.toHaveBeenCalled();

  await userEvent.type(screen.getByLabelText("New password"), "-but-longer");
  await userEvent.click(screen.getByRole("button", { name: "Save password" }));
  expect(auth.updateUser).toHaveBeenCalledWith({ password: "short-but-longer" });
  expect(await screen.findByText("Home")).toBeInTheDocument();
});

it("says why the old password is refused", async () => {
  auth.updateUser.mockResolvedValue({ error: new Error("New password should be different from the old password.") });
  open(session);
  await userEvent.type(screen.getByLabelText("New password"), "same-as-before");
  await userEvent.click(screen.getByRole("button", { name: "Save password" }));
  expect(await screen.findByText("Choose a password different from the old one.")).toBeInTheDocument();
});

it("an expired link leads back to log in", async () => {
  open(null);
  await userEvent.click(screen.getByRole("button", { name: "Go to log in" }));
  expect(await screen.findByText("Log in")).toBeInTheDocument();
});
