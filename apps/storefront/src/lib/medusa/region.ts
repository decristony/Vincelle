import "server-only"
import type { HttpTypes } from "@medusajs/types"
import { storeFetch } from "./client"

/** Região da loja (Brasil). Preços, impostos e frete dependem dela. */
export async function getRegion(): Promise<HttpTypes.StoreRegion | null> {
  const { regions } = await storeFetch<{ regions: HttpTypes.StoreRegion[] }>("/store/regions", {
    query: { fields: "id,name,currency_code,*countries" },
    tags: ["regions"],
    revalidate: 3600,
  })
  return regions.find((r) => r.countries?.some((c) => c.iso_2 === "br")) ?? regions[0] ?? null
}
