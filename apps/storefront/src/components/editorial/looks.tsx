"use client"

import Image from "next/image"
import Link from "next/link"
import { Suspense, useRef, useState, useTransition } from "react"
import type { Piece } from "@/lib/editorial"
import { formatMoney } from "@/lib/format"
import { addToCart } from "@/lib/medusa/cart"
import { BagIcon } from "../app/icons"
import { Words } from "./words"
import { openBag } from "../boutique/bag-events"

export type Look = { id: string; title: string; text: string; photo: string; alt: string; pieces: Piece[] }
const Plus = () => <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M7 1.500v11M1.500 7h11" stroke="currentColor" strokeWidth="1.500" strokeLinecap="round" /></svg>
const Arrow = ({ back }: { back?: boolean }) => <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d={back ? "M11 3.500 5.500 9l5.500 5.500" : "M7 3.500 12.500 9 7 14.500"} fill="none" stroke="currentColor" strokeWidth="1.500" strokeLinecap="round" strokeLinejoin="round" /></svg>

function LookRow({ look, n }: { look: Look; n: number }) {
  const labels = [...new Set(look.pieces.flatMap((p) => p.sizes.map((s) => s.label)))]
  const [size, setSize] = useState(labels.includes("M") ? "M" : labels[0])
  const [mark, setMark] = useState("")
  const [error, setError] = useState("")
  const [busy, setBusy] = useState("")
  const [, start] = useTransition()
  const variant = (p: Piece) => p.sizes.find((s) => s.label === size && s.ok)?.variant
  const missing = look.pieces.filter((p) => !variant(p))
  const add = (key: string, pieces: Piece[], from: HTMLElement) => {
    setBusy(key)
    setError("")
    start(async () => {
      for (const p of pieces) {
        const r = await addToCart(variant(p)!, 1)
        if (!r.ok) {
          setBusy("")
          return setError(`${p.title}: ${r.error}`)
        }
      }
      setBusy("")
      openBag({ added: true, from })
    })
  }
  // Outras fotos das próprias peças; primeiro as que aparecem vestidas na foto principal
  const sides = [...new Set([...look.pieces].sort((a, b) => Number(!!b.mark) - Number(!!a.mark)).map((p) => p.second ?? p.photo))].filter((u): u is string => !!u && u !== look.photo).slice(0, 2)
  const number = `Look ${String(n).padStart(2, "0")}`
  return (
    <article className="ed-look" data-set={sides.length < 2 ? 0 : ((n - 1) % 4) + 1} aria-labelledby={`look-${n}`}>
      <div className="ed-look-photos">
        <div className="ed-look-main" suppressHydrationWarning data-in="lapel">
          <div className="ed-look-frame"><Image src={look.photo} alt={look.alt} fill sizes="(min-width: 1024px) 38vw, 100vw" /></div>
          {look.pieces.map((p) => p.mark && (
            <div key={p.id} className="ed-mark" style={{ left: `${p.mark.x}%`, top: `${p.mark.y}%` }} data-side={p.mark.y > 55 ? "up" : "down"} data-edge={p.mark.x > 62 ? "right" : p.mark.x < 38 ? "left" : undefined}>
              <button type="button" aria-expanded={mark === p.id} aria-label={`Ver ${p.title}`} onClick={() => setMark(mark === p.id ? "" : p.id)}><Plus /></button>
              {mark === p.id && (
                <div className="ed-mark-card">
                  <p>{p.title}</p>
                  <p>{formatMoney(p.amount, p.currency)}</p>
                  <Link href={`/produto/${p.handle}`}>Ver a peça</Link>
                </div>
              )}
            </div>
          ))}
        </div>
        {sides.map((u, i) => (
          <div key={u} className="ed-look-side" suppressHydrationWarning data-in="lapel" style={{ "--i": 2 + i * 2 } as React.CSSProperties}>
            <div><Image src={u} alt="" fill sizes="(min-width: 1024px) 32vw, 1px" /></div>
          </div>
        ))}
      </div>
      <div className="ed-look-copy" suppressHydrationWarning data-in="text">
        <p>{number}</p>
        <h3 id={`look-${n}`} className="sf-display"><Words text={look.title} /></h3>
        <p>{look.text}</p>
        <ul>
          {look.pieces.map((p) => (
            <li key={p.id}>
              <Link href={`/produto/${p.handle}`}>
                <span className="ed-look-thumb">{p.photo && <Image src={p.photo} alt="" fill sizes="48px" />}</span>
                <span><strong>{p.title}</strong><span>{formatMoney(p.amount, p.currency)}{!p.mark && ", para completar"}</span></span>
              </Link>
              <button type="button" disabled={!variant(p) || !!busy} aria-busy={busy === p.id} aria-label={variant(p) ? `Pôr na sacola: ${p.title}, tamanho ${size}` : `Sem ${size}: ${p.title}`} onClick={(e) => add(p.id, [p], e.currentTarget)}>{variant(p) ? "Pôr na sacola" : `Sem ${size}`}</button>
            </li>
          ))}
        </ul>
        <div className="ed-look-buy">
          <div className="ed-look-sizes" role="group" aria-label={`Tamanho para ${look.title}`}>
            <span>Tamanho do look</span>
            <div>{labels.map((l) => <button key={l} type="button" aria-pressed={size === l} onClick={() => setSize(l)}>{l}</button>)}</div>
          </div>
          <div>
            <p><span>Look completo, {look.pieces.length} peças</span><strong>{formatMoney(look.pieces.reduce((s, p) => s + p.amount, 0), look.pieces[0].currency)}</strong></p>
            <button type="button" disabled={missing.length > 0 || !!busy} aria-busy={busy === "look"} onClick={(e) => add("look", look.pieces, e.currentTarget)}><BagIcon size={17} />{busy === "look" ? "Colocando…" : "Levar o look"}</button>
          </div>
          {missing.length > 0 && <p className="ed-look-note">No {size}, falta {missing.map((p) => p.title).join(" e ")}.</p>}
          {error && <p role="alert" className="ed-look-note">{error}</p>}
        </div>
      </div>
    </article>
  )
}

