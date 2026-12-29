import Link from "next/link"
import { notFound } from "next/navigation"
import { Catalog } from "@/components/demo/catalog"
import { toEntries } from "@/lib/demo/entries"
import { categoryTree, getCategory, listCategories, listProducts } from "@/lib/medusa/catalog"

type Props = { params: Promise<{ handle: string }> }
export const dynamicParams = false
export const generateStaticParams = async () => (await listCategories()).map((c) => ({ handle: c.handle }))
export async function generateMetadata({ params }: Props) {
  const c = await getCategory((await params).handle)
  return { title: c?.name, description: c?.description || undefined }
}

export default async function CategoryPage({ params }: Props) {
  const [category, all] = await Promise.all([getCategory((await params).handle), listCategories()])
  if (!category) notFound()
  const { products } = await listProducts({ category_id: categoryTree(all, category.id), limit: 200 })
  return (
    <Catalog
      basePath={`/categoria/${category.handle}`} title={category.name} entries={toEntries(products)}
      above={
        <nav aria-label="Você está em" className="text-muted mb-4 text-sm">
          <ol className="flex flex-wrap gap-1">
            <li className="flex gap-1"><Link href="/" className="hover:underline">Início</Link></li>
            <li className="flex gap-1"><span aria-hidden="true">/</span><span aria-current="page">{category.name}</span></li>
          </ol>
        </nav>
      }
      intro={category.description && <p className="text-muted mb-6 max-w-2xl">{category.description}</p>}
      empty={<p className="text-muted">Nenhuma peça encontrada com esses filtros.</p>}
    />
  )
}
