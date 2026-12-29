"use client"
import { useSearchParams } from "next/navigation"
import { Suspense, type ReactNode } from "react"
import { CatalogFilters } from "@/components/catalog/filters"
import { PieceGrid } from "@/components/editorial/card"
import type { Piece } from "@/lib/editorial"
import { catalogParams } from "@/lib/search-params"

export type Entry = { piece: Piece; created: string; words: string }
type Props = { basePath: string; entries: Entry[]; title: string; above?: ReactNode; intro?: ReactNode; empty: ReactNode }

const plain = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()

/** Lista de peças com busca, filtro e ordenação no navegador; as regras são as mesmas do servidor da loja. */
function View({ basePath, entries, title, above, intro, empty, params }: Props & { params: Record<string, string> }) {
  const { raw, list: f } = catalogParams(params)
  const words = plain(f.q ?? "").split(/\s+/).filter(Boolean)
  const found = entries.filter(({ piece: p, words: w }) => words.every((x) => plain(w).includes(x)) && (f.min == null || p.amount >= f.min) && (f.max == null || p.amount <= f.max) && (!f.in_stock || p.available))
  if (f.sort === "novidades") found.sort((a, b) => b.created.localeCompare(a.created))
  if (f.sort === "menor-preco") found.sort((a, b) => a.piece.amount - b.piece.amount)
  if (f.sort === "maior-preco") found.sort((a, b) => b.piece.amount - a.piece.amount)
  return (
    <div className="sf-container py-8">
      {above}
      <h1 className={`sf-display ${basePath === "/busca" ? "mb-6 text-3xl" : "mb-3 text-4xl"} md:text-5xl`}>{raw.q ? `Resultados para “${raw.q}”` : title}</h1>
      {basePath === "/busca" && (
        <form key={raw.q} action="/busca" role="search" className="mb-6 flex max-w-xl gap-2">
          <label htmlFor="q-mobile" className="sr-only">Buscar produtos</label>
          <input id="q-mobile" name="q" type="search" defaultValue={raw.q} className="sf-field" placeholder="O que você procura?" />
          <button className="sf-btn">Buscar</button>
        </form>
      )}
      {intro}
      <CatalogFilters key={JSON.stringify(raw)} basePath={basePath} params={raw} count={found.length} compact />
      <div className="py-8">
        <h2 className="sr-only">Produtos</h2>
        {found.length ? <PieceGrid pieces={found.map((e) => e.piece)} priorityFirst={4} /> : <div className="py-10 text-center">{empty}</div>}
      </div>
    </div>
  )
}

function FromUrl(props: Props) {
  return <View {...props} params={Object.fromEntries(useSearchParams())} />
}

export function Catalog(props: Props) {
  return <Suspense fallback={<View {...props} params={{}} />}><FromUrl {...props} /></Suspense>
}
