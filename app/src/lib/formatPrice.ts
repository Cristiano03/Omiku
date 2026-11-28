// Prices are euros (Cardmarket via Scryfall). UI is English: "€4.20". Unknown price = en dash.
const eur = new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR" });

export function formatPrice(amount: number | null | undefined): string {
  return amount == null || Number.isNaN(amount) ? "–" : eur.format(amount);
}
