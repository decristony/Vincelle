import type { Metadata } from "next"
import Link from "next/link"
import { Catalog } from "@/components/demo/catalog"
import { toEntries } from "@/lib/demo/entries"
import { listCategories, listProducts } from "@/lib/medusa/catalog"
import { getTheme } from "@/themes"

export const metadata: Metadata = { title: "Todas as peças" }

export default async function SearchPage() {
  const [{ products }, cats] = await Promise.all([listProducts({ limit: 200 }), listCategories()])
  const { Mark } = getTheme("vincelle")
  return (
    <Catalog
      basePath="/busca" title="Todas as peças" entries={toEntries(products)}
      intro={<nav aria-label="Tipos de peça" className="bt-chips"><ul>{cats.filter((c) => !c.parent_category_id).map((c) => <li key={c.id}><Link href={`/categoria/${c.handle}`}>{c.name}</Link></li>)}</ul></nav>}
      empty={<>{Mark && <Mark className="bt-mark" facetas />}<p className="mb-2 text-lg">Nenhuma peça encontrada.</p><p className="text-muted">Confira a ortografia ou use uma palavra mais geral.</p></>}
    />
  )
}
