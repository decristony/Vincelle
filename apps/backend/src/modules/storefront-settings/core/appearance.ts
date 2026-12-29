/**
 * Aparência editada pelo dono da loja (rascunho/publicado), validada contra o manifesto
 * do tema, e a versão "resolvida" que a loja recebe (padrões aplicados, agenda dos banners).
 */
import { contrast, normalizeHex, onColor } from "./color"
import type { ThemeManifest } from "./manifest"
import { paragraphDoc, safeHref, sanitizeRich, type RichNode } from "./rich-text"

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
  /** Ponto que não pode ser cortado (0–100%). */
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
export type FieldError = { path: string; message: string }

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "")
const isDate = (v: unknown) => typeof v === "string" && !Number.isNaN(Date.parse(v))

/** Cores efetivas (padrão do tema + escolhas do dono). */
export function effectiveColors(m: ThemeManifest, colors: Record<string, string> = {}) {
  const out: Record<string, string> = {}
  for (const c of m.colors) out[c.key] = normalizeHex(colors[c.key]) ?? c.default
  return out
}

/**
 * Valida e limpa o que veio do painel. Campos desconhecidos são descartados;
 * erros voltam por campo, em português, para o painel mostrar ao lado do campo.
 */
export function validateAppearance(
  m: ThemeManifest,
  input: Appearance,
  opts: { ownImage?: (url: string) => boolean } = {}
): { ok: true; value: Appearance } | { ok: false; errors: FieldError[] } {
  const errors: FieldError[] = []
  const value: Appearance = { colors: {}, banners: [], texts: {}, pages: {} }

  for (const [k, v] of Object.entries(input.colors ?? {})) {
    const def = m.colors.find((c) => c.key === k)
    if (!def) continue
    const hex = normalizeHex(v)
    if (!hex) errors.push({ path: `colors.${k}`, message: "Cor inválida." })
    else value.colors![k] = hex
  }
  const eff = effectiveColors(m, value.colors)
  for (const c of m.colors) {
    if (!c.against) continue
    const other = normalizeHex(c.against) ?? eff[c.against]
    const ratio = contrast(eff[c.key], other)
    if (ratio < c.min_contrast) {
      const ref = m.colors.find((o) => o.key === c.against)?.label ?? c.against
      errors.push({
        path: `colors.${c.key}`,
        message: `Pouco contraste com "${ref}" (${ratio.toFixed(1).replace(".", ",")}:1; mínimo ${String(c.min_contrast).replace(".", ",")}:1). O texto ficaria difícil de ler.`,
      })
    }
  }

  const ids = new Set<string>()
  ;(input.banners ?? []).forEach((b, i) => {
    const p = `banners.${i}`
    const slot = m.banners.find((s) => s.slot === b?.slot)
    if (!slot) return errors.push({ path: `${p}.slot`, message: "Posição de banner inexistente neste tema." })
    const id = str(b.id, 40)
    if (!/^[a-z0-9_-]{4,40}$/i.test(id) || ids.has(id)) return errors.push({ path: `${p}.id`, message: "Identificador inválido." })
    ids.add(id)
    const img = (x: unknown, field: string): BannerImage | null => {
      const o = x as BannerImage
      if (!o || typeof o.url !== "string" || !safeHref(o.url) || o.url.startsWith("/")) {
        errors.push({ path: `${p}.${field}`, message: "Envie a imagem do banner." })
        return null
      }
      if (opts.ownImage && !opts.ownImage(o.url)) {
        errors.push({ path: `${p}.${field}`, message: "A imagem precisa ser enviada pelo painel." })
        return null
      }
      return { url: o.url, width: Math.max(0, Math.round(Number(o.width) || 0)), height: Math.max(0, Math.round(Number(o.height) || 0)) }
    }
    const image = img(b.image, "image")
    const mobile = b.mobile_image ? img(b.mobile_image, "mobile_image") : null
    const alt = str(b.alt, 200)
    if (!alt) errors.push({ path: `${p}.alt`, message: "Descreva a imagem (para quem usa leitor de tela e para o Google)." })
    let link: string | null = null
    if (b.link) {
      link = safeHref(b.link)
      if (!link) errors.push({ path: `${p}.link`, message: "Link inválido. Use um endereço começando com https:// ou /." })
    }
    const starts = b.starts_at && isDate(b.starts_at) ? new Date(b.starts_at).toISOString() : null
    const ends = b.ends_at && isDate(b.ends_at) ? new Date(b.ends_at).toISOString() : null
    if ((b.starts_at && !starts) || (b.ends_at && !ends)) errors.push({ path: `${p}.starts_at`, message: "Data inválida." })
    if (starts && ends && starts >= ends) errors.push({ path: `${p}.ends_at`, message: "O fim precisa ser depois do início." })
    const fx = Number(b.focal?.x)
    const fy = Number(b.focal?.y)
    if (image) {
      value.banners!.push({
        id,
        slot: slot.slot,
        image,
        mobile_image: mobile,
        alt,
        link,
        title: slot.fields.includes("title") ? str(b.title, 120) || null : null,
        subtitle: slot.fields.includes("subtitle") ? str(b.subtitle, 240) || null : null,
        button_label: slot.fields.includes("button") ? str(b.button_label, 40) || null : null,
        focal: Number.isFinite(fx) && Number.isFinite(fy) ? { x: Math.min(100, Math.max(0, fx)), y: Math.min(100, Math.max(0, fy)) } : null,
        starts_at: starts,
        ends_at: ends,
        active: b.active !== false,
      })
    }
  })
  for (const s of m.banners) {
    const n = value.banners!.filter((b) => b.slot === s.slot).length
    if (n > s.max) errors.push({ path: `banners`, message: `"${s.label}" aceita no máximo ${s.max} banner(s).` })
  }

  for (const [k, v] of Object.entries(input.texts ?? {})) {
    const def = m.texts.find((t) => t.key === k)
    if (!def) continue
    if (def.type === "line") {
      if (typeof v !== "string") {
        errors.push({ path: `texts.${k}`, message: "Texto inválido." })
        continue
      }
      const s = v.replace(/\s+/g, " ").trim()
      if (def.max && s.length > def.max) errors.push({ path: `texts.${k}`, message: `Máximo de ${def.max} caracteres.` })
      else value.texts![k] = s
    } else {
      const r = sanitizeRich(v, def.max ?? 20000)
      if (!r.ok) errors.push({ path: `texts.${k}`, message: `Texto inválido: ${r.error}.` })
      else value.texts![k] = r.doc
    }
  }

  for (const [h, v] of Object.entries(input.pages ?? {})) {
    const def = m.pages.find((p) => p.handle === h)
    if (!def || !v) continue
    const page: { title?: string; body?: RichNode } = {}
    if (v.title !== undefined) {
      const t = str(v.title, 120)
      if (!t) errors.push({ path: `pages.${h}.title`, message: "Informe o título da página." })
      else page.title = t
    }
    if (v.body !== undefined) {
      const r = sanitizeRich(v.body, 50000)
      if (!r.ok) errors.push({ path: `pages.${h}.body`, message: `Texto inválido: ${r.error}.` })
      else page.body = r.doc
    }
    value.pages![h] = page
  }

  return errors.length ? { ok: false, errors } : { ok: true, value }
}

