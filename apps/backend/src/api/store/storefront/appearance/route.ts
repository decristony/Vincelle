import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { Modules } from "@medusajs/framework/utils"
import { verifyPreviewToken } from "../../../../modules/storefront-settings/preview"
import { resolvedAppearance } from "../../../../modules/storefront-settings/settings"

/**
 * Aparência que a loja usa (versão publicada). Com o cabeçalho x-storefront-preview
 * válido devolve o rascunho, para a prévia antes de publicar.
 */
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const preview = verifyPreviewToken(req.headers["x-storefront-preview"])
  const [data, stores] = await Promise.all([
    resolvedAppearance(req.scope, preview ? "draft" : "published"),
    req.scope.resolve(Modules.STORE).listStores({}, { select: ["name"], take: 1 }),
  ])
  res.setHeader("Cache-Control", preview ? "no-store" : "public, max-age=30")
  res.json({ appearance: { ...data, store_name: stores[0]?.name ?? "Loja", preview } })
}
