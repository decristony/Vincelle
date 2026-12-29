import type { HttpTypes } from "@medusajs/types"

type Product = HttpTypes.StoreProduct

/** Preço do produto = menor preço calculado entre as variantes (com promoção, se houver). */
export function priceOf(p: Product) {
  let best: { amount: number; original: number; currency: string } | null = null
  for (const v of p.variants ?? []) {
    const c = v.calculated_price
    if (c?.calculated_amount == null) continue
    const amount = Number(c.calculated_amount)
    if (!best || amount < best.amount) {
      best = { amount, original: Number(c.original_amount ?? amount), currency: c.currency_code ?? "brl" }
    }
  }
  return best
}

export function inStock(v: NonNullable<Product["variants"]>[number]) {
  return !v.manage_inventory || v.allow_backorder || (v.inventory_quantity ?? 0) > 0
}
