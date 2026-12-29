import { toPiece } from "@/lib/editorial"
import { listProducts } from "@/lib/medusa/catalog"
import { muralFile, muralPhotos, type MuralSize } from "@/lib/mural"

export const dynamic = "force-static"
export const dynamicParams = false
export const generateStaticParams = () => [{ arquivo: "g.webp" }, { arquivo: "p.webp" }]

/** Vira arquivo pronto no site: /mural/g.webp e /mural/p.webp. */
export async function GET(_: Request, { params }: { params: Promise<{ arquivo: string }> }) {
  const { products } = await listProducts({ sort: "novidades", limit: 48 })
  const rows = muralPhotos(products.map(toPiece).sort((a, b) => a.ref.localeCompare(b.ref)))
  return new Response(new Uint8Array(await muralFile(rows, (await params).arquivo[0] as MuralSize)), { headers: { "content-type": "image/webp" } })
}
