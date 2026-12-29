import type { Metadata } from "next"
import { BagPage } from "@/components/demo/bag-page"
import { Notice } from "@/components/demo/notice"

export const metadata: Metadata = { title: "Sacola" }

export default function CartPage() {
  return <BagPage empty={<Notice title="Sua sacola está vazia" text="Escolha uma peça e ela aparece aqui." />} />
}
