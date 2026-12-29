export type RichNode = {
  type: string
  text?: string
  attrs?: Record<string, unknown>
  marks?: { type: string; attrs?: Record<string, unknown> }[]
  content?: RichNode[]
}

/** Texto puro (meta description, verificar se está vazio). */
export function richToPlain(doc: RichNode | null | undefined): string {
  if (!doc) return ""
  if (doc.type === "text") return doc.text ?? ""
  const inner = (doc.content ?? []).map(richToPlain)
  return inner.join(doc.type === "doc" ? "\n" : doc.type === "paragraph" || doc.type === "heading" || doc.type === "listItem" ? "" : " ").trim()
}

/** Só links seguros: caminho interno, http(s), mailto, tel. */
export function safeHref(v: unknown): string | null {
  if (typeof v !== "string") return null
  const s = v.trim()
  if (/^\/(?!\/)/.test(s) || /^(mailto:|tel:)/i.test(s)) return s
  try {
    const u = new URL(s)
    return u.protocol === "http:" || u.protocol === "https:" ? u.toString() : null
  } catch {
    return null
  }
}
