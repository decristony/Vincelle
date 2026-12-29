import { MedusaError } from "@medusajs/framework/utils"

/**
 * Texto formatado do dono da loja: documento estruturado (formato do editor TipTap/ProseMirror),
 * nunca HTML. Só os nós e marcas abaixo são aceitos; links só http(s), mailto, tel ou caminho interno.
 */

export type RichNode = {
  type: string
  text?: string
  attrs?: Record<string, unknown>
  marks?: { type: string; attrs?: Record<string, unknown> }[]
  content?: RichNode[]
}

const NODES = new Set(["doc", "paragraph", "text", "heading", "bulletList", "orderedList", "listItem", "hardBreak"])
const MARKS = new Set(["bold", "italic", "link"])
const MAX_NODES = 5000

export function safeHref(v: unknown): string | null {
  if (typeof v !== "string") return null
  const s = v.trim()
  if (s.length > 2000) return null
  if (/^\/(?!\/)/.test(s)) return s
  if (/^(mailto:|tel:)/i.test(s)) return s
  try {
    const u = new URL(s)
    return u.protocol === "http:" || u.protocol === "https:" ? u.toString() : null
  } catch {
    return null
  }
}

/** Devolve um documento limpo (só o permitido) ou um erro. Nunca repassa atributos desconhecidos. */
export function sanitizeRich(input: unknown, maxText = 20000): { ok: true; doc: RichNode } | { ok: false; error: string } {
  let count = 0
  let chars = 0
  const walk = (n: unknown, depth: number): RichNode | null => {
    if (!n || typeof n !== "object" || depth > 12) throw new MedusaError(MedusaError.Types.INVALID_DATA, "estrutura inválida")
    const node = n as RichNode
    if (++count > MAX_NODES) throw new MedusaError(MedusaError.Types.INVALID_DATA, "texto grande demais")
    if (!NODES.has(node.type)) return null
    if (node.type === "text") {
      if (typeof node.text !== "string" || !node.text) return null
      chars += node.text.length
      const marks = (node.marks ?? [])
        .filter((m) => m && MARKS.has(m.type))
        .map((m) => {
          if (m.type !== "link") return { type: m.type }
          const href = safeHref(m.attrs?.href)
          return href ? { type: "link", attrs: { href } } : null
        })
        .filter((m): m is NonNullable<typeof m> => !!m)
      return marks.length ? { type: "text", text: node.text, marks } : { type: "text", text: node.text }
    }
    const out: RichNode = { type: node.type }
    if (node.type === "heading") {
      const level = Number(node.attrs?.level)
      out.attrs = { level: level === 3 ? 3 : 2 }
    }
    if (Array.isArray(node.content)) {
      const content = node.content.map((c) => walk(c, depth + 1)).filter((c): c is RichNode => !!c)
      if (content.length) out.content = content
    }
    return out
  }
  try {
    const doc = walk(input, 0)
    if (!doc || doc.type !== "doc") return { ok: false, error: "documento inválido" }
    if (chars > maxText) return { ok: false, error: `texto grande demais (máximo ${maxText} caracteres)` }
    return { ok: true, doc }
  } catch (e) {
    return { ok: false, error: (e as Error).message }
  }
}

/** Texto puro de um documento (para busca, meta description e "está vazio?"). */
export function richToPlain(doc: RichNode | null | undefined): string {
  if (!doc) return ""
  if (doc.type === "text") return doc.text ?? ""
  const inner = (doc.content ?? []).map(richToPlain)
  const block = ["paragraph", "heading", "listItem"].includes(doc.type)
  return inner.join(block ? "" : doc.type === "doc" ? "\n" : " ").trim()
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
