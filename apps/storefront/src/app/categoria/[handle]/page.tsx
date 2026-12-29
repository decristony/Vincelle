import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { CatalogFilters, Pagination } from "@/components/catalog/filters"
import { ProductGrid } from "@/components/product/product-card"
import { getAppearance } from "@/lib/appearance"
import { categoryTree, getCategory, listCategories, listProducts } from "@/lib/medusa/catalog"
import { catalogParams, type RawParams } from "@/lib/search-params"
import { getTheme } from "@/themes"
import { JsonLd, breadcrumbLd } from "@/components/json-ld"

type Props = { params: Promise<{ handle: string }>; searchParams: Promise<RawParams> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = await getCategory((await params).handle)
  if (!c) return {}
  return {
    title: c.name,
    description: c.description?.slice(0, 160) || `Produtos de ${c.name}`,
    alternates: { canonical: `/categoria/${c.handle}` },
  }
}

export default async function CategoryPage({ params, searchParams }: Props) {
  const { handle } = await params
  const [category, all, appearance] = await Promise.all([getCategory(handle), listCategories(), getAppearance()])
  if (!category) notFound()
  const theme = getTheme(appearance.theme)
  const p = catalogParams(await searchParams)
  const result = await listProducts({ ...p.list, category_id: categoryTree(all, category.id) })
  const parent = all.find((c) => c.id === category.parent_category_id)
  const children = all.filter((c) => c.parent_category_id === category.id)
  const crumbs = [{ name: "Início", path: "/" }, ...(parent ? [{ name: parent.name, path: `/categoria/${parent.handle}` }] : []), { name: category.name, path: `/categoria/${category.handle}` }]

  return (
    <div className="sf-container py-8">
      <JsonLd data={breadcrumbLd(crumbs)} />
      <nav aria-label="Você está em" className="text-muted mb-4 text-sm">
        <ol className="flex flex-wrap gap-1">
          {crumbs.map((c, i) => (
            <li key={c.path} className="flex gap-1">
              {i > 0 && <span aria-hidden="true">/</span>}
              {i < crumbs.length - 1 ? <Link href={c.path} className="hover:underline">{c.name}</Link> : <span aria-current="page">{c.name}</span>}
            </li>
          ))}
        </ol>
      </nav>
      <h1 className="sf-display mb-3 text-4xl md:text-5xl">{category.name}</h1>
      {category.description && <p className="text-muted mb-6 max-w-2xl">{category.description}</p>}
      {!!children.length && (
        <ul className="mb-6 flex flex-wrap gap-2">
          {children.map((c) => <li key={c.id}><Link href={`/categoria/${c.handle}`} className="sf-btn sf-btn-ghost !min-h-9 !py-1 text-sm">{c.name}</Link></li>)}
        </ul>
      )}
      <CatalogFilters basePath={`/categoria/${handle}`} params={p.raw} count={result.count} compact={getTheme(appearance.theme).boutique} />
      <div className="py-8">
        <h2 className="sr-only">Produtos</h2>
        {result.products.length ? <ProductGrid products={result.products} theme={theme} priorityFirst={4} /> : (
          <p className="text-muted py-10 text-center">Nenhum produto encontrado com esses filtros.</p>
        )}
      </div>
      <Pagination basePath={`/categoria/${handle}`} page={result.page} pages={result.pages} query={p.query} />
    </div>
  )
}
