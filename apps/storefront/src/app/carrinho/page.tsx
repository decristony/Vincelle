import type { Metadata } from "next"
import Link from "next/link"
import { CouponForm } from "@/components/cart/coupon-form"
import { LineItem } from "@/components/cart/line-item"
import { Summary } from "@/components/cart/summary"
import { getAppearance } from "@/lib/appearance"
import { cartLines } from "@/lib/cart-lines"
import { retrieveCart } from "@/lib/medusa/cart"
import { getTheme } from "@/themes"

export async function generateMetadata(): Promise<Metadata> {
  return { title: getTheme((await getAppearance()).theme).boutique ? "Sacola" : "Carrinho", robots: { index: false } }
}

export default async function CartPage() {
  const [cart, appearance] = await Promise.all([retrieveCart(), getAppearance()])
  const { boutique, Mark } = getTheme(appearance.theme)
  const items = cart?.items ?? []
  if (!cart || !items.length) {
    return (
      <div className="sf-container py-20 text-center">
        {Mark && <Mark className="bt-mark" facetas />}
        <h1 className="sf-display mb-4 text-4xl">{boutique ? "Sua sacola está vazia" : "Seu carrinho está vazio"}</h1>
        <p className="text-muted mb-8">{boutique ? "Escolha uma peça e ela aparece aqui." : "Escolha seus produtos e eles aparecem aqui."}</p>
        <Link href="/busca" className="sf-btn">Ver produtos</Link>
      </div>
    )
  }
  const codes = (cart.promotions ?? []).map((p) => p.code).filter((c): c is string => !!c)
  return (
    <div className="sf-container py-10">
      <h1 className="sf-display mb-8 text-4xl">{boutique ? "Sacola" : "Carrinho"}</h1>
      <div className="grid gap-10 lg:grid-cols-[1fr_380px]">
        <ul aria-label={boutique ? "Peças na sacola" : "Produtos no carrinho"}>
          {cartLines(cart).map((l) => <LineItem key={l.id} item={l} />)}
        </ul>
        <aside className="bg-surface sf-card flex h-fit flex-col gap-6 p-6" aria-label="Resumo">
          <CouponForm applied={codes} />
          <Summary cart={cart} />
          <Link href="/checkout" className="sf-btn w-full">Finalizar compra</Link>
          <Link href="/busca" className="sf-link text-center text-sm">Continuar comprando</Link>
        </aside>
      </div>
    </div>
  )
}
