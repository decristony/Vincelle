"use client"

import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import type { ReactNode } from "react"
import type { NavItem } from "../layout/mobile-menu"
import { BackIcon, BagIcon, HeartIcon, HomeIcon, SearchIcon, UserIcon } from "./icons"

/** Telas com barra de ação própria embaixo: a navegação inferior sai de cena. */
const hidesDock = (path: string) => path.startsWith("/produto/") || path.startsWith("/checkout")
const bagLabel = (count: number) => `Carrinho, ${count} ${count === 1 ? "item" : "itens"}`

function Badge({ count }: { count: number }) {
  if (!count) return null
  return (
    <span className="bg-accent text-on-accent absolute top-0.5 right-0.5 grid h-5 min-w-5 place-items-center rounded-full px-1 text-xs font-semibold" aria-hidden="true">
      {count}
    </span>
  )
}

/** Topo do app: marca ou voltar no celular; barra flutuante com categorias no computador. */
export function AppHeader({ storeName, items, count }: { storeName: string; items: NavItem[]; count: number }) {
  const path = usePathname()
  const router = useRouter()
  const home = path === "/"
  const icon = (href: string, label: string, child: ReactNode, cls = "") => (
    <Link href={href} aria-label={label} aria-current={path === href ? "page" : undefined} className={`app-icon relative ${cls}`}>{child}</Link>
  )
  return (
    <header className="app-header">
      <div className="sf-container flex h-full items-center">
        <div className="app-bar">
          {!home && (
            <span className="app-only-mobile">
              <button type="button" aria-label="Voltar" className="app-icon app-glass" onClick={() => (window.history.length > 1 ? router.back() : router.push("/"))}>
                <BackIcon />
              </button>
            </span>
          )}
          <Link href="/" className={`sf-display text-[30px] !font-bold lowercase ${home ? "" : "app-only-desktop"}`}>{storeName}</Link>
          <nav aria-label="Categorias" className="app-only-desktop">
            <ul className="flex gap-1">
              {items.map((i) => (
                <li key={i.href}>
                  <Link href={i.href} aria-current={path === i.href ? "page" : undefined} className="block rounded-full px-3.5 py-2.5 font-medium transition-colors hover:bg-white/70 aria-[current=page]:bg-white lg:px-5">{i.label}</Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="flex items-center">
            <span className="app-only-desktop">{icon("/busca", "Buscar", <SearchIcon />)}</span>
            <span className="app-only-desktop">{icon("/favoritos", "Favoritos", <HeartIcon />)}</span>
            {icon("/conta", "Minha conta", <UserIcon />)}
            <span className={hidesDock(path) ? "" : "app-only-desktop"}>{icon("/carrinho", bagLabel(count), <><BagIcon /><Badge count={count} /></>)}</span>
          </div>
        </div>
      </div>
    </header>
  )
}

/** Navegação inferior do celular. */
export function AppDock({ count }: { count: number }) {
  const path = usePathname()
  if (hidesDock(path)) return null
  const items = [
    { href: "/", label: "Início", icon: <HomeIcon /> },
    { href: "/favoritos", label: "Favoritos", icon: <HeartIcon /> },
    { href: "/busca", label: "Buscar", icon: <SearchIcon /> },
    { href: "/carrinho", label: bagLabel(count), icon: <><BagIcon /><Badge count={count} /></> },
  ]
  return (
    <nav aria-label="Navegação do app" className="app-dock app-glass">
      {items.map((i) => (
        <Link key={i.href} href={i.href} aria-label={i.label} aria-current={path === i.href ? "page" : undefined} className="app-icon">{i.icon}</Link>
      ))}
    </nav>
  )
}
