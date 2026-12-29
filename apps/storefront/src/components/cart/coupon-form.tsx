"use client"

import { useActionState, useTransition } from "react"
import { applyCoupon, removeCoupon } from "@/lib/medusa/checkout"

export function CouponForm({ applied }: { applied: string[] }) {
  const [state, action, pending] = useActionState(applyCoupon, null)
  const [removing, start] = useTransition()
  return (
    <div className="flex flex-col gap-2">
      {applied.map((code) => (
        <p key={code} className="flex items-center justify-between text-sm">
          <span>Cupom <strong>{code}</strong> aplicado</span>
          <button type="button" className="underline" disabled={removing} onClick={() => start(async () => { await removeCoupon(code) })}>Remover</button>
        </p>
      ))}
      <form action={action} className="flex gap-2">
        <label htmlFor="coupon" className="sr-only">Cupom de desconto</label>
        <input id="coupon" name="code" placeholder="Cupom de desconto" className="sf-field" autoComplete="off" />
        <button type="submit" className="sf-btn sf-btn-ghost" disabled={pending}>Aplicar</button>
      </form>
      {state?.error && <p role="alert" className="text-sm text-red-700">{state.error}</p>}
    </div>
  )
}
