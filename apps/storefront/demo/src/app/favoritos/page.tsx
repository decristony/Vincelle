import type { Metadata } from "next"
import Link from "next/link"
import { Favorites } from "@/components/demo/favorites"
import { toPiece } from "@/lib/editorial"
import { listProducts } from "@/lib/medusa/catalog"
import { getTheme } from "@/themes"

export const metadata: Metadata = { title: "Favoritos" }

export default async function FavoritesPage() {
  const { products } = await listProducts({ limit: 200 })
  const { Mark } = getTheme("vincelle")
  return (
    <div className="sf-container py-8 md:py-12">
      <h1 className="sf-display mb-8 text-4xl">Favoritos</h1>
      <Favorites pieces={products.map(toPiece)} empty={<div className="py-12 text-center">{Mark && <Mark className="bt-mark" facetas />}<p className="mb-8 text-lg">Toque no coração de uma peça para guardar aqui.</p><Link href="/busca" className="sf-btn">Ver peças</Link></div>} />
    </div>
  )
}
