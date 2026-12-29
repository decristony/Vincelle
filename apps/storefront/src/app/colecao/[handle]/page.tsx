import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { CatalogFilters, Pagination } from "@/components/catalog/filters"
import { ProductGrid } from "@/components/product/product-card"
import { getAppearance } from "@/lib/appearance"
import { getCollection, listProducts } from "@/lib/medusa/catalog"
import { catalogParams, type RawParams } from "@/lib/search-params"
import { getTheme } from "@/themes"

type Props = { params: Promise<{ handle: string }>; searchParams: Promise<RawParams> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = await getCollection((await params).handle)
  return c ? { title: c.title, alternates: { canonical: `/colecao/${c.handle}` } } : {}
}

export default async function CollectionPage({ params, searchParams }: Props) {
  const { handle } = await params
  const [collection, appearance] = await Promise.all([getCollection(handle), getAppearance()])
  if (!collection) notFound()
  const p = catalogParams(await searchParams)
  const result = await listProducts({ ...p.list, collection_id: [collection.id] })
  return (
    <div className="sf-container py-8">
      <h1 className="sf-display mb-6 text-4xl md:text-5xl">{collection.title}</h1>
      <CatalogFilters basePath={`/colecao/${handle}`} params={p.raw} count={result.count} compact={getTheme(appearance.theme).boutique} />
      <div className="py-8">
        <h2 className="sr-only">Produtos</h2>
        {result.products.length ? <ProductGrid products={result.products} theme={getTheme(appearance.theme)} priorityFirst={4} /> : (
          <p className="text-muted py-10 text-center">Nenhum produto encontrado com esses filtros.</p>
        )}
      </div>
      <Pagination basePath={`/colecao/${handle}`} page={result.page} pages={result.pages} query={p.query} />
    </div>
  )
}
