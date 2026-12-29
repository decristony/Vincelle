import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { JsonLd, breadcrumbLd } from "@/components/json-ld"
import { FavoriteButton } from "@/components/app/favorite-button"
import { SwipeGallery } from "@/components/boutique/swipe-gallery"
import { ProductGrid } from "@/components/product/product-card"
import { RichText } from "@/components/rich-text"
import { BuyBox, type BuyOption, type BuyVariant } from "@/components/product/buy-box"
import { Gallery } from "@/components/product/gallery"
import { getAppearance, rich } from "@/lib/appearance"
import { BASE_URL } from "@/lib/config"
import { getProduct, inStock, listProducts, priceOf } from "@/lib/medusa/catalog"
import { getTheme } from "@/themes"
import { sortOptionValues } from "@/lib/options"

type Props = { params: Promise<{ handle: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await getProduct((await params).handle)
  if (!p) return {}
  const description = (p.description || p.subtitle || p.title).replace(/\s+/g, " ").slice(0, 160)
  return {
    title: p.title,
    description,
    alternates: { canonical: `/produto/${p.handle}` },
    openGraph: { title: p.title, description, images: p.thumbnail ? [{ url: p.thumbnail }] : undefined },
  }
}

export default async function ProductPage({ params }: Props) {
  const { handle } = await params
  const [product, appearance] = await Promise.all([getProduct(handle), getAppearance()])
  if (!product) notFound()
  const theme = getTheme(appearance.theme)
  const { boutique } = theme
  const mates = boutique && product.collection_id ? (await listProducts({ collection_id: [product.collection_id], limit: 5 })).products.filter((p) => p.id !== product.id).slice(0, 4) : []
  const care = boutique ? rich(appearance, "care") : null

  const options: BuyOption[] = (product.options ?? []).map((o) => ({ id: o.id, title: o.title, values: sortOptionValues((o.values ?? []).map((v) => v.value)) }))
  const variants: BuyVariant[] = (product.variants ?? []).map((v) => ({
    id: v.id,
    title: v.title ?? "",
    sku: v.sku ?? null,
    options: Object.fromEntries((v.options ?? []).map((o) => [o.option_id ?? "", o.value])),
    amount: v.calculated_price?.calculated_amount != null ? Number(v.calculated_price.calculated_amount) : null,
    original: v.calculated_price?.original_amount != null ? Number(v.calculated_price.original_amount) : null,
    currency: v.calculated_price?.currency_code ?? "brl",
    available: inStock(v),
    stock: v.manage_inventory && !v.allow_backorder ? Math.max(0, v.inventory_quantity ?? 0) : null,
    image: (v as { images?: { url: string }[] | null }).images?.[0]?.url ?? null,
  }))
  const images = (product.images?.length ? product.images : product.thumbnail ? [{ id: "thumb", url: product.thumbnail }] : []).map((i) => ({ id: i.id, url: i.url }))
  const category = product.categories?.[0]
  const price = priceOf(product)
  const crumbs = [{ name: "Início", path: "/" }, ...(category ? [{ name: category.name, path: `/categoria/${category.handle}` }] : []), { name: product.title, path: `/produto/${product.handle}` }]

  return (
    <div className="sf-container sf-pdp py-8">
      <JsonLd data={breadcrumbLd(crumbs)} />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Product",
          name: product.title,
          description: product.description ?? undefined,
          image: images.map((i) => i.url),
          sku: variants[0]?.sku ?? undefined,
          offers: price && {
            "@type": "AggregateOffer",
            priceCurrency: price.currency.toUpperCase(),
            lowPrice: Math.min(...variants.map((v) => v.amount ?? Infinity)),
            highPrice: Math.max(...variants.map((v) => v.amount ?? 0)),
            offerCount: variants.length,
            availability: variants.some((v) => v.available) ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
            url: `${BASE_URL}/produto/${product.handle}`,
          },
        }}
      />
      <nav aria-label="Você está em" className="sf-crumbs text-muted mb-6 text-sm">
        <ol className="flex flex-wrap gap-1">
          {crumbs.map((c, i) => (
            <li key={c.path} className="flex gap-1">
              {i > 0 && <span aria-hidden="true">/</span>}
              {i < crumbs.length - 1 ? <Link href={c.path} className="hover:underline">{c.name}</Link> : <span aria-current="page">{c.name}</span>}
            </li>
          ))}
        </ol>
      </nav>
      <div className="grid gap-8 md:grid-cols-[1.15fr_1fr] md:gap-14">
        {boutique ? <SwipeGallery images={images} title={product.title} name={`foto-${handle}`} /> : <Gallery images={images} title={product.title} portrait={theme.productImage === "portrait"} />}
        <div className="sf-pdp-panel flex flex-col gap-6 md:sticky md:top-28 md:self-start">
          <div>
            {theme.favorites && <FavoriteButton handle={handle} title={product.title} className="app-glass float-right ml-3" />}
            <h1 className="sf-display text-3xl md:text-5xl">{product.title}</h1>
            {product.subtitle && <p className="text-muted mt-2 text-lg">{product.subtitle}</p>}
          </div>
          {theme.editorial && appearance.pages.some((x) => x.handle === "medidas") && <Link href="/medidas" className="sf-link ed-size-link">Qual é o meu tamanho?</Link>}
          <BuyBox options={options} variants={variants} boutique={boutique} photo={images[0]?.url} />
          {product.description && (
            <section aria-labelledby="desc" className="border-line border-t pt-6">
              <h2 id="desc" className="sf-heading mb-2 text-lg">Descrição</h2>
              <div className="text-muted max-w-prose whitespace-pre-line">{product.description}</div>
            </section>
          )}
          {product.material && <p className="text-sm"><strong>Material:</strong> {product.material}</p>}
          {care && <RichText doc={care} className="bt-care" />}
        </div>
      </div>
      {mates.length > 0 && (
        <section className="bt-mates" aria-labelledby="combina">
          <h2 id="combina" className="sf-heading">{theme.editorial ? "Completa o look" : "Da mesma coleção"}</h2>
          <ProductGrid products={mates} theme={theme} />
        </section>
      )}
    </div>
  )
}
