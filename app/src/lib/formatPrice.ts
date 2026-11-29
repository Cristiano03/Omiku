// Prices are euros (Cardmarket via Scryfall). UI is English: "€4.20". Unknown price = en dash.
const eur = new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR" });

export function formatPrice(amount: number | null | undefined): string {
  return amount == null || Number.isNaN(amount) ? "–" : eur.format(amount);
}

const eurWhole = new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
/** Whole euros for totals in small tiles ("€412"). */
export const formatPriceWhole = (amount: number) => eurWhole.format(Math.round(amount));
