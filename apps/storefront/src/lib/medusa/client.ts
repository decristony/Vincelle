import "server-only"
import Medusa from "@medusajs/js-sdk"
import { BACKEND_URL, PUBLISHABLE_KEY, REVALIDATE } from "../config"

/** Cliente da Store API. Só roda no servidor da loja (chave e cookies nunca vão para o navegador). */
export const sdk = new Medusa({
  baseUrl: BACKEND_URL,
  publishableKey: PUBLISHABLE_KEY,
  auth: { type: "jwt", jwtTokenStorageMethod: "nostore" },
})

type Opts = {
  query?: Record<string, unknown>
  /** Tags de cache: o backend avisa /api/revalidate quando algo muda. */
  tags?: string[]
  /** false = sem cache (carrinho, conta). */
  revalidate?: number | false
  headers?: Record<string, string>
  method?: "GET" | "POST" | "DELETE"
  body?: unknown
}

export async function storeFetch<T>(path: string, o: Opts = {}): Promise<T> {
  const cacheable = (o.method ?? "GET") === "GET" && o.revalidate !== false
  return sdk.client.fetch<T>(path, {
    method: o.method ?? "GET",
    query: o.query,
    headers: o.headers,
    body: o.body as never,
    ...(cacheable ? { next: { revalidate: o.revalidate ?? REVALIDATE, tags: o.tags } } : { cache: "no-store" }),
  })
}
