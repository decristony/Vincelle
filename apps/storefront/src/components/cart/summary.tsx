import { formatMoney } from "@/lib/format"
import type { Cart } from "@/lib/medusa/cart"

/** Resumo de valores do carrinho/pedido. Tudo calculado pelo Medusa. */
export function Summary({ cart }: { cart: Pick<Cart, "item_total" | "subtotal" | "shipping_total" | "discount_total" | "total" | "currency_code" | "shipping_methods"> }) {
  const c = cart.currency_code
  return (
    <dl className="flex flex-col gap-2 text-sm">
      <div className="flex justify-between"><dt>Produtos</dt><dd>{formatMoney(cart.item_total ?? cart.subtotal, c)}</dd></div>
      {!!cart.discount_total && <div className="flex justify-between"><dt>Descontos</dt><dd>− {formatMoney(cart.discount_total, c)}</dd></div>}
      <div className="flex justify-between">
        <dt>Frete</dt>
        <dd>{cart.shipping_methods?.length ? formatMoney(cart.shipping_total, c) : "calculado na entrega"}</dd>
      </div>
      <div className="border-line mt-2 flex justify-between border-t pt-3 text-base font-semibold"><dt>Total</dt><dd>{formatMoney(cart.total, c)}</dd></div>
    </dl>
  )
}
