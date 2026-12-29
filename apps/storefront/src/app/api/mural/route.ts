import type { NextRequest } from "next/server"
import { getAppearance } from "@/lib/appearance"
import { toPiece } from "@/lib/editorial"
import { listProducts } from "@/lib/medusa/catalog"
import { getMural, MURAL, muralFile, muralPhotos, type MuralSize } from "@/lib/mural"
import { getTheme } from "@/themes"

/** Arquivo único com as fotos da capa. A lista vem do catálogo, nunca do endereço pedido. */
export async function GET(req: NextRequest) {
  const theme = getTheme((await getAppearance()).theme), size = req.nextUrl.searchParams.get("t") as MuralSize
  if (!theme.editorial || !Object.hasOwn(MURAL, size ?? "")) return new Response(null, { status: 404 })
  const { products } = await listProducts({ sort: "novidades", limit: theme.newCount })
  const rows = muralPhotos(products.map(toPiece).sort((a, b) => a.ref.localeCompare(b.ref)))
  if (rows.some((r) => !r.length)) return new Response(null, { status: 404 })
  const [file, mural] = await Promise.all([muralFile(rows, size), getMural(rows)])
  const current = req.nextUrl.searchParams.get("v") === mural.version
  return new Response(new Uint8Array(file), { headers: { "content-type": "image/webp", "cache-control": current ? "public, max-age=31536000, immutable" : "no-store" } })
}
