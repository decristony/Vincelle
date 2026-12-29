import type { Metadata } from "next"
import { OrderPage } from "@/components/demo/account"
import { criarPedidos, pessoas, type Peca } from "../../../../../dados/pedidos"
import variants from "../../../../../dados/variacoes.json"

export const metadata: Metadata = { title: "Seu pedido" }
export const dynamicParams = false
export const generateStaticParams = () => criarPedidos(variants as Peca[]).filter((o) => o.pessoa.id === pessoas[0].id).map((o) => ({ id: o.id }))

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <OrderPage id={(await params).id} />
}
