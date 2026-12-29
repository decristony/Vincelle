"use client"

import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import type { ReactNode } from "react"
import { BackIcon, BagIcon, HeartIcon, HomeIcon, SearchIcon, UserIcon } from "../app/icons"
import type { NavItem } from "../layout/mobile-menu"
import { openBag } from "./bag-events"

const inside = (path: string, base: string) => path === base || path.startsWith(`${base}/`)
const hidesDock = (path: string) => path.startsWith("/produto/") || path.startsWith("/checkout")
export const bagLabel = (n: number) => `Sacola, ${n} ${n === 1 ? "peça" : "peças"}`

export function BagLink({ count, className, children }: { count: number; className: string; children?: ReactNode }) {
  const path = usePathname()
  // Sem JavaScript, ou já na página da sacola, é um link comum
  return (
    <Link
      href="/carrinho"
      aria-label={bagLabel(count)}
      aria-current={path === "/carrinho" ? "page" : undefined}
      className={className}
      data-bag-target
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || path === "/carrinho" || path.startsWith("/checkout")) return
        e.preventDefault()
        openBag()
      }}
    >
      <span className="bt-bag"><BagIcon />{count > 0 && <span key={count} className="bt-count" aria-hidden="true">{count}</span>}</span>
      {children}
    </Link>
  )
}

export function BoutiqueHeader({ storeName, logo, items, count }: { storeName: string; logo: ReactNode; items: NavItem[]; count: number }) {
  const path = usePathname()
  const router = useRouter()
  const home = path === "/"
  const icon = (href: string, label: string, child: ReactNode, cls = "") => (
    <Link href={href} aria-label={label} aria-current={inside(path, href) ? "page" : undefined} className={`bt-icon ${cls}`}>{child}</Link>
  )
  return (
    <header className="bt-header" data-home={home}>
      <div className="bt-bar bt-glass">
        {!home && (
          <button type="button" aria-label="Voltar" className="bt-icon bt-back" onClick={() => (window.history.length > 1 ? router.back() : router.push("/"))}>
            <BackIcon />
          </button>
        )}
        <Link href="/" aria-label={`${storeName}, página inicial`} className="bt-logo">{logo}</Link>
        <nav aria-label="Categorias" className="bt-nav">
          <ul>
            {items.map((i) => (
              <li key={i.href}><Link href={i.href} aria-current={inside(path, i.href) ? "page" : undefined}>{i.label}</Link></li>
            ))}
          </ul>
        </nav>
        <div className="bt-tools">
          {icon("/busca", "Buscar", <SearchIcon />)}
          {icon("/favoritos", "Favoritos", <HeartIcon />, "bt-wide")}
          {icon("/conta", "Minha conta", <UserIcon />, "bt-wide")}
          <BagLink count={count} className={`bt-icon ${hidesDock(path) ? "" : "bt-wide"}`} />
        </div>
      </div>
    </header>
  )
}

/** Barra inferior do celular, com rótulo em todos os itens. A gota desliza até o item da tela atual. */
export function BoutiqueDock({ count }: { count: number }) {
  const path = usePathname()
  if (hidesDock(path)) return null
  const pieces = inside(path, "/busca") || inside(path, "/categoria") || inside(path, "/colecao")
  const items = [
    { href: "/", label: "Início", on: path === "/", icon: <HomeIcon /> },
    { href: "/busca", label: "Peças", on: pieces, icon: <SearchIcon /> },
    { href: "/favoritos", label: "Favoritos", on: inside(path, "/favoritos"), icon: <HeartIcon /> },
    { href: "/carrinho", label: "Sacola", on: inside(path, "/carrinho"), icon: null },
    { href: "/conta", label: "Conta", on: inside(path, "/conta"), icon: <UserIcon /> },
  ]
  const at = items.findIndex((i) => i.on)
  return (
    <nav aria-label="Navegação principal" className="bt-dock bt-glass" style={{ "--at": Math.max(0, at) } as React.CSSProperties}>
      {at >= 0 && <span className="bt-dock-drop" aria-hidden="true" />}
      {items.map((i) =>
        i.icon ? (
          <Link key={i.href} href={i.href} aria-current={i.on ? "page" : undefined}>{i.icon}<span>{i.label}</span></Link>
        ) : (
          <BagLink key={i.href} count={count} className=""><span>{i.label}</span></BagLink>
        )
      )}
    </nav>
  )
}
