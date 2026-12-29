"use client"
import { useRouter } from "next/navigation"
import { useEffect, type ReactNode } from "react"
import { BagDrawer } from "@/components/boutique/bag"
import { LapelDock } from "@/components/editorial/dock"
import { EditorialHeader } from "@/components/editorial/header"
import type { NavItem } from "@/components/layout/mobile-menu"
import { useBag } from "@/lib/demo/bag"

export function Top({ storeName, logo, items }: { storeName: string; logo: ReactNode; items: NavItem[] }) {
  return <EditorialHeader storeName={storeName} logo={logo} items={items} count={useBag().pieces} />
}

/** Barra inferior e sacola, mais a ponte dos formulários de busca e filtro (aqui não há servidor para recebê-los). */
export function Bottom({ mark }: { mark: ReactNode }) {
  const router = useRouter()
  const { lines, pieces, total } = useBag()
  useEffect(() => {
    const on = (e: SubmitEvent) => {
      const form = e.target as HTMLFormElement
      const action = form.getAttribute("action")
      if (form.method !== "get" || !action?.startsWith("/")) return
      e.preventDefault()
      const q = new URLSearchParams([...new FormData(form)].filter(([, v]) => typeof v === "string" && v.trim()) as [string, string][])
      router.push(q.size ? `${action}?${q}` : action)
    }
    document.addEventListener("submit", on)
    return () => document.removeEventListener("submit", on)
  }, [router])
  return (
    <>
      <LapelDock count={pieces} />
      <BagDrawer lines={lines} total={total} currency="brl" mark={mark} />
    </>
  )
}
