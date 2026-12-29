import "server-only"
import type { Entry } from "@/components/demo/catalog"
import { toPiece } from "@/lib/editorial"
import type { Product } from "@/lib/medusa/catalog"

/** Peças prontas para o navegador filtrar e ordenar. */
export const toEntries = (products: Product[]): Entry[] => products.map((p) => ({
  piece: toPiece(p),
  created: String(p.created_at),
  words: [p.title, p.subtitle, p.description, p.material, ...(p.categories ?? []).map((c) => c.name)].filter(Boolean).join(" "),
}))
