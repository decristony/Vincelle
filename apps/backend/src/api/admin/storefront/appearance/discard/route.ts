import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { APPEARANCE_KEY, getSetting } from "../../../../../modules/storefront-settings/settings"
import { saveStorefrontSettingWorkflow } from "../../../../../workflows/storefront-settings"
import { appearanceState } from "../route"

/** Descarta o rascunho: volta para o que está no ar. */
export async function POST(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const row = await getSetting(req.scope, APPEARANCE_KEY)
  await saveStorefrontSettingWorkflow(req.scope).run({
    input: { key: APPEARANCE_KEY, draft: (row?.published ?? {}) as Record<string, unknown>, updated_by: req.auth_context.actor_id },
  })
  res.json(await appearanceState(req))
}
