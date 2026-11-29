import { ManaSymbol, parseManaCost } from "../../components/mana/ManaSymbol";

/** Rules text with {W} {2}… drawn as mana symbols. Symbols we don't draw ({T}, {X}, hybrid) stay as text. */
export function OracleLine({ text }: { text: string }) {
  return (
    <p>
      {text.split(/(\{[^}]+\})/).map((part, i) => {
        const symbols = /^\{(\d|[WUBRGC])\}$/.test(part) ? parseManaCost(part) : [];
        return symbols.length === 1 ? <ManaSymbol key={i} symbol={symbols[0]} size={15} title={part} /> : part;
      })}
    </p>
  );
}
