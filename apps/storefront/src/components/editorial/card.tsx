"use client"

import Image from "next/image"
import Link from "next/link"
import { Suspense, useState, useTransition, ViewTransition } from "react"
import { formatMoney } from "@/lib/format"
import type { Piece } from "@/lib/editorial"
import { addToCart } from "@/lib/medusa/cart"
import { FavoriteButton } from "../app/favorite-button"
import { openBag } from "../boutique/bag-events"

const SIZES = "(min-width: 1280px) 25vw, (min-width: 1024px) 33vw, 50vw"

/** Cartão da coleção: foto 3:4, selos, segunda foto e tamanhos ao passar o mouse. */
export function PieceCard({ piece: p, priority = false }: { piece: Piece; priority?: boolean }) {
  const [busy, setBusy] = useState("")
  const [error, setError] = useState("")
  const [, start] = useTransition()
  const sale = p.original > p.amount
  const add = (variant: string, from: HTMLElement) => {
    setBusy(variant)
    setError("")
    start(async () => {
      const r = await addToCart(variant, 1)
      setBusy("")
      if (r.ok) openBag({ added: true, from })
      else setError(r.error)
    })
  }
  return (
    <article className="ed-card">
      <div className="ed-card-photo">
        <ViewTransition name={`foto-${p.handle}`} share="bt-morph" default="none">
          <div className="ed-card-frame">
            {p.photo && <Image src={p.photo} alt="" fill priority={priority} sizes={SIZES} />}
            {p.second && <Image src={p.second} alt="" fill sizes="(min-width: 1024px) 25vw, 1px" className="ed-card-second" />}
          </div>
        </ViewTransition>
        <p className="ed-tags">
          {p.ref && <span className="ed-tag-ref">Ref. {p.ref}</span>}
          {p.isNew && <span data-tone="dark">Novo</span>}
          {sale && <span data-tone="clay">Oferta</span>}
          {!p.available && <span data-tone="soft">Esgotado</span>}
        </p>
        <FavoriteButton handle={p.handle} title={p.title} className="ed-heart" />
        {p.available && (
          <div className="ed-quick">
            <p>Pôr na sacola</p>
            <div>
              {p.sizes.map((s) => (
                <button key={s.variant} type="button" disabled={!s.ok || !!busy} aria-busy={busy === s.variant} aria-label={`Pôr ${p.title}, tamanho ${s.label}, na sacola${s.ok ? "" : " (esgotado)"}`} onClick={(e) => add(s.variant, e.currentTarget)}>{s.label}</button>
              ))}
            </div>
          </div>
        )}
      </div>
      <div className="ed-card-copy">
        <h3><Link href={`/produto/${p.handle}`}>{p.title}</Link></h3>
        <p className="ed-price">
          {sale && <span className="sr-only">Por</span>}
          <span>{formatMoney(p.amount, p.currency)}</span>
          {sale && <><span className="sr-only">, antes</span><s>{formatMoney(p.original, p.currency)}</s></>}
        </p>
        {p.color && <p className="ed-color"><span>{p.color}</span>{p.hex && <i style={{ background: p.hex }} aria-hidden="true" />}</p>}
        {error && <p role="alert" className="bt-error">{error}</p>}
      </div>
    </article>
  )
}

export function PieceGrid({ pieces, priorityFirst = 0, enter = false }: { pieces: Piece[]; priorityFirst?: number; enter?: boolean }) {
  return (
    <ul className="ed-grid">
      {pieces.map((p, i) => 
        <ViewTransition key={p.id} default="none" enter={{ filtro: "ed-troca", default: "none" }} exit={{ filtro: "ed-troca", default: "none" }} update={{ filtro: "ed-anda", default: "none" }}>
          <li suppressHydrationWarning data-in={enter ? "card" : undefined} style={{ "--i": i % 4 } as React.CSSProperties}><Suspense><PieceCard piece={p} priority={i < priorityFirst} /></Suspense></li>
        </ViewTransition>
      )}
    </ul>
  )
}
