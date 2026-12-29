"use client"
import Link from "next/link"
import type { ReactNode } from "react"
import { LineItem } from "@/components/cart/line-item"
import { useBag } from "@/lib/demo/bag"
import { formatMoney } from "@/lib/format"

export function Totals() {
  const { lines, total } = useBag()
  return (
    <dl className="flex flex-col gap-2 text-sm">
      {lines.map((l) => <div key={l.id} className="flex justify-between gap-3"><dt>{l.quantity}× {l.title} <span className="text-muted">{l.variant}</span></dt><dd className="whitespace-nowrap">{formatMoney(l.total)}</dd></div>)}
      <div className="border-line mt-2 flex justify-between border-t pt-3 text-base font-semibold"><dt>Total sem o frete</dt><dd>{formatMoney(total)}</dd></div>
    </dl>
  )
}

/** Resumo na página final; sem produtos, não aparece. */
export function FinalTotals() {
  return useBag().pieces ? <div className="bg-surface sf-card mb-8 !p-6 text-left"><Totals /></div> : null
}

export function BagPage({ empty }: { empty: ReactNode }) {
  const { lines } = useBag()
  if (!lines.length) return empty
  return (
    <div className="sf-container py-10">
      <h1 className="sf-display mb-8 text-4xl">Sacola</h1>
      <div className="grid gap-10 lg:grid-cols-[1fr_380px]">
        <ul aria-label="Peças na sacola">{lines.map((l) => <LineItem key={l.id} item={l} />)}</ul>
        <aside className="bg-surface sf-card flex h-fit flex-col gap-6 p-6" aria-label="Resumo">
          <Totals />
          <Link href="/checkout" className="sf-btn w-full">Finalizar compra</Link>
          <Link href="/busca" className="sf-link text-center text-sm">Continuar comprando</Link>
        </aside>
      </div>
    </div>
  )
}