/** O que a loja recebe: tudo preenchido (padrões do tema), cor do texto sobre cada cor e só banners no ar. */
export function resolveAppearance(m: ThemeManifest, data: Appearance | null | undefined, now = new Date()) {
  const colors = effectiveColors(m, data?.colors)
  const on: Record<string, string> = {}
  for (const [k, v] of Object.entries(colors)) on[k] = onColor(v)
  const t = now.toISOString()
  const banners: Record<string, Banner[]> = {}
  for (const s of m.banners) banners[s.slot] = []
  for (const b of data?.banners ?? []) {
    if (!b.active || !banners[b.slot]) continue
    if (b.starts_at && b.starts_at > t) continue
    if (b.ends_at && b.ends_at <= t) continue
    banners[b.slot].push(b)
  }
  const texts: Record<string, string | RichNode> = {}
  for (const d of m.texts) {
    const v = data?.texts?.[d.key]
    texts[d.key] = v !== undefined ? v : d.type === "rich" ? paragraphDoc(d.default) : d.default
  }
  const pages = m.pages.map((d) => {
    const v = data?.pages?.[d.handle]
    return {
      handle: d.handle,
      title: v?.title ?? d.title,
      body: v?.body ?? paragraphDoc(d.default),
      legal: d.legal,
      /** Texto jurídico ainda é o modelo do tema (não foi revisado/alterado pela loja). */
      is_template: d.legal && !v?.body,
    }
  })
  return { theme: m.theme, colors, on_colors: on, banners, texts, pages }
}

export type ResolvedAppearance = ReturnType<typeof resolveAppearance>
