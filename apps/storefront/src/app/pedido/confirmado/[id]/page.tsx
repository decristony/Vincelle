import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { OrderView } from "@/components/order-view"
import { getOrder } from "@/lib/medusa/customer"

export const metadata: Metadata = { title: "Pedido recebido", robots: { index: false } }

export default async function OrderConfirmed({ params }: { params: Promise<{ id: string }> }) {
  const order = await getOrder((await params).id)
  if (!order) notFound()
  return (
    <div className="sf-container max-w-3xl py-12">
      <h1 className="sf-display mb-2 text-4xl">Pedido recebido</h1>
      <p className="text-muted mb-8">Guarde o número do pedido e o e-mail ({order.email}) para acompanhar a entrega.</p>
      <OrderView order={order as never} />
      <div className="mt-10 flex flex-wrap gap-3">
        <Link href="/pedido" className="sf-btn sf-btn-ghost">Acompanhar pedido</Link>
        <Link href="/" className="sf-btn">Voltar para a loja</Link>
      </div>
    </div>
  )
}
