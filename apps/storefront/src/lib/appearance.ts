import "server-only"
import { cookies, draftMode } from "next/headers"
import { cache } from "react"
import { storeFetch } from "./medusa/client"
import { FALLBACK_THEME } from "./config"
import type { RichNode } from "./rich-text/types"

export type BannerImage = { url: string; width: number; height: number }
export type Banner = {
  id: string
  slot: string
  image: BannerImage
  mobile_image?: BannerImage | null
  alt: string
  link?: string | null
  title?: string | null
  subtitle?: string | null
  button_label?: string | null
  focal?: { x: number; y: number } | null
}
export type Page = { handle: string; title: string; body: RichNode; legal: boolean; is_template: boolean }
export type Appearance = {
  theme: string
  colors: Record<string, string>
  on_colors: Record<string, string>
  banners: Record<string, Banner[]>
  texts: Record<string, string | RichNode>
  pages: Page[]
  version: number
  store_name: string
  preview: boolean
}

export const PREVIEW_COOKIE = "sf_preview"

/**
 * Aparência editada pelo dono no painel (banners, cores, textos, páginas).
 * Em prévia (draft mode + token do painel) busca o rascunho, sem cache.
 */
export const getAppearance = cache(async (): Promise<Appearance> => {
  const preview = (await draftMode()).isEnabled ? (await cookies()).get(PREVIEW_COOKIE)?.value : undefined
  try {
    const { appearance } = await storeFetch<{ appearance: Appearance }>("/store/storefront/appearance", preview
      ? { headers: { "x-storefront-preview": preview }, revalidate: false }
      : { tags: ["appearance"] })
    return appearance
  } catch (e) {
    // Backend fora do ar ou tema não sincronizado: a loja ainda abre com o visual padrão do tema
    console.error("Aparência indisponível:", (e as Error).message)
    return { theme: FALLBACK_THEME, colors: {}, on_colors: {}, banners: {}, texts: {}, pages: [], version: 0, store_name: "Loja", preview: false }
  }
})

export const text = (a: Appearance, key: string) => (typeof a.texts[key] === "string" ? (a.texts[key] as string) : "")
export const rich = (a: Appearance, key: string) => (typeof a.texts[key] === "object" ? (a.texts[key] as RichNode) : null)
