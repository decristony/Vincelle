import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { createPreviewToken } from "../../../../../modules/storefront-settings/preview"

/** Token de 30 min para abrir a prévia do rascunho na loja. */
export async function POST(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const url = (process.env.STOREFRONT_URL ?? "").replace(/\/$/, "")
  const t = createPreviewToken()
  res.json({ ...t, preview_url: url ? `${url}/api/preview?token=${encodeURIComponent(t.token)}` : null })
}
