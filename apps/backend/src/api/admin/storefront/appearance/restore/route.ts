import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { MedusaError } from "@medusajs/framework/utils"
import { APPEARANCE_KEY, getVersion } from "../../../../../modules/storefront-settings/settings"
import { saveStorefrontSettingWorkflow } from "../../../../../workflows/storefront-settings"
import { restoreBodySchema } from "../../validators"
import { appearanceState } from "../route"

/** Traz uma versão antiga para o rascunho (o dono revisa e publica). */
export async function POST(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const parsed = restoreBodySchema.safeParse(req.body)
  if (!parsed.success) throw new MedusaError(MedusaError.Types.INVALID_DATA, "Informe a versão.")
  const v = await getVersion(req.scope, parsed.data.version)
  await saveStorefrontSettingWorkflow(req.scope).run({
    input: { key: APPEARANCE_KEY, draft: v.data as Record<string, unknown>, updated_by: req.auth_context.actor_id },
  })
  res.json(await appearanceState(req))
}
