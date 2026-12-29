import Link from "next/link"
import { cartCount } from "@/lib/medusa/cart"
import { listCategories } from "@/lib/medusa/catalog"
import type { ThemeDefinition } from "@/themes"
import { MobileMenu, type NavItem } from "./mobile-menu"

/** Navegação = categorias de primeiro nível (com subcategorias), cadastradas no painel. */
export async function navItems(): Promise<NavItem[]> {
  const cats = await listCategories().catch(() => [])
  return cats
    .filter((c) => !c.parent_category_id)
    .map((c) => ({
      href: `/categoria/${c.handle}`,
      label: c.name,
      children: cats.filter((s) => s.parent_category_id === c.id).map((s) => ({ href: `/categoria/${s.handle}`, label: s.name })),
    }))
}

function SearchForm() {
  return (
    <form action="/busca" role="search" className="relative">
      <label htmlFor="sf-q" className="sr-only">Buscar produtos</label>
      <input id="sf-q" name="q" type="search" placeholder="Buscar" className="sf-field !min-h-10 w-40 !py-1.5 pr-9 lg:w-56" />
      <button type="submit" className="absolute inset-y-0 right-0 px-2.5">
        <span className="sr-only">Buscar</span>
        <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2" fill="none" /><path d="M20 20l-3.5-3.5" stroke="currentColor" strokeWidth="2" /></svg>
      </button>
    </form>
  )
}

export async function Header({ theme, storeName }: { theme: ThemeDefinition; storeName: string }) {
  const [items, count] = await Promise.all([navItems(), cartCount().catch(() => 0)])
  const centered = theme.header === "center"
  const logo = (
    <Link href="/" className={`sf-display text-2xl leading-none ${centered ? "md:text-3xl" : ""}`}>
      {storeName}
    </Link>
  )
  const cart = (
    <Link href="/carrinho" className="relative p-2" aria-label={`Carrinho, ${count} ${count === 1 ? "item" : "itens"}`}>
      <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 7h12l-1 13H7L6 7zM9 7a3 3 0 016 0" stroke="currentColor" strokeWidth="1.8" fill="none" /></svg>
      {count > 0 && (
        <span className="bg-accent text-on-accent absolute -top-0.5 -right-0.5 grid h-5 min-w-5 place-items-center rounded-full px-1 text-xs font-semibold" aria-hidden="true">
          {count}
        </span>
      )}
    </Link>
  )
  const account = (
    <Link href="/conta" className="p-2" aria-label="Minha conta">
      <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4" stroke="currentColor" strokeWidth="1.8" fill="none" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" stroke="currentColor" strokeWidth="1.8" fill="none" /></svg>
    </Link>
  )
  const nav = (
    <nav aria-label="Categorias" className="hidden md:block">
      <ul className={`flex flex-wrap gap-x-6 gap-y-1 ${centered ? "justify-center" : ""}`}>
        {items.map((i) => (
          <li key={i.href} className="group relative">
            <Link href={i.href} className="block py-2 hover:underline hover:underline-offset-4">{i.label}</Link>
            {!!i.children?.length && (
              <ul className="bg-bg border-line invisible absolute top-full left-0 z-30 min-w-48 border p-2 opacity-0 shadow-sm group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
                {i.children.map((c) => (
                  <li key={c.href}><Link href={c.href} className="block px-3 py-1.5 hover:underline">{c.label}</Link></li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ul>
    </nav>
  )

  return (
    <header className="bg-header text-on-header border-line sticky top-0 z-40 border-b">
      <div className="sf-container">
        {centered ? (
          <>
            <div className="grid grid-cols-[1fr_auto_1fr] items-center py-3 md:py-5">
              <div className="flex items-center gap-2"><MobileMenu items={items} /><div className="hidden md:block"><SearchForm /></div></div>
              {logo}
              <div className="flex items-center justify-end">{account}{cart}</div>
            </div>
            <div className="pb-2">{nav}</div>
          </>
        ) : (
          <div className="flex items-center gap-6 py-3">
            <MobileMenu items={items} />
            {logo}
            <div className="flex-1">{nav}</div>
            <div className="hidden md:block"><SearchForm /></div>
            <div className="flex items-center">{account}{cart}</div>
          </div>
        )}
      </div>
    </header>
  )
}
