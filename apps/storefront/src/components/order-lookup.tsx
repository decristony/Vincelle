"use client"

import { useActionState } from "react"
import { lookupOrder } from "@/lib/medusa/customer"
import { OrderView } from "./order-view"

export function OrderLookup() {
  const [state, action, pending] = useActionState(lookupOrder, null)
  return (
    <div className="flex flex-col gap-8">
      <form action={action} className="grid gap-4 md:grid-cols-[1fr_2fr_auto] md:items-end">
        <label className="flex flex-col gap-1 text-sm">Número do pedido<input name="number" inputMode="numeric" required className="sf-field" placeholder="Ex.: 1042" defaultValue={state?.fields?.number} /></label>
        <label className="flex flex-col gap-1 text-sm">E-mail usado na compra<input name="email" type="email" required autoComplete="email" className="sf-field" defaultValue={state?.fields?.email} /></label>
        <button className="sf-btn" disabled={pending}>{pending ? "Buscando…" : "Acompanhar"}</button>
      </form>
      {state?.error && <p role="alert" className="text-red-700">{state.error}</p>}
      {state?.order && <OrderView order={state.order as never} />}
    </div>
  )
}
