import type { Metadata } from "next"
import Link from "next/link"
import { CatalogFilters, Pagination } from "@/components/catalog/filters"
import { ProductGrid } from "@/components/product/product-card"
import { getAppearance } from "@/lib/appearance"
import { listCategories, listProducts } from "@/lib/medusa/catalog"
import { catalogParams, type RawParams } from "@/lib/search-params"
import { getTheme } from "@/themes"

type Props = { searchParams: Promise<RawParams> }

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const q = catalogParams(await searchParams).raw.q
  return { title: q ? `Busca: ${q}` : "Todos os produtos", robots: { index: false, follow: true } }
}

export default async function SearchPage({ searchParams }: Props) {
  const p = catalogParams(await searchParams)
  const [result, appearance] = await Promise.all([listProducts(p.list), getAppearance()])
  const { boutique, editorial, Mark } = getTheme(appearance.theme)
  const cats = boutique ? (await listCategories()).filter((c) => !c.parent_category_id) : []
  return (
    <div className="sf-container py-8">
      <h1 className="sf-display mb-6 text-3xl md:text-5xl">{p.raw.q ? `Resultados para “${p.raw.q}”` : boutique ? "Todas as peças" : "Todos os produtos"}</h1>
      <form action="/busca" role="search" className={`mb-6 flex max-w-xl gap-2 ${editorial ? "" : "md:hidden"}`}>
        <label htmlFor="q-mobile" className="sr-only">Buscar produtos</label>
        <input id="q-mobile" name="q" type="search" defaultValue={p.raw.q} className="sf-field" placeholder="O que você procura?" />
        <button className="sf-btn">Buscar</button>
      </form>
      {cats.length > 0 && (
        <nav aria-label="Tipos de peça" className="bt-chips">
          <ul>{cats.map((c) => <li key={c.id}><Link href={`/categoria/${c.handle}`}>{c.name}</Link></li>)}</ul>
        </nav>
      )}
      <CatalogFilters basePath="/busca" params={p.raw} count={result.count} compact={boutique} />
      <div className="py-8">
        <h2 className="sr-only">Produtos</h2>
        {result.products.length ? <ProductGrid products={result.products} theme={getTheme(appearance.theme)} priorityFirst={4} /> : (
          <div className="py-10 text-center">
            {Mark && <Mark className="bt-mark" facetas />}
            <p className="mb-2 text-lg">{boutique ? "Nenhuma peça encontrada" : "Nenhum produto encontrado"}{p.raw.q ? ` para “${p.raw.q}”` : ""}.</p>
            <p className="text-muted">Confira a ortografia ou use uma palavra mais geral.</p>
          </div>
        )}
      </div>
      <Pagination basePath="/busca" page={result.page} pages={result.pages} query={p.query} />
    </div>
  )
}
