"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useEffect, useRef, type ReactNode } from "react"
import { HeartIcon, SearchIcon, UserIcon } from "../app/icons"
import { BagLink } from "../boutique/nav"
import { LapelMark } from "@/themes/vincelle/logo"
import { MENU_OPEN } from "./dock"
import type { NavItem } from "../layout/mobile-menu"

const LINKS = [["/#colecao", "Coleção"], ["/#looks", "Looks"], ["/#atelie", "Ateliê"], ["/sobre", "História"]]
const YOURS = [["/conta", "Minha conta"], ["/favoritos", "Favoritos"], ["/pedido", "Acompanhar pedido"], ["/medidas", "Medidas"], ["/contato", "Contato"]]

/** Topo editorial: links à esquerda, marca no centro, ícones à direita. No celular, menu em tela cheia. */
export function EditorialHeader({ storeName, logo, items, count }: { storeName: string; logo: ReactNode; items: NavItem[]; count: number }) {
  const menu = useRef<HTMLDialogElement>(null)
  const path = usePathname()
  useEffect(() => { menu.current?.close() }, [path])
  useEffect(() => {
    const open = () => menu.current?.showModal()
    window.addEventListener(MENU_OPEN, open)
    return () => window.removeEventListener(MENU_OPEN, open)
  }, [])
  const close = () => menu.current?.close()
  return (
    <header className="ed-header">
      <div>
        <button type="button" className="ed-icon ed-burger" aria-label="Abrir menu" aria-haspopup="dialog" onClick={() => menu.current?.showModal()}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.600" strokeLinecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
        </button>
        <nav aria-label="Principal"><ul>{LINKS.map(([h, l]) => <li key={h}><Link href={h} aria-current={path === h ? "page" : undefined}>{l}</Link></li>)}</ul></nav>
        <Link href="/" className="ed-logo" aria-label={`${storeName}, página inicial`}>{logo}</Link>
        <div className="ed-icons">
          <Link href="/busca" className="ed-icon" aria-label="Buscar"><SearchIcon size={20} /></Link>
          <Link href="/conta" className="ed-icon ed-wide" aria-label="Minha conta"><UserIcon size={20} /></Link>
          <Link href="/favoritos" className="ed-icon" aria-label="Favoritos"><HeartIcon size={20} /></Link>
          <BagLink count={count} className="ed-icon ed-bag"><span className="ed-wide">Sacola</span></BagLink>
        </div>
      </div>
      <dialog ref={menu} className="ed-menu" aria-label="Menu">
        <div className="ed-menu-top">
          <span className="ed-logo">{logo}</span>
          <button type="button" className="ed-icon" aria-label="Fechar menu" onClick={close}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.600" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg></button>
        </div>
        <span className="ed-menu-mark"><LapelMark /></span>
        <ul className="sf-display">{LINKS.map(([h, l]) => <li key={h}><Link href={h} onClick={close}>{l}</Link></li>)}</ul>
        <div className="ed-menu-more">
          <div>
            <h2 id="menu-pecas">Peças</h2>
            <ul aria-labelledby="menu-pecas">{items.map((i) => <li key={i.href}><Link href={i.href} onClick={close}>{i.label}</Link></li>)}</ul>
          </div>
          <div>
            <h2 id="menu-voce">Para você</h2>
            <ul aria-labelledby="menu-voce">{YOURS.map(([h, l]) => <li key={h}><Link href={h} onClick={close}>{l}</Link></li>)}</ul>
          </div>
        </div>
      </dialog>
    </header>
  )
}
