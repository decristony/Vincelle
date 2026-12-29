import { cookies, draftMode } from "next/headers"
import { redirect } from "next/navigation"
import type { NextRequest } from "next/server"
import { PREVIEW_COOKIE } from "@/lib/appearance"

/**
 * Abre a prévia do rascunho (link gerado no painel). O token é conferido pelo backend
 * em cada requisição; aqui ele só fica guardado num cookie da prévia.
 */
export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token") ?? ""
  if (!/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(token) || token.length > 500) {
    return new Response("Link de prévia inválido. Gere outro no painel.", { status: 400 })
  }
  ;(await draftMode()).enable()
  ;(await cookies()).set(PREVIEW_COOKIE, token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 30 * 60 })
  redirect("/")
}
