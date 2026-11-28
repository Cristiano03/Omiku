import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { describe, expect, it, vi } from "vitest";
import { BottomNav } from "./BottomNav";

describe("BottomNav", () => {
  it("marks only the active tab as the current page", () => {
    render(<BottomNav active="decks" fanOpen={false} onToggleFan={() => {}} />, { wrapper: MemoryRouter });
    expect(screen.getByRole("link", { name: "Decks" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Home" })).not.toHaveAttribute("aria-current");
  });

  it("names the action button by its state", async () => {
    const onToggle = vi.fn();
    const { rerender } = render(<BottomNav active="none" fanOpen={false} onToggleFan={onToggle} />, { wrapper: MemoryRouter });
    await userEvent.click(screen.getByRole("button", { name: "Add" }));
    expect(onToggle).toHaveBeenCalledOnce();
    rerender(<BottomNav active="none" fanOpen onToggleFan={onToggle} />);
    expect(screen.getByRole("button", { name: "Close" })).toHaveAttribute("aria-expanded", "true");
  });
});
