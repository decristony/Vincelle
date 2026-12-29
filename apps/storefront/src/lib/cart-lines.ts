import type { Line } from "@/components/cart/line-item"
import type { Cart } from "./medusa/cart"

/** Itens do carrinho na ordem em que entraram, prontos para a tela. */
export function cartLines(cart: Cart | null): Line[] {
  return [...(cart?.items ?? [])]
    .sort((a, b) => String(a.created_at).localeCompare(String(b.created_at)))
    .map((i) => ({
      id: i.id,
      variantId: i.variant_id,
      title: i.product_title ?? i.title,
      variant: i.variant_title ?? "",
      handle: i.product_handle ?? i.product?.handle,
      thumbnail: i.thumbnail,
      quantity: i.quantity,
      unit: Number(i.unit_price),
      total: Number(i.total ?? i.subtotal),
      currency: cart!.currency_code,
    }))
}
