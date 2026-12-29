import Image from "next/image"
import Link from "next/link"
import { ViewTransition } from "react"
import { finishColor, isFinishOption } from "@/lib/finish"
import { inStock, priceOf, type Product } from "@/lib/medusa/catalog"
import type { ThemeDefinition } from "@/themes"
import { toPiece } from "@/lib/editorial"
import { PieceGrid } from "../editorial/card"
import { FavoriteButton } from "../app/favorite-button"
import { QuickAdd } from "../boutique/quick-add"
import { Price } from "./price"

export function ProductCard({ product, theme, priority = false }: { product: Product; theme: ThemeDefinition; priority?: boolean }) {
  const price = priceOf(product)
  const available = (product.variants ?? []).some(inStock)
  const ratio = theme.productImage === "portrait" ? "aspect-[4/5]" : "aspect-square"
  const second = theme.boutique ? [...(product.images ?? [])].sort((a, b) => (a.rank ?? 0) - (b.rank ?? 0)).find((i) => i.url !== product.thumbnail)?.url : null
  const finishes = theme.boutique ? (product.options?.find((o) => isFinishOption(o.title))?.values ?? []).map((v) => v.value) : []
  const media = (
      <div className={`sf-card-media relative ${ratio}`}>
        {product.thumbnail ? (
          <Image
            src={product.thumbnail}
            alt=""
            fill
            priority={priority}
            sizes={`(min-width: 1024px) ${Math.round(100 / theme.grid.lg)}vw, (min-width: 768px) ${Math.round(100 / theme.grid.md)}vw, ${Math.round(100 / theme.grid.base)}vw`}
            className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="text-muted grid h-full place-items-center text-sm">Sem foto</div>
        )}
        {second && <Image src={second} alt="" fill sizes="(min-width: 1024px) 25vw, 1px" className="bt-second object-cover" />}
        {!available && <span className="bg-bg/90 absolute top-2 left-2 px-2 py-1 text-xs">Esgotado</span>}
      </div>
  )
  const only = theme.boutique && product.variants?.length === 1 && available ? product.variants[0].id : null
  return (
    <article className="sf-card group relative flex flex-col gap-3">
      {theme.boutique && product.handle ? <ViewTransition name={`foto-${product.handle}`} share="bt-morph" default="none">{media}</ViewTransition> : media}
      {theme.favorites && product.handle && <FavoriteButton handle={product.handle} title={product.title} className="absolute top-2 right-2 z-10 bg-white/70" />}
      <div className={`flex flex-col gap-1 ${theme.boutique ? "bt-card-copy" : "px-0.5"}`}>
        <h3 className="sf-card-title leading-snug">
          <Link href={`/produto/${product.handle}`} className="after:absolute after:inset-0">
            {product.title}
          </Link>
        </h3>
        {price ? <Price amount={price.amount} original={price.original} currency={price.currency} /> : <p className="text-muted text-sm">Preço indisponível</p>}
        {finishes.length > 1 && (
          <p className="bt-dots">
            {finishes.map((f) => { const c = finishColor(f); return c && <i key={f} style={{ background: c }} aria-hidden="true" /> })}
            <span>{finishes.length} banhos</span>
          </p>
        )}
        {theme.boutique && available && <QuickAdd variantId={only} href={`/produto/${product.handle}`} title={product.title} />}
      </div>
    </article>
  )
}

export function ProductGrid({ products, theme, priorityFirst = 0 }: { products: Product[]; theme: ThemeDefinition; priorityFirst?: number }) {
  if (theme.editorial) return <PieceGrid pieces={products.map(toPiece)} priorityFirst={priorityFirst} />
  const cols = { 1: "grid-cols-1", 2: "grid-cols-2" }[theme.grid.base]
  const md = { 2: "md:grid-cols-2", 3: "md:grid-cols-3" }[theme.grid.md]
  const lg = { 3: "lg:grid-cols-3", 4: "lg:grid-cols-4", 5: "lg:grid-cols-5" }[theme.grid.lg]
  return (
    <ul className={`grid gap-x-4 gap-y-8 md:gap-x-6 ${cols} ${md} ${lg}`}>
      {products.map((p, i) => (
        <li key={p.id}><ProductCard product={p} theme={theme} priority={i < priorityFirst} /></li>
      ))}
    </ul>
  )
}
