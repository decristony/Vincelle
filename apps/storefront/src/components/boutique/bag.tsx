"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useEffect, useRef, useState, useTransition } from "react"
import { formatMoney } from "@/lib/format"
import { addToCart } from "@/lib/medusa/cart"
import { LineItem, type Line } from "../cart/line-item"
import { BAG_OPEN, type BagOpen } from "./bag-events"

/** Sacola em gaveta: sobe de baixo no celular, vem da direita no computador. Remover dá chance de desfazer. */
export function BagDrawer({ lines, total, currency, mark }: { lines: Line[]; total: number; currency: string; mark: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  const from = useRef<HTMLElement | null>(null)
  const [added, setAdded] = useState(false)
  const [undo, setUndo] = useState<Line | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [pending, start] = useTransition()
  const path = usePathname()

  useEffect(() => {
    const open = (e: Event) => {
      setAdded(!!(e as CustomEvent<BagOpen>).detail?.added)
      setUndo(null)
      setError(null)
      from.current = (e as CustomEvent<BagOpen>).detail?.from ?? (document.activeElement as HTMLElement | null)
      if (!ref.current?.open) ref.current?.showModal()
    }
    window.addEventListener(BAG_OPEN, open)
    return () => window.removeEventListener(BAG_OPEN, open)
  }, [])
  useEffect(() => { ref.current?.close() }, [path])

  const n = lines.reduce((s, l) => s + l.quantity, 0)
  const restore = () =>
    start(async () => {
      if (!undo?.variantId) return
      const r = await addToCart(undo.variantId, undo.quantity)
      if (r.ok) setUndo(null)
      else setError(r.error)
    })

  return (
    <dialog ref={ref} className="bt-drawer" aria-labelledby="sacola-titulo" onClose={() => from.current?.focus({ preventScroll: true })} onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close() }}>
      <div className="bt-drawer-in">
        <div className="bt-drawer-top">
          <h2 id="sacola-titulo" className="sf-heading" aria-live="polite">{added && n ? "Está na sua sacola" : "Sacola"}</h2>
          <button type="button" className="bt-icon" aria-label="Fechar sacola" onClick={() => ref.current?.close()}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
        </div>
        {undo && (
          <p className="bt-undo" role="status">
            <span>{undo.title} saiu da sacola.</span>
            <button type="button" onClick={restore} disabled={pending}>{pending ? "Voltando…" : "Desfazer"}</button>
          </p>
        )}
        {error && <p role="alert" className="bt-error">{error}</p>}
        {n ? (
          <>
            <ul className="bt-drawer-list" aria-label="Peças na sacola">
              {lines.map((l) => <LineItem key={l.id} item={l} onRemoved={() => { setAdded(false); setUndo(l) }} />)}
            </ul>
            <div className="bt-drawer-foot">
              <p><span>Total sem o frete</span><strong>{formatMoney(total, currency)}</strong></p>
              <Link href="/checkout" className="sf-btn w-full">Finalizar compra</Link>
              <Link href="/carrinho" className="sf-link">Ver sacola e usar cupom</Link>
            </div>
          </>
        ) : (
          <div className="bt-empty">
            {mark}
            <p className="sf-heading">Sua sacola está vazia</p>
            <Link href="/busca" className="sf-btn" onClick={() => ref.current?.close()}>Ver peças</Link>
          </div>
        )}
      </div>
    </dialog>
  )
}
