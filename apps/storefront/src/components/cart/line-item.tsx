"use client"

import Image from "next/image"
import Link from "next/link"
import { useState, useTransition } from "react"
import { formatMoney } from "@/lib/format"
import { updateLineItem } from "@/lib/medusa/cart"

export type Line = {
  id: string
  variantId?: string | null
  title: string
  variant: string
  handle?: string | null
  thumbnail?: string | null
  quantity: number
  unit: number
  total: number
  currency: string
}

/** Linha do carrinho: quantidade (−/+) e remover, com erro de estoque visível. */
export function LineItem({ item, onRemoved }: { item: Line; onRemoved?: () => void }) {
  const [pending, start] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const set = (q: number) =>
    start(async () => {
      setError(null)
      const r = await updateLineItem(item.id, q)
      if (!r.ok) setError(r.error)
      else if (q <= 0) onRemoved?.()
    })
  return (
    <li className={`border-line flex gap-4 border-b py-5 ${pending ? "opacity-60" : ""}`}>
      <div className="sf-card-media bg-surface relative h-28 w-24 shrink-0">
        {item.thumbnail && <Image src={item.thumbnail} alt="" fill sizes="96px" className="object-cover" />}
      </div>
      <div className="flex flex-1 flex-col gap-1">
        <div className="flex justify-between gap-4">
          <div>
            {item.handle ? <Link href={`/produto/${item.handle}`} className="font-medium hover:underline">{item.title}</Link> : <p className="font-medium">{item.title}</p>}
            {item.variant && <p className="text-muted text-sm">{item.variant}</p>}
          </div>
          <p className="font-semibold whitespace-nowrap">{formatMoney(item.total, item.currency)}</p>
        </div>
        <p className="text-muted text-sm">{formatMoney(item.unit, item.currency)} cada</p>
        <div className="mt-auto flex items-center gap-3">
          <div className="border-line rounded-btn flex items-center border" role="group" aria-label={`Quantidade de ${item.title}`}>
            <button type="button" className="h-10 w-10" onClick={() => set(item.quantity - 1)} disabled={pending} aria-label="Diminuir">−</button>
            <span className="w-8 text-center" aria-live="polite">{item.quantity}</span>
            <button type="button" className="h-10 w-10" onClick={() => set(item.quantity + 1)} disabled={pending} aria-label="Aumentar">+</button>
          </div>
          <button type="button" className="text-muted text-sm underline" onClick={() => set(0)} disabled={pending}>Remover</button>
        </div>
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      </div>
    </li>
  )
}
