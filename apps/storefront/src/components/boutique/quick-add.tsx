"use client"

import Link from "next/link"
import { useRef, useState, useTransition } from "react"
import { addToCart } from "@/lib/medusa/cart"
import { dropIntoBag, openBag } from "./bag-events"

const Plus = () => <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 3.5v13M3.5 10h13" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>

/** Botão "+" do cartão: peça de opção única vai direto para a sacola; com aro ou banho, abre a peça para escolher. */
export function QuickAdd({ variantId, href, title }: { variantId: string | null; href: string; title: string }) {
  const button = useRef<HTMLButtonElement>(null)
  const [pending, start] = useTransition()
  const [error, setError] = useState<string | null>(null)
  if (!variantId) return <Link href={href} className="bt-plus" aria-label={`Escolher opções de ${title}`}><Plus /></Link>
  return (
    <>
      <button
        ref={button}
        type="button"
        className="bt-plus"
        aria-label={`Adicionar ${title} à sacola`}
        aria-busy={pending}
        disabled={pending}
        onClick={() => start(async () => {
          setError(null)
          const r = await addToCart(variantId, 1)
          if (!r.ok) return setError(r.error)
          await dropIntoBag(button.current)
          openBag({ added: true, from: button.current })
        })}
      ><Plus /></button>
      {error && <span role="alert" className="bt-plus-error">{error}</span>}
    </>
  )
}
