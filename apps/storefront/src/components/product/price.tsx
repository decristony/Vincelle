import { discountPercent, formatMoney } from "@/lib/format"

/** Preço com "de/por" quando há promoção. O texto diz o preço antigo para leitor de tela. */
export function Price({ amount, original, currency = "brl", size = "md" }: { amount: number; original?: number; currency?: string; size?: "md" | "lg" }) {
  const off = discountPercent(original, amount)
  return (
    <p className={`flex flex-wrap items-baseline gap-x-2 ${size === "lg" ? "text-2xl" : ""}`}>
      {off > 0 && (
        <>
          <span className="sr-only">De</span>
          <s className="text-muted text-[0.85em]">{formatMoney(original, currency)}</s>
          <span className="sr-only">por</span>
        </>
      )}
      <span className="font-semibold">{formatMoney(amount, currency)}</span>
      {off > 0 && <span className="bg-accent text-on-accent rounded-btn px-1.5 py-0.5 text-xs font-semibold">-{off}%</span>}
    </p>
  )
}
