import type { SortKey } from "./medusa/catalog"
import { SORTS } from "./medusa/catalog"

export type RawParams = Record<string, string | string[] | undefined>

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)
/** "1.234,56", "59,9" ou "59.90" → número. */
export function parseBRL(v?: string) {
  if (!v) return undefined
  const s = v.replace(/[^\d,.-]/g, "")
  const n = Number(s.includes(",") ? s.replace(/\./g, "").replace(",", ".") : s)
  return Number.isFinite(n) && n >= 0 ? n : undefined
}

/** Lê os filtros da URL com limites (nada da URL vai direto para a API sem validar). */
export function catalogParams(sp: RawParams) {
  const sortRaw = one(sp.ordem)
  const sort = SORTS.some((s) => s.key === sortRaw) ? (sortRaw as SortKey) : undefined
  const page = Math.min(500, Math.max(1, Number(one(sp.pagina)) || 1))
  const q = one(sp.q)?.trim().slice(0, 100) || undefined
  const min = one(sp.min)?.slice(0, 20)
  const max = one(sp.max)?.slice(0, 20)
  const estoque = one(sp.estoque) === "1" ? "1" : undefined
  return {
    raw: { q, sort, min, max, estoque },
    query: { q, ordem: sort, min, max, estoque },
    list: { q, sort, page, min: parseBRL(min), max: parseBRL(max), in_stock: !!estoque },
  }
}
