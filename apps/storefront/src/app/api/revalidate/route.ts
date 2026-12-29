import { revalidateTag } from "next/cache"
import { NextResponse, type NextRequest } from "next/server"
import crypto from "node:crypto"

const ALLOWED = new Set(["appearance", "products", "categories", "collections", "regions"])

/** O backend chama ao publicar a aparência ou alterar o catálogo (segredo compartilhado). */
export async function POST(req: NextRequest) {
  const secret = process.env.REVALIDATE_SECRET
  const given = req.headers.get("x-revalidate-secret") ?? ""
  if (!secret || given.length !== secret.length || !crypto.timingSafeEqual(Buffer.from(given), Buffer.from(secret))) {
    return NextResponse.json({ ok: false }, { status: 401 })
  }
  const body = (await req.json().catch(() => ({}))) as { tags?: unknown }
  const tags = (Array.isArray(body.tags) ? body.tags : []).filter((t): t is string => typeof t === "string" && ALLOWED.has(t))
  // Expira na hora: o dono publica e a próxima visita já vê a mudança (sem servir a versão antiga uma vez)
  for (const t of tags) revalidateTag(t, { expire: 0 })
  return NextResponse.json({ ok: true, tags })
}
