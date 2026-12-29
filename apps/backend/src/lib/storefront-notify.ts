import type { Logger } from "@medusajs/framework/types"

/**
 * Avisa a loja (Next.js) para atualizar o cache das tags informadas.
 * Sem STOREFRONT_URL/STOREFRONT_REVALIDATE_SECRET não faz nada: a loja se atualiza pelo tempo de cache.
 * Nunca lança erro: falha aqui não pode desfazer a operação que já foi salva.
 */
export async function notifyStorefront(tags: string[], logger: Logger, reason: string): Promise<boolean> {
  const url = process.env.STOREFRONT_URL
  const secret = process.env.STOREFRONT_REVALIDATE_SECRET
  if (!url || !secret || !tags.length) return false
  try {
    const r = await fetch(`${url.replace(/\/$/, "")}/api/revalidate`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-revalidate-secret": secret },
      body: JSON.stringify({ tags }),
      signal: AbortSignal.timeout(5000),
    })
    if (!r.ok) logger.warn(`Loja não atualizou o cache (${reason}): HTTP ${r.status}`)
    return r.ok
  } catch (e) {
    logger.warn(`Loja não atualizou o cache (${reason}): ${(e as Error).message}`)
    return false
  }
}
