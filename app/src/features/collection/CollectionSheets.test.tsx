import { QueryClientProvider } from "@tanstack/react-query";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { queryClient } from "../../app/queryClient";
import yuriko from "../../test/fixtures/scryfall/card-yuriko.json";
import { toCard } from "../../services/scryfall/mappers";
import { scryfallCard } from "../../services/scryfall/schemas";
import { CollectionSheets } from "./CollectionSheets";
import { setSheet } from "./sheetStore";

const addCopies = vi.fn().mockResolvedValue(undefined);
vi.mock("../../services/omiku/collection", async (orig) => ({ ...(await orig()), addCopies: (...a: unknown[]) => addCopies(...a) }));

describe("Add copy sheet", () => {
  beforeEach(() => addCopies.mockClear());

  it("saves the chosen printing, finish, condition, language and quantity", async () => {
    const card = toCard(scryfallCard.parse(yuriko));
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <CollectionSheets />
        </MemoryRouter>
      </QueryClientProvider>,
    );
    act(() => setSheet({ kind: "add", card }));
    expect(await screen.findByRole("dialog")).toHaveTextContent("Add to collection");
    const user = userEvent.setup();
    if (card.finishes.includes("foil")) await user.click(screen.getByRole("radio", { name: "Foil" }));
    await user.click(screen.getByRole("button", { name: "EX" }));
    await user.click(screen.getByRole("button", { name: "Italian" }));
    await user.click(screen.getByRole("button", { name: "Increase" }));
    await user.click(screen.getByRole("button", { name: "Add 2 copies" }));
    expect(addCopies).toHaveBeenCalledWith({
      printingId: card.id,
      qty: 2,
      lang: "it",
      finish: card.finishes.includes("foil") ? "foil" : "nonfoil",
      condition: "EX",
    });
  });
});
