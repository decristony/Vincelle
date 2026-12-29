/** Tipos e chamadas da tela "Aparência da loja". */
import { t } from "./i18n"
import { url } from "./import-api"
export { api, url } from "./import-api"

export type RichNode = {
  type: string
  text?: string
  attrs?: Record<string, unknown>
  marks?: { type: string; attrs?: Record<string, unknown> }[]
  content?: RichNode[]
}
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
  starts_at?: string | null
  ends_at?: string | null
  active: boolean
}
export type Appearance = {
  colors?: Record<string, string>
  banners?: Banner[]
  texts?: Record<string, string | RichNode>
  pages?: Record<string, { title?: string; body?: RichNode }>
}
export type Manifest = {
  theme: string
  name: string
  colors: { key: string; label: string; help?: string; default: string; against?: string; min_contrast: number }[]
  banners: {
    slot: string
    label: string
    help?: string
    width: number
    height: number
    mobile?: { width: number; height: number }
    max: number
    fields: ("title" | "subtitle" | "button")[]
  }[]
  texts: { key: string; label: string; help?: string; group: string; type: "line" | "rich"; max?: number; default: string }[]
  pages: { handle: string; label: string; title: string; default: string; legal: boolean }[]
}
export type AppearanceState = {
  manifest: Manifest
  draft: Appearance
  published: Appearance
  has_unpublished_changes: boolean
  version: number
  published_at: string | null
  history: { id: string; version: number; published_by: string | null; created_at: string }[]
}
export type FieldError = { path: string; message: string }

/** Erro de validação com a lista de campos (resposta 400 da API). */
export class AppearanceError extends Error {
  constructor(message: string, public errors: FieldError[]) {
    super(message)
  }
}

export async function saveDraft(draft: Appearance): Promise<AppearanceState> {
  const res = await fetch(url("/admin/storefront/appearance"), {
    method: "POST",
    credentials: "include",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(draft),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new AppearanceError(data.message || t("Erro {0}", res.status), data.errors ?? [])
  return data
}

export function paragraphDoc(text: string): RichNode {
  return {
    type: "doc",
    content: text
      .split(/\n{2,}/)
      .map((p) => p.trim())
      .filter(Boolean)
      .map((p) => ({ type: "paragraph", content: [{ type: "text", text: p }] })),
  }
}

export const newId = () => `ban-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
