import "server-only"
import type { HttpTypes } from "@medusajs/types"
import { cache } from "react"
import { storeFetch } from "./client"
import { inStock, priceOf } from "./price"
import { getRegion } from "./region"

export { inStock, priceOf }

export type Product = HttpTypes.StoreProduct
export type Category = HttpTypes.StoreProductCategory
export type Collection = HttpTypes.StoreCollection

const CARD_FIELDS = "id,handle,title,thumbnail,created_at,images.url,images.rank,options.title,options.values.value,*variants.calculated_price,variants.inventory_quantity,variants.manage_inventory,variants.allow_backorder,*variants.options,variants.title,metadata,collection.handle,*categories"
const PAGE_FIELDS =
  "id,handle,title,subtitle,description,thumbnail,material,weight,metadata,*images,*options,*options.values,*variants,*variants.options,*variants.images,*variants.calculated_price,variants.inventory_quantity,variants.manage_inventory,variants.allow_backorder,*categories,*collection,*tags"

export type SortKey = "relevancia" | "novidades" | "menor-preco" | "maior-preco"
export const SORTS: { key: SortKey; label: string }[] = [
  { key: "relevancia", label: "Relevância" },
  { key: "novidades", label: "Novidades" },
  { key: "menor-preco", label: "Menor preço" },
  { key: "maior-preco", label: "Maior preço" },
]

export type ListParams = {
  category_id?: string[]
  collection_id?: string[]
  handle?: string[]
  q?: string
  sort?: SortKey
  page?: number
  limit?: number
  min?: number
  max?: number
  in_stock?: boolean
}

const PER_PAGE = 24
/** Teto de leitura para filtrar/ordenar por preço no servidor da loja. Acima disso, pagina sem esses filtros. */
const SCAN_LIMIT = 1000

/**
 * Lista de produtos. Ordenação por preço e filtros de preço/estoque são aplicados aqui
 * (a Store API não ordena por preço calculado); o restante é filtrado pelo Medusa.
 */
export async function listProducts(params: ListParams) {
  const region = await getRegion()
  const page = Math.max(1, params.page ?? 1)
  const limit = params.limit ?? PER_PAGE
  const base: Record<string, unknown> = {
    fields: CARD_FIELDS,
    region_id: region?.id,
    ...(params.category_id?.length ? { category_id: params.category_id } : {}),
    ...(params.collection_id?.length ? { collection_id: params.collection_id } : {}),
    ...(params.handle?.length ? { handle: params.handle } : {}),
    ...(params.q ? { q: params.q } : {}),
  }
  const needsScan = params.sort === "menor-preco" || params.sort === "maior-preco" || params.min != null || params.max != null || params.in_stock

  if (!needsScan) {
    const { products, count } = await storeFetch<{ products: Product[]; count: number }>("/store/products", {
      query: { ...base, limit, offset: (page - 1) * limit, order: params.sort === "novidades" ? "-created_at" : undefined },
      tags: ["products"],
    })
    return { products, count, page, pages: Math.max(1, Math.ceil(count / limit)), truncated: false }
  }

  const all: Product[] = []
  let total = 0
  for (let offset = 0; offset < SCAN_LIMIT; offset += 200) {
    const r = await storeFetch<{ products: Product[]; count: number }>("/store/products", {
      query: { ...base, limit: 200, offset, order: "-created_at" },
      tags: ["products"],
    })
    all.push(...r.products)
    total = r.count
    if (r.products.length < 200) break
  }
  let list = all.filter((p) => {
    const price = priceOf(p)?.amount
    if (params.min != null && (price == null || price < params.min)) return false
    if (params.max != null && (price == null || price > params.max)) return false
    if (params.in_stock && !(p.variants ?? []).some(inStock)) return false
    return true
  })
  if (params.sort === "menor-preco" || params.sort === "maior-preco") {
    const dir = params.sort === "menor-preco" ? 1 : -1
    list = [...list].sort((a, b) => ((priceOf(a)?.amount ?? Infinity) - (priceOf(b)?.amount ?? Infinity)) * dir)
  }
  const count = list.length
  return {
    products: list.slice((page - 1) * limit, page * limit),
    count,
    page,
    pages: Math.max(1, Math.ceil(count / limit)),
    truncated: total > SCAN_LIMIT,
  }
}

export const getProduct = cache(async (handle: string) => {
  const region = await getRegion()
  const { products } = await storeFetch<{ products: Product[] }>("/store/products", {
    query: { handle, fields: PAGE_FIELDS, region_id: region?.id, limit: 1 },
    tags: ["products"],
  })
  return products[0] ?? null
})

export const listCategories = cache(async () => {
  const { product_categories } = await storeFetch<{ product_categories: Category[] }>("/store/product-categories", {
    query: { fields: "id,name,handle,description,rank,parent_category_id,*category_children", limit: 500 },
    tags: ["categories"],
  })
  return product_categories.sort((a, b) => (a.rank ?? 0) - (b.rank ?? 0))
})

export const getCategory = cache(async (handle: string) => (await listCategories()).find((c) => c.handle === handle) ?? null)

export const listCollections = cache(async () => {
  const { collections } = await storeFetch<{ collections: Collection[] }>("/store/collections", {
    query: { fields: "id,title,handle,metadata", limit: 100 },
    tags: ["collections"],
  })
  return collections
})

export const getCollection = cache(async (handle: string) => (await listCollections()).find((c) => c.handle === handle) ?? null)

/** IDs da categoria e de todas as subcategorias (mostrar produtos da árvore inteira). */
export function categoryTree(all: Category[], id: string): string[] {
  const out = [id]
  for (const c of all) if (c.parent_category_id === id) out.push(...categoryTree(all, c.id))
  return out
}
