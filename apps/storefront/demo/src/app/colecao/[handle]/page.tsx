import { notFound } from "next/navigation"
import { Catalog } from "@/components/demo/catalog"
import { toEntries } from "@/lib/demo/entries"
import { getCollection, listCollections, listProducts } from "@/lib/medusa/catalog"

type Props = { params: Promise<{ handle: string }> }
export const dynamicParams = false
export const generateStaticParams = async () => (await listCollections()).map((c) => ({ handle: c.handle }))
export const generateMetadata = async ({ params }: Props) => ({ title: (await getCollection((await params).handle))?.title })

export default async function CollectionPage({ params }: Props) {
  const collection = await getCollection((await params).handle)
  if (!collection) notFound()
  const { products } = await listProducts({ collection_id: [collection.id], limit: 200 })
  return <Catalog basePath={`/colecao/${collection.handle}`} title={collection.title} entries={toEntries(products)} empty={<p className="text-muted">Nenhuma peça encontrada com esses filtros.</p>} />
}
