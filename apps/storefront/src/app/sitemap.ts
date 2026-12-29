import type { MetadataRoute } from "next"
import { getAppearance } from "@/lib/appearance"
import { BASE_URL } from "@/lib/config"
import { listCategories, listCollections } from "@/lib/medusa/catalog"
import { storeFetch } from "@/lib/medusa/client"

export const revalidate = 3600

/** Mapa do site: páginas, categorias, coleções e todos os produtos publicados. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [appearance, categories, collections] = await Promise.all([getAppearance(), listCategories(), listCollections()])
  const products: { handle: string; updated_at?: string }[] = []
  for (let offset = 0; offset < 50000; offset += 500) {
    const r = await storeFetch<{ products: { handle: string; updated_at?: string }[] }>("/store/products", {
      query: { fields: "handle,updated_at", limit: 500, offset },
      tags: ["products"],
    })
    products.push(...r.products)
    if (r.products.length < 500) break
  }
  return [
    { url: BASE_URL, changeFrequency: "daily", priority: 1 },
    ...appearance.pages.filter((p) => !p.is_template).map((p) => ({ url: `${BASE_URL}/${p.handle}`, changeFrequency: "monthly" as const, priority: 0.3 })),
    ...categories.map((c) => ({ url: `${BASE_URL}/categoria/${c.handle}`, changeFrequency: "daily" as const, priority: 0.7 })),
    ...collections.map((c) => ({ url: `${BASE_URL}/colecao/${c.handle}`, changeFrequency: "weekly" as const, priority: 0.6 })),
    ...products.map((p) => ({ url: `${BASE_URL}/produto/${p.handle}`, lastModified: p.updated_at, changeFrequency: "weekly" as const, priority: 0.8 })),
  ]
}
