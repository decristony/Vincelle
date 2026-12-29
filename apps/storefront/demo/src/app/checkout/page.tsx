import type { Metadata } from "next"
import { FinalTotals } from "@/components/demo/bag-page"
import { Notice } from "@/components/demo/notice"

export const metadata: Metadata = { title: "Finalizar compra" }

export default function CheckoutPage() {
  return (
    <Notice title="A demonstração termina aqui" text="Vincelle é uma marca fictícia: nada é vendido e nenhum dado seu é pedido. Na loja completa, a compra segue com endereço, entrega, pagamento e revisão.">
      <FinalTotals />
    </Notice>
  )
}
