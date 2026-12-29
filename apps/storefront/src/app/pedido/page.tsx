import type { Metadata } from "next"
import { OrderLookup } from "@/components/order-lookup"

export const metadata: Metadata = { title: "Acompanhar pedido", description: "Consulte o andamento do seu pedido com o número e o e-mail da compra." }

export default function TrackOrderPage() {
  return (
    <div className="sf-container max-w-3xl py-12">
      <h1 className="sf-display mb-2 text-4xl">Acompanhar pedido</h1>
      <p className="text-muted mb-8">Informe o número do pedido e o e-mail usado na compra.</p>
      <OrderLookup />
    </div>
  )
}