export function Looks({ looks, kicker, title, text }: { looks: Look[]; kicker: string; title: string; text: string }) {
  const list = useRef<HTMLDivElement>(null)
  const [at, setAt] = useState(0)
  // Largura de um look mais o espaço até o próximo
  const step = (el: HTMLElement) => (el.children.length > 1 ? (el.children[1] as HTMLElement).offsetLeft - (el.children[0] as HTMLElement).offsetLeft : 0)
  const go = (i: number) => {
    const el = list.current
    if (el) el.scrollTo({ left: i * step(el), behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })
  }
  const follow = (el: HTMLElement) => {
    const s = step(el)
    if (s > 0) setAt(Math.min(looks.length - 1, Math.max(0, Math.round(el.scrollLeft / s))))
  }
  if (!looks.length) return null
  return (
    <section id="looks" className="ed-looks" aria-labelledby="looks-titulo">
      <div className="ed-wrap">
        <div className="ed-head" suppressHydrationWarning data-in="text">
          <div><p>{kicker}</p><h2 id="looks-titulo" className="sf-display"><Words text={title} /></h2></div>
          <div><p>{text}</p></div>
        </div>
        {looks.length > 1 && (
          <div className="ed-looks-nav" role="group" aria-label="Trocar de look">
            <p aria-live="polite">Look {at + 1} de {looks.length}</p>
            <span aria-hidden="true">{looks.map((l, i) => <i key={l.id} data-on={i === at} />)}</span>
            <button type="button" aria-label="Look anterior" disabled={at === 0} onClick={() => go(at - 1)}><Arrow back /></button>
            <button type="button" aria-label="Próximo look" disabled={at === looks.length - 1} onClick={() => go(at + 1)}><Arrow /></button>
          </div>
        )}
        <div ref={list} className="ed-looks-list" onScroll={(e) => follow(e.currentTarget)}>{looks.map((l, i) => <Suspense key={l.id}><LookRow look={l} n={i + 1} /></Suspense>)}</div>
      </div>
    </section>
  )
}
