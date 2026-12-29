"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useEffect, useRef, useState } from "react"

export type NavItem = { href: string; label: string; children?: NavItem[] }

/** Menu do celular: gaveta com foco preso, fecha no Esc e ao navegar. */
export function MobileMenu({ items }: { items: NavItem[] }) {
  const [open, setOpen] = useState(false)
  const pathname = usePathname()
  const panel = useRef<HTMLDivElement>(null)

  // Fecha ao trocar de página
  const [lastPath, setLastPath] = useState(pathname)
  if (lastPath !== pathname) {
    setLastPath(pathname)
    setOpen(false)
  }

  useEffect(() => {
    if (!open) return
    const prev = document.activeElement as HTMLElement | null
    panel.current?.querySelector<HTMLElement>("a,button")?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false)
      if (e.key === "Tab" && panel.current) {
        const f = [...panel.current.querySelectorAll<HTMLElement>("a,button")]
        if (!f.length) return
        if (e.shiftKey && document.activeElement === f[0]) {
          e.preventDefault()
          f[f.length - 1].focus()
        } else if (!e.shiftKey && document.activeElement === f[f.length - 1]) {
          e.preventDefault()
          f[0].focus()
        }
      }
    }
    document.addEventListener("keydown", onKey)
    document.body.style.overflow = "hidden"
    return () => {
      document.removeEventListener("keydown", onKey)
      document.body.style.overflow = ""
      prev?.focus()
    }
  }, [open])

  return (
    <div className="md:hidden">
      <button type="button" className="-ml-2 p-2" aria-expanded={open} aria-controls="sf-mobile-menu" onClick={() => setOpen(true)}>
        <span className="sr-only">Abrir menu</span>
        <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18M3 12h18M3 18h18" stroke="currentColor" strokeWidth="2" /></svg>
      </button>
      {open && (
        <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
          <div ref={panel} id="sf-mobile-menu" className="bg-bg text-fg absolute inset-y-0 left-0 flex w-[86%] max-w-sm flex-col overflow-y-auto p-5">
            <div className="mb-4 flex justify-end">
              <button type="button" className="p-2" onClick={() => setOpen(false)}>
                <span className="sr-only">Fechar menu</span>
                <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" /></svg>
              </button>
            </div>
            <nav aria-label="Menu principal">
              <ul className="flex flex-col">
                {items.map((i) => (
                  <li key={i.href} className="border-line border-b">
                    <Link href={i.href} className="sf-heading block py-3 text-lg">{i.label}</Link>
                    {!!i.children?.length && (
                      <ul className="pb-3 pl-3">
                        {i.children.map((c) => (
                          <li key={c.href}><Link href={c.href} className="text-muted block py-1.5">{c.label}</Link></li>
                        ))}
                      </ul>
                    )}
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        </div>
      )}
    </div>
  )
}
