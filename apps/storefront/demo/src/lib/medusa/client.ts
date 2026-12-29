import "server-only"
import loja from "../../../dados/loja.json"

/** Demonstração: responde como a Store API do Medusa, a partir dos dados capturados. */
type Opts = { query?: Record<string, unknown>; tags?: string[]; revalidate?: number | false; headers?: Record<string, string>; method?: string; body?: unknown }

export async function storeFetch<T>(path: string, o: Opts = {}): Promise<T> {
  const q = o.query ?? {}
  if (path === "/store/products") {
    const has = (k: string, v: string | null | undefined) => q[k] == null || ([q[k]].flat() as unknown[]).includes(v)
    let list = loja.products.filter((p) => has("handle", p.handle) && has("collection_id", p.collection_id) && (q.category_id == null || p.categories.some((c) => has("category_id", c.id))))
    if (q.order === "-created_at") list = [...list].sort((a, b) => b.created_at.localeCompare(a.created_at))
    const offset = Number(q.offset ?? 0)
    return { products: list.slice(offset, offset + Number(q.limit ?? 50)), count: list.length } as T
  }
  if (path === "/store/product-categories") return { product_categories: [...loja.product_categories] } as T
  if (path === "/store/collections") return { collections: loja.collections } as T
  if (path === "/store/regions") return { regions: loja.regions } as T
  if (path === "/store/storefront/appearance") return { appearance: loja.appearance } as T
  throw new Error(`Rota fora da demonstração: ${path}`)
}
