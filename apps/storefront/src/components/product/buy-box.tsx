"use client"

import Link from "next/link"
import { useMemo, useRef, useState, useTransition } from "react"
import { addToCart } from "@/lib/medusa/cart"
import { finishColor, isFinishOption } from "@/lib/finish"
import { BagIcon } from "../app/icons"
import { dropIntoBag, openBag } from "../boutique/bag-events"
import { GALLERY_SHOW } from "../boutique/swipe-gallery"
import { Price } from "./price"

export type BuyVariant = {
  id: string
  title: string
  sku: string | null
  options: Record<string, string>
  amount: number | null
  original: number | null
  currency: string
  available: boolean
  /** null = não controla estoque */
  stock: number | null
  /** Foto desta variação (ex.: o banho escolhido) */
  image?: string | null
}
export type BuyOption = { id: string; title: string; values: string[] }

/**
 * Escolha de variante (tamanho, cor...): preço e estoque da combinação escolhida,
 * combinações indisponíveis marcadas, e adicionar ao carrinho.
 */
export function BuyBox({ options, variants, boutique = false, photo }: { options: BuyOption[]; variants: BuyVariant[]; boutique?: boolean; photo?: string }) {
  const single = variants.length === 1
  const [sel, setSel] = useState<Record<string, string>>(() =>
    single ? variants[0].options
      // Opção com um valor só já vem escolhida, e o banho começa no da foto que está na tela
      : boutique ? Object.fromEntries(options.map((o) => [o.id, o.values.length === 1 ? o.values[0] : isFinishOption(o.title) ? variants.find((v) => v.image && v.image === photo)?.options[o.id] ?? "" : ""])) : {}
  )
  const button = useRef<HTMLButtonElement>(null)

  function choose(o: BuyOption, value: string) {
    setSel((s) => ({ ...s, [o.id]: s[o.id] === value && !boutique ? "" : value }))
    setMsg(null)
    const photo = boutique && isFinishOption(o.title) && variants.find((v) => v.options[o.id] === value)?.image
    if (photo) window.dispatchEvent(new CustomEvent(GALLERY_SHOW, { detail: photo }))
  }
  const [qty, setQty] = useState(1)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [pending, start] = useTransition()

  const chosen = useMemo(
    () => variants.find((v) => options.every((o) => v.options[o.id] === sel[o.id])) ?? (single ? variants[0] : null),
    [variants, options, sel, single]
  )
  // Valor possível = existe variante disponível com ele + o que já foi escolhido nas outras opções
  const possible = (optId: string, value: string) =>
    variants.some((v) => v.available && v.options[optId] === value && options.every((o) => o.id === optId || !sel[o.id] || v.options[o.id] === sel[o.id]))

  const prices = variants.map((v) => v.amount).filter((x): x is number => x != null)
  const minPrice = prices.length ? Math.min(...prices) : null
  const samePrice = prices.length > 0 && prices.every((x) => x === minPrice)
  const soldOut = boutique && variants.length > 0 && variants.every((v) => !v.available)
  const missing = options.filter((o) => !sel[o.id]).map((o) => o.title.toLowerCase())

  return (
    <div className="flex flex-col gap-6">
      <div aria-live="polite">
        {chosen?.amount != null ? (
          <Price amount={chosen.amount} original={chosen.original ?? undefined} currency={chosen.currency} size="lg" />
        ) : minPrice != null && samePrice ? (
          <Price amount={minPrice} original={variants.find((v) => v.amount === minPrice)?.original ?? undefined} currency={variants[0].currency} size="lg" />
        ) : minPrice != null ? (
          <div className="text-2xl"><span className="text-muted text-base">a partir de </span><Price amount={minPrice} currency={variants[0].currency} size="lg" /></div>
        ) : (
          <p className="text-muted">Preço indisponível</p>
        )}
      </div>

      {!single && options.map((o) => (
        <fieldset key={o.id} id={`opcao-${o.id}`}>
          <legend className="mb-2 text-sm">
            {o.title}: <strong>{sel[o.id] || "escolha"}</strong>
            {boutique && msg && !msg.ok && !sel[o.id] && <span className="ml-2 text-red-700">Falta escolher.</span>}
          </legend>
          <div className="flex flex-wrap gap-2">
            {o.values.map((val) => {
              const ok = possible(o.id, val)
              const active = sel[o.id] === val
              const dot = boutique && isFinishOption(o.title) ? finishColor(val) : null
              return (
                <button
                  key={val}
                  type="button"
                  aria-pressed={active}
                  onClick={() => choose(o, val)}
                  className={`rounded-btn min-h-11 min-w-11 border px-4 text-sm ${active ? "bg-primary text-on-primary border-primary" : "border-line"} ${ok ? "" : "text-muted line-through decoration-1"}`}
                  data-option={boutique ? (dot ? "finish" : "size") : undefined}
                >
                  {dot && <i className="bt-dot" style={{ background: dot }} aria-hidden="true" />}
                  {val}
                  {!ok && <span className="sr-only"> (indisponível)</span>}
                </button>
              )
            })}
          </div>
        </fieldset>
      ))}

      {chosen && (
        <p className="text-sm">
          {!chosen.available ? <span className="text-muted">Esgotado nesta opção.</span>
            : chosen.stock != null && chosen.stock <= 5 ? <span>Últimas {chosen.stock} unidades.</span>
            : <span className="text-muted">Em estoque.</span>}
          {chosen.sku && <span className="text-muted"> Código: {chosen.sku}</span>}
        </p>
      )}

      <form
        className="sf-buybar flex flex-wrap gap-3"
        action={() => {
          if (!chosen) {
            const first = boutique && options.find((o) => !sel[o.id])
            if (first) {
              const field = document.getElementById(`opcao-${first.id}`)
              field?.scrollIntoView({ block: "center", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })
              field?.querySelector("button")?.focus({ preventScroll: true })
            }
            return setMsg({ ok: false, text: `Escolha ${missing.join(" e ")}.` })
          }
          start(async () => {
            const r = await addToCart(chosen.id, qty)
            if (!r.ok) return setMsg({ ok: false, text: r.error })
            if (!boutique) return setMsg({ ok: true, text: "Adicionado ao carrinho." })
            await dropIntoBag(button.current)
            openBag({ added: true, from: button.current })
          })
        }}
      >
        {boutique ? (
          <div className="bt-steps" role="group" aria-label="Quantidade">
            <button type="button" aria-label="Diminuir" disabled={qty <= 1} onClick={() => setQty((q) => Math.max(1, q - 1))}>−</button>
            <output aria-live="polite">{qty}</output>
            <button type="button" aria-label="Aumentar" disabled={qty >= (chosen?.stock ?? 99)} onClick={() => setQty((q) => q + 1)}>+</button>
          </div>
        ) : <label className="flex items-center gap-2 text-sm">
          <span className="sr-only">Quantidade</span>
          <input type="number" min={1} max={chosen?.stock ?? 99} value={qty} onChange={(e) => setQty(Math.max(1, Number(e.target.value) || 1))} className="sf-field w-20 text-center" aria-label="Quantidade" />
        </label>}
        <button ref={button} type="submit" className="sf-btn flex-1" disabled={pending || soldOut || (!!chosen && !chosen.available)}>
          {boutique && <BagIcon />}
          {pending ? "Adicionando…" : soldOut || (chosen && !chosen.available) ? "Esgotado" : boutique ? "Adicionar à sacola" : "Adicionar ao carrinho"}
        </button>
      </form>
      {msg && (
        <p role={msg.ok ? "status" : "alert"} className={msg.ok ? "" : "text-red-700"}>
          {msg.text} {msg.ok && <Link href="/carrinho" className="sf-link">Ver carrinho</Link>}
        </p>
      )}
    </div>
  )
}
