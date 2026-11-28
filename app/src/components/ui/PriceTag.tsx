import { formatPrice } from "../../lib/formatPrice";
import s from "./bits.module.css";

/** Compact price pill, translucent because it sits over art. */
export function PriceTag({ amount }: { amount: number | null }) {
  return <span className={`${s.price} t-body-s`}>{formatPrice(amount)}</span>;
}
