import type { HttpTypes } from "@medusajs/types"
import { inStock, priceOf } from "./medusa/price.ts"
import { sortOptionValues } from "./options.ts"

type Product = HttpTypes.StoreProduct

/** Peça pronta para os componentes interativos do layout editorial (só o que o navegador precisa). */
export type Piece = {
  id: string
  handle: string
  title: string
  ref: string
  category: string
  photo: string | null
  second: string | null
  amount: number
  original: number
  currency: string
  color: string
  hex: string
  isNew: boolean
  available: boolean
  sizes: { label: string; variant: string; ok: boolean }[]
  /** Posição do marcador na foto do look, em %. */
  mark: { x: number; y: number } | null
}

const word = (v: unknown) => (typeof v === "string" ? v.trim() : "")

export function toPiece(p: Product): Piece {
  const meta = (p.metadata ?? {}) as Record<string, unknown>
  const price = priceOf(p)
  const images = [...(p.images ?? [])].sort((a, b) => (a.rank ?? 0) - (b.rank ?? 0)).map((i) => i.url)
  const byLabel = new Map((p.variants ?? []).map((v) => [v.options?.[0]?.value ?? v.title ?? "", v]))
  const hex = word(meta.cor_hex)
  const mark = word(meta.marcador).match(/^(\d{1,2}(?:\.\d+)?)\s*[,;]\s*(\d{1,2}(?:\.\d+)?)$/)
  return {
    id: p.id,
    handle: p.handle ?? "",
    title: p.title,
    ref: word(meta.referencia),
    category: p.categories?.[0]?.name ?? "",
    photo: p.thumbnail ?? images[0] ?? null,
    second: images.find((u) => u !== p.thumbnail) ?? null,
    amount: price?.amount ?? 0,
    original: price?.original ?? 0,
    currency: price?.currency ?? "brl",
    color: word(meta.cor),
    hex: /^#[0-9a-f]{6}$/i.test(hex) ? hex : "",
    isNew: word(meta.novo) === "sim",
    available: (p.variants ?? []).some(inStock),
    sizes: sortOptionValues([...byLabel.keys()]).map((label) => {
      const v = byLabel.get(label)!
      return { label, variant: v.id, ok: inStock(v) }
    }),
    mark: mark ? { x: Number(mark[1]), y: Number(mark[2]) } : null,
  }
}
