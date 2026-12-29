"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useEffect, useRef, useState, type ReactNode } from "react"
import { BagLink } from "../boutique/nav"

export const MENU_OPEN = "ed:menu"
const s = { width: 23, height: 23, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const
const ITEMS: { label: string; href: string; icon: ReactNode }[] = [
  { label: "Início", href: "/", icon: <svg {...s}><path d="M5 5h4l3 14 3-14h4M9 5l-1.200 5.500 1.800.2M15 5l1.200 5.500-1.800.2" /></svg> },
  { label: "Coleção", href: "/#colecao", icon: <svg {...s}><path d="M12 9V8a2 2 0 1 0-2-2M12 9 3.500 15.500c-.9.700-.4 2 .700 2h15.600c1.100 0 1.600-1.300.700-2z" /></svg> },
  { label: "Looks", href: "/#looks", icon: <svg {...s}><path d="M9 3.500 12 6l3-2.500 3.500 2-1.500 5 1 4H6l1-4-1.500-5zM8 14.500 7 21h3.500l1.500-5 1.500 5H17l-1-6.500" /></svg> },
]

/**
 * Barra do celular em forma de lapela: um decote em V corre pela borda e para no item atual.
 * Na página inicial ele acompanha a rolagem, de uma seção para a outra.
 */
export function LapelDock({ count }: { count: number }) {
  const path = usePathname()
  const bar = useRef<HTMLElement>(null)
  const fixed = path === "/" ? -1 : /^\/(busca|categoria|favoritos)/.test(path) ? 1 : path.startsWith("/colecao") ? 2 : /^\/(carrinho|checkout)/.test(path) ? 3 : 4
  const [here, setHere] = useState(0)
  const at = fixed < 0 ? here : fixed

  useEffect(() => {
    const el = bar.current
    if (!el) return
    if (fixed >= 0) {
      el.style.setProperty("--at", String(fixed))
      return
    }
    let frame = 0
    const follow = () => {
      frame = 0
      const h = window.innerHeight
      const near = (id: string) => {
        const top = document.getElementById(id)?.getBoundingClientRect().top
        if (top === undefined) return 0
        // Em tela baixa a seção já começa perto: no topo da página o decote fica sempre em Início
        const reach = Math.max(1, Math.min(h * 0.75, top + window.scrollY - 90))
        return Math.min(1, Math.max(0, 1 - (top - 90) / reach))
      }
      const v = near("colecao") + near("looks")
      el.style.setProperty("--at", v.toFixed(3))
      setHere(Math.round(v))
    }
    const wake = () => { frame ||= requestAnimationFrame(follow) }
    follow()
    window.addEventListener("scroll", wake, { passive: true })
    window.addEventListener("resize", wake)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener("scroll", wake)
      window.removeEventListener("resize", wake)
    }
  }, [fixed])

  if (path.startsWith("/produto") || path.startsWith("/checkout")) return null
  return (
    <nav ref={bar} className="ed-dock" data-free={fixed < 0} aria-label="Atalhos">
      <span aria-hidden="true" />
      {ITEMS.map((i, n) => (
        <Link key={i.href} href={i.href} aria-current={at === n ? (n ? "true" : "page") : undefined} onClick={(e) => {
          if (path !== "/") return
          const to = n ? document.querySelector(i.href.slice(1)) : document.body
          if (!to) return
          e.preventDefault()
          to.scrollIntoView({ behavior: document.documentElement.dataset.motion ? "smooth" : "auto" })
        }}>{i.icon}<span>{i.label}</span></Link>
      ))}
      <BagLink count={count} className="ed-dock-bag"><span>Sacola</span></BagLink>
      <button type="button" aria-haspopup="dialog" data-on={at === 4 || undefined} onClick={() => window.dispatchEvent(new Event(MENU_OPEN))}>
        <svg {...s}><path d="M4 8h16M4 16h10" /></svg><span>Menu</span>
      </button>
    </nav>
  )
}
